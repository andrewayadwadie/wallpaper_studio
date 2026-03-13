# Research: AI Image Generation

**Feature**: 003-ai-image-gen | **Date**: 2026-03-06

---

## Decision 1: Google Gemini Image Generation

**Decision**: Use `@google/genai` SDK (NOT the legacy `@google/generative-ai`) with model `imagen-3.0-generate-001`

**Rationale**:
- `@google/genai` is the new unified Google AI SDK (released early 2025); it is the only package that exposes the `generateImages()` method for Imagen 3
- `@google/generative-ai` (legacy) does not support Imagen 3 image generation
- Imagen 3 produces higher-quality images than Gemini 2.0 Flash's experimental inline image mode

**Key technical facts**:
- Model ID: `imagen-3.0-generate-001` (quality) or `imagen-3.0-fast-generate-001` (speed)
- Auth: AI Studio API key via `x-goog-api-key` header (handled by SDK)
- Response format: **base64 string** — NOT a URL; must decode and upload to Cloudinary
- Size control: `aspectRatio` preset only (`"1:1"`, `"9:16"`, `"16:9"`, `"4:3"`, `"3:4"`)
- No direct pixel width/height control
- Free tier rate limits: ~2 RPM, ~50 RPD for Imagen 3
- Content policy: strict SafeSearch — no NSFW, no real person likenesses, no trademarked characters; blocked requests return HTTP 400 with `finishReason: "SAFETY"`
- SynthID invisible watermark embedded in all generated images (cannot be removed)

**Aspect ratio mapping for supported sizes**:
| UI Size | Aspect Ratio |
|---|---|
| Portrait 1080×1920 | `9:16` |
| Square 1080×1080 | `1:1` |
| Landscape 1920×1080 | `16:9` |
| 4K Portrait 2160×3840 | `9:16` (same ratio, Imagen handles resolution internally) |

**Alternatives considered**:
- Gemini 2.0 Flash experimental (`gemini-2.0-flash-exp`): rejected as experimental/unstable; `-exp` suffix means it may be deprecated without notice
- Direct REST API without SDK: more complex, SDK is cleaner and handles auth automatically

---

## Decision 2: Nano Banana 2 API

**Decision**: Implement a provider abstraction (interface) with a clearly marked stub for Nano Banana 2; request the user to confirm the actual API endpoint/credentials before implementation.

**Rationale**:
"Nano Banana 2" does not correspond to any known, publicly accessible AI image generation service as of the knowledge cutoff (August 2025):
- Banana.dev (the closest match by name) shut down in September 2023
- No public API, documentation, or npm package exists under this exact name on Replicate, Fal.ai, Stability AI, or Hugging Face
- Most likely candidates: private/internal service, informal nickname for another service, or a misidentification

**Resolution strategy**:
1. Define a `ImageGenerationProvider` interface (TypeScript) that both Gemini and Nano Banana 2 must implement
2. Implement the Gemini provider fully
3. Implement the Nano Banana 2 provider as a stub that returns `AppError.unprocessable("Nano Banana 2 provider not yet configured")` until the API details are confirmed
4. API contract for Nano Banana 2 provider is left open — once credentials and endpoint are confirmed, only the `nanoBanana.provider.ts` file needs updating with no changes to routes, controller, or service

**Interface contract** (to be implemented):
```typescript
interface ImageGenerationProvider {
  generate(params: {
    prompt: string;
    aspectRatio: string;  // "1:1" | "9:16" | "16:9" | etc.
    style: string;
  }): Promise<{ base64Image: string; mimeType: string }>;
}
```

---

## Decision 3: Cloudinary Integration (Image Hosting)

**Decision**: Use `cloudinary` npm package (v2.x) on the backend to upload base64 images and receive permanent Cloudinary URLs

**Rationale**:
- AI providers return base64 bytes; Cloudinary's Node.js SDK accepts base64 data URIs directly (`data:image/png;base64,...`)
- Cloudinary provides permanent URLs immune to AI provider URL expiry
- Cloudinary's upload preset (`ANDREW_STUDIO`) allows unsigned uploads from backend without exposing API secret in frontend
- The Cloudinary SDK handles all upload mechanics (chunking, retries, format optimization)

**Implementation pattern**:
```typescript
import { v2 as cloudinary } from 'cloudinary';

const result = await cloudinary.uploader.upload(
  `data:image/png;base64,${base64Image}`,
  {
    folder: 'wallpaper-studio/generated',
    upload_preset: 'ANDREW_STUDIO',
    resource_type: 'image',
  }
);
// result.secure_url = permanent HTTPS URL
// result.public_id = Cloudinary public ID (store for deletion)
```

**Credentials** (environment variables — never in source):
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `CLOUDINARY_UPLOAD_PRESET`

**Alternatives considered**:
- Storing AI provider URL directly: rejected (URLs may expire, AI provider outage breaks content)
- S3/R2 storage: more complex to set up; Cloudinary is already decided and provides CDN + transformation

---

## Decision 4: Daily Quota Tracking

**Decision**: Use Redis atomic counter with daily TTL; key pattern `quota:generate:{userId}:{YYYY-MM-DD}`

**Rationale**:
- Redis INCR + EXPIREAT is the standard pattern for daily rate limiting
- Avoids a DB round-trip for every generation request
- TTL set to midnight of the current day ensures automatic reset
- Pattern: `INCR quota:generate:{userId}:{date}` + `EXPIREAT key midnight`

**Implementation**:
```typescript
const dateKey = new Date().toISOString().slice(0, 10); // "2026-03-06"
const quotaKey = `quota:generate:${userId}:${dateKey}`;
const count = await redis.incr(quotaKey);
if (count === 1) {
  // Set TTL to midnight
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  await redis.expireat(quotaKey, Math.floor(midnight.getTime() / 1000));
}
if (count > 50) {
  await redis.decr(quotaKey); // roll back the increment
  throw AppError.unprocessable('Daily generation limit of 50 images reached.');
}
// warn threshold at 40+ (80%)
```

---

## Decision 5: Redis Cache Key for Duplicate Requests

**Decision**: Cache key = `ai:cache:{sha256(prompt + style + size + provider)}` with 5-minute TTL

**Rationale**:
- SHA-256 hash ensures consistent key length regardless of prompt length
- Including provider in the hash prevents Gemini cache being served for a Nano Banana 2 request with identical params
- 5-minute TTL matches spec requirement (FR-009)
- Cached value stores the Cloudinary URL (already uploaded), so cache hits don't re-upload

**Cache flow**:
1. Hash incoming `{prompt, style, size, provider}`
2. Check Redis for cached Cloudinary URL
3. If hit: return cached URL immediately
4. If miss: generate → upload to Cloudinary → cache Cloudinary URL → return

