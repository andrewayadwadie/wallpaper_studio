# Research: AI Image Generation Enhanced UI

**Feature**: 004-ai-generate-enhanced
**Date**: 2026-03-08
**Status**: Complete (updated with reference image decisions)

---

## R1: Prompt Enrichment Strategy (Backend + Frontend Split)

**Decision**: Frontend composes the user-visible enriched prompt (quality suffix, audience tag, color palette, text overlay, seed). Backend appends system-level injections (negative keywords, wallpaper suffix) and reference image description at the provider level.

**Rationale**: Frontend handles user-visible prompt composition so users can understand what's sent. Backend handles provider-specific injections that should not be user-editable. Reference image description is backend-only since the Gemini multimodal API call happens server-side.

**Prompt composition order**:
1. User prompt text (frontend)
2. Quality tier suffix (frontend)
3. Target audience tag (frontend)
4. Color palette colors (frontend)
5. Text overlay instruction (frontend)
6. Seed metadata (frontend)
7. Reference image description (backend, filtered by influence type + strength)
8. Style keyword (backend)
9. Negative keywords (backend)
10. Wallpaper optimization suffix (backend)

---

## R2: Batch Generation Architecture (Frontend)

**Decision**: Sequential API calls managed by a custom hook with progress state, using a `for` loop with `await` inside.

**Rationale**: The spec explicitly requires sequential generation (FR-013). Parallel calls would overwhelm the API quota and make progress tracking impossible. The modal needs to show "Generating X/N..." which requires knowing when each call completes.

**Implementation**:
- Extend `useGenerateImage` hook or create `useBatchGenerate`:
  1. Pre-check quota via `GET /quota` (FR-035)
  2. Open generation modal with total count
  3. Loop `batchCount` times, calling `POST /generate` sequentially
  4. Update modal progress after each call
  5. Collect results (successes + failures)
  6. On failure: log error, increment failure count, continue
  7. On completion: close modal, show latest result in preview

---

## R3: Reference Image Processing Pipeline

**Decision**: Client uploads image to a dedicated backend endpoint. Backend stores temporarily, sends to Gemini multimodal to extract a description, then merges filtered descriptors into the generation prompt before calling Imagen.

**Pipeline**:
1. Frontend uploads file via `multipart/form-data` to `POST /api/v1/ai/reference-upload`
2. Backend validates (JPEG/PNG/WebP, <=5MB), stores in temp directory with UUID filename
3. Backend returns `{ referenceId, previewUrl }` for frontend thumbnail display
4. During generation, backend reads temp file, sends to Gemini multimodal with structured prompt
5. Backend filters description based on influence type (colorPalette/composition/style/all)
6. Strength weighting applied (low=brief, medium=moderate, high=detailed)
7. Filtered description prepended to user prompt before Imagen call
8. Temp file deleted after processing

**Alternatives considered**:
- Client-side Base64 in request body (rejected: bloats JSON payload)
- Cloudinary upload (rejected: unnecessary storage for ephemeral references)

---

## R4: Gemini Multimodal Model for Image Description

**Decision**: Use `gemini-2.5-flash` for multimodal (text + image) description extraction. Separate from the Imagen model used for image generation.

**Rationale**: `gemini-2.5-flash` supports multimodal input (text + image) and is fast/cheap. The current code uses `gemini-2.5-flash-image` for image *generation* (output). For image *analysis* (vision input), use `gemini-2.5-flash`.

**SDK Pattern** (`@google/genai`):
```typescript
import { GoogleGenAI, createPartFromBase64 } from '@google/genai'

const ai = new GoogleGenAI({ apiKey })
const imagePart = createPartFromBase64(base64String, 'image/jpeg')

const result = await ai.models.generateContent({
  model: 'gemini-2.5-flash',
  contents: [{
    role: 'user',
    parts: [
      { text: 'Analyze this image and describe: visual style, dominant colors, composition, and mood.' },
      imagePart,
    ]
  }]
})
const description = result.candidates?.[0]?.content?.parts?.find(p => p.text)?.text
```

**Key notes**:
- Use `createPartFromBase64(data, mimeType)` helper for file buffers
- `fileData.fileUri` only accepts `gs://` URIs, NOT arbitrary HTTPS URLs
- For URL references: fetch image server-side, then send as inline base64
- Do NOT use `responseModalities: ['IMAGE']` — that's for generation only

---

## R5: Style Categorization (37 Styles)

**Decision**: 37 styles organized into 6 collapsible category groups in the UI, each style with id, label, and emoji.

**Categories**:
- Original (12): cinematic, anime, abstract, nature, cosmic, dark, neon, watercolor, urban, minimal, pastel, cyberpunk
- Cultural & Historical (5): islamic-geometric, japanese-ukiyo-e, ancient-egypt, bauhaus, mandala
- Artistic & Historical (5): art-nouveau, expressionism, surrealism, renaissance, risograph
- Scientific & Technical (5): biopunk, wireframe, astrophotography, quantum, glitch-art
- Specialized Nature (4): dark-forest, oceanpunk, primordial-earth, wabi-sabi
- Modern & Innovative (5): glassmorphism, liquid-chrome, lofi, tarot, vaporwave

**Backend**: `ai.config.ts` with `category` field added to each style for frontend grouping.

---

## R6: File Upload Handling (Fastify)

**Decision**: Use `@fastify/multipart` for file upload handling.

**Constraints**:
- Max file size: 5 MB
- Accepted MIME types: `image/jpeg`, `image/png`, `image/webp`
- Temp storage: `os.tmpdir()/wallpaper-studio-refs/` with UUID filenames
- Cleanup: after generation completes or after 1 hour TTL

---

## R7: Strength Slider Implementation

**Decision**: Three discrete levels (Low / Medium / High) mapped to prompt weighting.

- **Low**: "slightly inspired by: [brief 1-sentence extract]"
- **Medium**: "inspired by: [2-3 sentence description]"
- **High**: "strongly influenced by: [full detailed description]"

The strength controls how much of the Gemini multimodal description is included and how prominently it's positioned in the final prompt.

---

## R8: Aspect Ratio & Device Preset Mapping

**Decision**: 4-option aspect ratio picker + device preset dropdown. Device presets map to nearest supported ratio.

**Mapping**:
- All listed phones map to 9:16 (most are tall-format smartphones)
- Custom ratio: shows width/height inputs, constructs `{width}x{height}` size string
- The `size` field sent to API remains one of the existing values

---

## R9: Stats Data Sources

| Card | Source | Real-time? |
|------|--------|-----------|
| Total Generated | History API count | Per page load |
| Credits Used | Quota API (used/limit) | Per page load |
| Avg Quality Score | Static 94% | N/A (placeholder) |
| Avg Generation Time | Session-local `performance.now()` | In-memory only |

---

## R10: Generation Animation Modal

**Decision**: Full-screen overlay with CSS animation, managed by local React state.

**Steps**: "Analyzing prompt..." -> "Sending to Gemini API..." -> "Generating image..." -> "Uploading to Cloudinary..." -> "Done!"

Auto-close 1s after "Done!" step. For batch: shows "Generating X/N..." alongside step text.
