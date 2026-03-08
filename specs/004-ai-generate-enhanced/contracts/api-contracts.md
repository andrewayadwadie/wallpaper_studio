# API Contracts: AI Image Generation Enhanced UI

**Feature**: 004-ai-generate-enhanced
**Date**: 2026-03-08

---

## Existing Endpoints (unchanged interface, behavior changes noted)

### POST /api/v1/ai/generate

**Auth**: Required (Bearer token)

**Request Body** (unchanged schema):
```json
{
  "prompt": "string (1-500 chars, required)",
  "style": "string (enum, required)",
  "size": "string (enum, required)",
  "provider": "string (enum, required)",
  "category": "string (UUID, optional)"
}
```

**Style Enum Change** (backend update):
- Before: `minimalist | abstract | nature | dark | neon | vintage`
- After: `cinematic | anime | abstract | nature | cosmic | dark | neon | watercolor | urban | minimal | pastel | cyberpunk`

**Behavior Change**: The provider now enriches the prompt with:
1. Quality/wallpaper suffix: `"no text, no UI elements, full bleed image, suitable for mobile wallpaper, high quality"`
2. Negative keywords: `"Avoid: faces, text, watermark, logo, UI elements, blurry, low quality, distorted, cropped."`

**Note**: The frontend composes the prompt before sending. The `prompt` field arriving at the API already contains audience tags, color palette, text overlay, quality tier suffix, and seed metadata. The backend adds only the provider-level enrichment listed above.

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

**Error Responses** (unchanged):
- `400` — Content policy violation (`CONTENT_POLICY`)
- `422` — Validation failed (invalid style/size/provider)
- `429` — Quota exceeded (`QUOTA_EXCEEDED`)
- `502` — AI provider error (`AI_PROVIDER_ERROR`) or upload failed (`UPLOAD_FAILED`)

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

**Frontend Usage Change**: Previously displayed as a simple warning. Now drives:
- Stats row "Credits Used" card
- Quota progress bar + countdown timer
- Readiness checklist "sufficient credits" check
- Batch pre-check: `remaining >= batchCount`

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
    "items": [
      {
        "id": "uuid",
        "cloudinaryUrl": "https://...",
        "prompt": "string",
        "style": "string",
        "size": "string",
        "provider": "gemini",
        "createdAt": "ISO-8601"
      }
    ],
    "total": 42,
    "page": 1,
    "limit": 20
  },
  "message": "History retrieved"
}
```

**Frontend Usage Change**: Previously used only for the full history panel. Now also drives:
- Stats row "Total Generated" card (`total` field)
- Recent Outputs mini gallery (first 6 items from page 1)

---

### GET /api/v1/ai/styles

**Auth**: Required

**Response Change**:
```json
{
  "success": true,
  "data": [
    { "id": "cinematic", "label": "Cinematic" },
    { "id": "anime", "label": "Anime" },
    { "id": "abstract", "label": "Abstract" },
    { "id": "nature", "label": "Nature" },
    { "id": "cosmic", "label": "Cosmic" },
    { "id": "dark", "label": "Dark" },
    { "id": "neon", "label": "Neon" },
    { "id": "watercolor", "label": "Watercolor" },
    { "id": "urban", "label": "Urban" },
    { "id": "minimal", "label": "Minimal" },
    { "id": "pastel", "label": "Pastel" },
    { "id": "cyberpunk", "label": "Cyberpunk" }
  ],
  "message": "Styles retrieved"
}
```

---

### GET /api/v1/ai/sizes

**Auth**: Required

**Response** (unchanged — 4 sizes remain the same):
```json
{
  "success": true,
  "data": [
    { "id": "1080x1920", "label": "Portrait", "width": 1080, "height": 1920, "aspectRatio": "9:16" },
    { "id": "1080x1080", "label": "Square", "width": 1080, "height": 1080, "aspectRatio": "1:1" },
    { "id": "1920x1080", "label": "Landscape", "width": 1920, "height": 1080, "aspectRatio": "16:9" },
    { "id": "2160x3840", "label": "4K", "width": 2160, "height": 3840, "aspectRatio": "9:16" }
  ],
  "message": "Sizes retrieved"
}
```

---

### GET /api/v1/ai/providers

**Auth**: Required

**Response** (unchanged):
```json
{
  "success": true,
  "data": [
    { "id": "gemini", "label": "Gemini Pro", "available": true },
    { "id": "nanoBanana", "label": "Nano Banana 2", "available": false }
  ],
  "message": "Providers retrieved"
}
```

---

## Frontend-Only Contracts (no API involvement)

### Prompt Composition Contract

The frontend builds the final prompt string from form state before calling `POST /generate`:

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

When "AI Enhance" button is clicked on a non-empty prompt:

```typescript
const AI_ENHANCE_SUFFIX = ', professional wallpaper photography, masterful composition, stunning visual impact, award-winning digital art'
```

Append `AI_ENHANCE_SUFFIX` to existing prompt text (respecting 500-char limit — truncate suffix if needed).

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
