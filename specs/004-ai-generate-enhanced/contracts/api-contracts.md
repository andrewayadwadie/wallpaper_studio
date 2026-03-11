# API Contracts: AI Image Generation Enhanced UI

**Feature**: 004-ai-generate-enhanced
**Date**: 2026-03-08 (updated with reference image endpoint)

---

## Existing Endpoints (unchanged interface, behavior changes noted)

### POST /api/v1/ai/generate

**Auth**: Required (Bearer token)

**Request Body** (updated — added optional referenceId):
```json
{
  "prompt": "string (1-500 chars, required)",
  "style": "string (enum of 37 styles, required)",
  "size": "string (enum, required)",
  "provider": "string (enum, required)",
  "category": "string (UUID, optional)",
  "referenceId": "string (UUID, optional — from reference-upload endpoint)",
  "influenceType": "string (enum: colorPalette|composition|style|all, optional — required if referenceId)",
  "strength": "string (enum: low|medium|high, optional — default medium)"
}
```

**Style Enum** (37 styles):
`cinematic | anime | abstract | nature | cosmic | dark | neon | watercolor | urban | minimal | pastel | cyberpunk | islamic-geometric | japanese-ukiyo-e | ancient-egypt | bauhaus | mandala | art-nouveau | expressionism | surrealism | renaissance | risograph | biopunk | wireframe | astrophotography | quantum | glitch-art | dark-forest | oceanpunk | primordial-earth | wabi-sabi | glassmorphism | liquid-chrome | lofi | tarot | vaporwave`

**Behavior Change**: The provider now enriches the prompt with:
1. Reference image description (if referenceId provided): extracted via Gemini multimodal, filtered by influenceType, weighted by strength
2. Style keyword: `"style: {style}"`
3. Negative keywords: `"Avoid: faces, text, watermark, logo, UI elements, blurry, low quality, distorted, cropped."`
4. Wallpaper suffix: `"no text, no UI elements, full bleed image, suitable for mobile wallpaper, high quality"`

**Note**: The frontend composes the prompt before sending. The `prompt` field arriving at the API already contains audience tags, color palette, text overlay, quality tier suffix, and seed metadata. The backend adds provider-level enrichment and reference image description.

