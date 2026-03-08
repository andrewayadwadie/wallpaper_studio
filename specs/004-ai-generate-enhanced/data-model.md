# Data Model: AI Image Generation Enhanced UI

**Feature**: 004-ai-generate-enhanced
**Date**: 2026-03-08

---

## Existing Entities (from SPEC 003 — no schema changes)

### GeneratedImage (Prisma model — unchanged)

| Field | Type | Constraints | Notes |
|-------|------|------------|-------|
| id | UUID | PK, auto-generated | |
| userId | UUID | FK → User.id, NOT NULL | |
| prompt | String | NOT NULL, max 500 | User's original prompt |
| style | String | NOT NULL | One of 12 style slugs |
| size | String | NOT NULL | e.g., "1080x1920" |
| provider | Provider (enum) | NOT NULL | GEMINI or NANO_BANANA |
| cloudinaryUrl | String | NOT NULL | Hosted image URL |
| cloudinaryId | String | NOT NULL | Cloudinary public_id |
| aspectRatio | String | NOT NULL | e.g., "9:16" |
| createdAt | DateTime | auto | |
| updatedAt | DateTime | auto | |

**No database migration needed.** The `style` field stores whatever string the frontend sends — old values (minimalist, vintage) remain valid historical data.

---

## New Frontend-Only Entities (not persisted to DB)

### GenerationFormState

Extends the existing React Hook Form state. All new fields are composed into the prompt string before API submission.

| Field | Type | Default | Mapped To |
|-------|------|---------|-----------|
| prompt | string | "" | API `prompt` (base) |
| style | string | "" | API `style` |
| size | string | "1080x1920" | API `size` |
| provider | string | "gemini" | API `provider` |
| aspectRatio | "9:16" \| "1:1" \| "16:9" \| "custom" | "9:16" | Derives `size` |
| customWidth | number \| null | null | Derives `size` when ratio=custom |
| customHeight | number \| null | null | Derives `size` when ratio=custom |
| devicePreset | string \| null | null | Auto-sets `aspectRatio` |
| batchCount | 1 \| 2 \| 4 \| 8 | 1 | Loop count for sequential API calls |
| quality | "standard" \| "high" \| "ultra" | "high" | Appends suffix to prompt |
| audience | string | "general" | Appends "target audience: X" to prompt |
| textOverlay.enabled | boolean | false | Gates text overlay fields |
| textOverlay.text | string | "" | Appends to prompt when enabled |
| textOverlay.position | "top" \| "center" \| "bottom" | "bottom" | Appends to prompt when enabled |
| textOverlay.style | "minimal" \| "bold" \| "elegant" \| "neon" | "minimal" | Appends to prompt when enabled |
| seed.value | number \| null | null | Appends seed metadata to prompt |
| seed.locked | boolean | false | Preserves seed across regenerations |
| colorPalette | string[] | [] | Appends "dominant colors: ..." to prompt |

### GenerationSession

Tracks per-session state for stats display. Not persisted.

| Field | Type | Default | Notes |
|-------|------|---------|-------|
| generationTimes | number[] | [] | Duration of each generation in ms |
| avgGenerationTime | number | 0 | Computed: mean of generationTimes |

### BatchProgress

Tracks progress during batch generation.

| Field | Type | Default | Notes |
|-------|------|---------|-------|
| isGenerating | boolean | false | Modal visibility |
| currentIndex | number | 0 | 0-based index of current image |
| totalCount | number | 1 | Total images in batch |
| currentStep | number | 0 | 0-4 animation step index |
| results | GeneratedImageData[] | [] | Successfully generated images |
| failures | number | 0 | Count of failed generations |

### QuotaState

Already exists via `useAiFormData().quota`. Enhanced display.

| Field | Type | Source | Notes |
|-------|------|--------|-------|
| used | number | API `GET /quota` | Images generated today |
| limit | number | API `GET /quota` | Daily limit (50) |
| remaining | number | API `GET /quota` | limit - used |
| resetsAt | string (ISO) | API `GET /quota` | Midnight timestamp |
| warning | boolean | API `GET /quota` | true when used >= 40 |

---

## Prompt Composition Pipeline

The final prompt sent to the API is composed from multiple form fields:

```
[user prompt]
[+ quality suffix (if High or Ultra HD)]
[+ "target audience: {audience}" (if not "general")]
[+ "dominant colors: #hex, #hex" (if colors selected)]
[+ "include text '{text}' positioned at {position} in {style} style" (if text overlay enabled)]
[+ "seed: {seed}" (if seed provided)]
```

The provider then adds:
```
[+ "style: {style}, high quality wallpaper"]
[+ negative keywords: "Avoid: faces, text, watermark, ..."]
[+ wallpaper suffix: "no text, no UI elements, full bleed image, ..."]
```

---

## State Transitions

### Generation Flow

```
IDLE → PRE_CHECK → GENERATING → UPLOADING → COMPLETE
                  ↘ ERROR (per-image, batch continues)
                                           ↘ ERROR (upload failed)
```

### Batch Flow

```
IDLE → QUOTA_CHECK → [GENERATING_1 → COMPLETE_1] → [GENERATING_2 → COMPLETE_2] → ... → BATCH_DONE
                   ↘ INSUFFICIENT_CREDITS (abort)
```

### Readiness Checklist States

| Check Item | Green When | Red When |
|------------|-----------|----------|
| Prompt written | prompt.length >= 20 | prompt.length < 20 |
| Aspect ratio selected | Always (has default 9:16) | Never (always selected) |
| Style selected | style !== "" | style === "" |
| Sufficient credits | quota.remaining >= batchCount | quota.remaining < batchCount |
| Quality set | Always (has default "high") | Never (always set) |