**Response** (unchanged):
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "cloudinaryUrl": "https://...",
    "prompt": "string",
    "style": "string",
    "size": "string",
    "provider": "gemini",
    "createdAt": "ISO-8601",
    "cached": false
  },
  "message": "Image generated successfully"
}
```

**Error Responses**:
- `400` — Content policy violation (`CONTENT_POLICY`)
- `422` — Validation failed (invalid style/size/provider)
- `429` — Quota exceeded (`QUOTA_EXCEEDED`)
- `502` — AI provider error (`AI_PROVIDER_ERROR`) or upload failed (`UPLOAD_FAILED`)

---

### POST /api/v1/ai/reference-upload (NEW)

**Auth**: Required (Bearer token)

**Request**: `multipart/form-data`
- `file`: Image file (JPEG, PNG, WebP), max 5 MB

**Validation**:
- MIME type must be `image/jpeg`, `image/png`, or `image/webp`
- File size must be <= 5 MB
- Only one file accepted per request

**Response** (success):
```json
{
  "success": true,
  "data": {
    "referenceId": "uuid",
    "previewUrl": "/api/v1/ai/reference/uuid/preview",
    "mimeType": "image/jpeg",
    "size": 1234567
  },
  "message": "Reference image uploaded"
}
```

**Error Responses**:
- `400` — Invalid file type or no file provided
- `413` — File too large (> 5 MB)
- `500` — Storage error

**Notes**:
- File stored in temp directory with UUID filename
- Auto-cleanup after 1 hour or after generation completes
- The returned `referenceId` is passed to `POST /generate` to trigger multimodal processing

---

### POST /api/v1/ai/reference-url (NEW)

**Auth**: Required (Bearer token)

**Request Body**:
```json
{
  "url": "string (valid image URL, required)"
}
```

**Validation**:
- URL must be a valid HTTP/HTTPS URL
- URL must point to an image (validated by content-type header check)

**Response** (success):
```json
{
  "success": true,
  "data": {
    "referenceId": "uuid",
    "previewUrl": "string (the original URL)",
    "mimeType": "image/jpeg",
    "size": null
  },
  "message": "Reference URL accepted"
}
```

**Error Responses**:
- `400` — Invalid URL or not an image
- `502` — URL unreachable

**Notes**:
- Backend fetches the image during generation (not at upload time)
- The URL is stored temporarily alongside the referenceId

---

### GET /api/v1/ai/reference/:id/preview (NEW)

**Auth**: Required

**Response**: Raw image bytes with appropriate Content-Type header. Used by frontend for thumbnail display of uploaded files.

---

### GET /api/v1/ai/quota

**Auth**: Required

**Response** (unchanged):
```json
{
  "success": true,
  "data": {
    "used": 12,
    "limit": 50,
    "remaining": 38,
    "resetsAt": "2026-03-09T00:00:00.000Z",
    "warning": false
  },
  "message": "Quota retrieved"
}
```

**Frontend Usage**: Drives stats row, quota bar, batch pre-check.

---

### GET /api/v1/ai/history

**Auth**: Required

**Query Params** (unchanged):
- `page`: number (default 1)
- `limit`: number (default 20, max 100)

**Response** (unchanged):
```json
{
  "success": true,
  "data": {
    "items": [...],
    "total": 42,
    "page": 1,
    "limit": 20
  },
  "message": "History retrieved"
}
```

**Frontend Usage**: Stats row "Total Generated" card.

---

### GET /api/v1/ai/styles

**Auth**: Required

**Response** (updated — 37 styles with emoji and category):
```json
{
  "success": true,
  "data": [
    { "id": "cinematic", "label": "Cinematic", "emoji": "🎬", "category": "original" },
    { "id": "anime", "label": "Anime", "emoji": "🌸", "category": "original" },
    { "id": "islamic-geometric", "label": "Islamic Geometric", "emoji": "🕌", "category": "cultural" },
    ...
  ],
  "message": "Styles retrieved"
}
```

---

### GET /api/v1/ai/sizes

**Auth**: Required
**Response**: Unchanged (4 sizes).

---

### GET /api/v1/ai/providers

**Auth**: Required
**Response**: Unchanged (gemini + nanoBanana stub).

---

## Frontend-Only Contracts (no API involvement)

### Prompt Composition Contract

```typescript
function buildEnrichedPrompt(form: GenerationFormState): string {
  let prompt = form.prompt

  // Quality tier suffix
  if (form.quality === 'high') {
    prompt += ', ultra-detailed, 8K resolution'
  } else if (form.quality === 'ultra') {
    prompt += ', photorealistic, ultra-detailed, 16K resolution, award-winning photography'
  }

  // Target audience
  if (form.audience && form.audience !== 'general') {
    prompt += `, target audience: ${form.audience}`
  }

  // Color palette
  if (form.colorPalette.length > 0) {
    prompt += `, dominant colors: ${form.colorPalette.join(', ')}`
  }

  // Text overlay
  if (form.textOverlay.enabled && form.textOverlay.text) {
    prompt += `, include text '${form.textOverlay.text}' positioned at ${form.textOverlay.position} in ${form.textOverlay.style} style`
  }

  // Seed
  if (form.seed.value !== null) {
    prompt += `, seed: ${form.seed.value}`
  }

  return prompt
}
```

### AI Enhance Contract

```typescript
const AI_ENHANCE_SUFFIX = ', professional wallpaper photography, masterful composition, stunning visual impact, award-winning digital art'
```

Append to existing prompt (respecting 500-char limit).

### Device Preset Mapping

```typescript
const DEVICE_PRESETS = [
  { id: 'iphone-16-pro-max', label: 'iPhone 16 Pro Max', width: 1320, height: 2868, ratio: '9:16' },
  { id: 'iphone-15', label: 'iPhone 15', width: 1179, height: 2556, ratio: '9:16' },
  { id: 'iphone-14', label: 'iPhone 14', width: 1170, height: 2532, ratio: '9:16' },
  { id: 'iphone-se', label: 'iPhone SE', width: 750, height: 1334, ratio: '9:16' },
  { id: 'samsung-s24-ultra', label: 'Samsung S24 Ultra', width: 1440, height: 3120, ratio: '9:16' },
  { id: 'samsung-s24', label: 'Samsung S24', width: 1080, height: 2340, ratio: '9:16' },
  { id: 'samsung-a54', label: 'Samsung A54', width: 1080, height: 2340, ratio: '9:16' },
  { id: 'pixel-9-pro', label: 'Google Pixel 9 Pro', width: 1280, height: 2856, ratio: '9:16' },
  { id: 'pixel-8', label: 'Google Pixel 8', width: 1080, height: 2400, ratio: '9:16' },
]
```
