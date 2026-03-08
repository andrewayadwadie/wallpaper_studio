# Quickstart: AI Image Generation Enhanced UI

**Feature**: 004-ai-generate-enhanced
**Date**: 2026-03-08 (updated)

---

## Prerequisites

1. SPEC 003 fully implemented and working (backend + frontend)
2. Docker containers running: PostgreSQL (port 5434) + Redis (port 6379)
3. Backend running on http://localhost:3001
4. Frontend running on http://localhost:5173
5. Valid GEMINI_API_KEY in `backend/.env` (or `GEMINI_DEV_MOCK=true` for testing)

## New Dependencies

```bash
# Backend — file upload support
cd backend
npm install @fastify/multipart
```

## Development Setup

```bash
# Ensure on feature branch
git checkout 004-ai-generate-enhanced

# Backend
cd backend
npm install
npm run dev

# Frontend — no new dependencies needed
cd frontend
npm run dev
```

## Implementation Order

### Phase 1: Backend Updates

1. **`ai.config.ts`** — 37 styles with emoji + category fields (DONE)
2. **`ai.schema.ts`** — Zod enum updated to 37 styles (DONE)
3. **`ai.routes.ts`** — Add reference-upload and reference-url endpoints
4. **`ai.controller.ts`** — Add reference upload/URL handlers, update generate to accept referenceId
5. **`ai.service.ts`** — Add reference image processing: temp storage, Gemini multimodal description
6. **`gemini.provider.ts`** — Add `describeImage()` method using gemini-2.0-flash multimodal

### Phase 2: Frontend Core Components

Build order (dependency-driven):

1. **PromptInput.tsx** — Textarea + char counter + AI Enhance + checklist
2. **StyleSelector.tsx** — 37 styles grouped by 6 categories with collapsible sections
3. **AspectRatioPicker.tsx** — Ratio cards + device presets
4. **BatchSelector.tsx** — 1/2/4/8 button group
5. **QualitySelector.tsx** — Standard/High/Ultra HD cards

### Phase 3: Frontend Advanced Components

6. **AdvancedOptions.tsx** — Collapsible container
7. **TextOverlayControl.tsx** — Toggle + text input + position + style
8. **SeedControl.tsx** — Number + random + lock
9. **ColorPaletteControl.tsx** — Color swatches up to 4
10. **ReferenceImageControl.tsx** — Upload/URL tabs + influence type + strength slider
11. **AudienceSelector.tsx** — 9 chips with icons

### Phase 4: Frontend Dashboard Components

12. **StatsRow.tsx** — 4 stat cards
13. **QuotaBar.tsx** — Progress bar + countdown

### Phase 5: Generation Flow

14. **GenerateModal.tsx** — Full-screen animation modal
15. **Batch generation hook** — Sequential generation with progress
16. **useReferenceImage.ts** — Upload/URL hook for reference image management

### Phase 6: Page Assembly & i18n

17. **AiGeneratePage.tsx** — Reworked layout (stats + quota + form + sidebar)
18. **i18n updates** — New style labels + reference image keys (en + ar)

## Verification

After implementation, verify:

1. **Prompt**: 500-char limit, counter colors, AI Enhance appends suffix
2. **Styles**: 37 styles visible in 6 grouped categories, single selection, correct ID sent to API
3. **Batch**: Select 4, generate — modal shows 1/4...4/4, all 4 in history
4. **Quota pre-check**: Set batch=8 with 5 remaining — Generate disabled
5. **Advanced options**: Text overlay, seed, color palette modify the prompt correctly
6. **Reference image**: Upload file -> thumbnail shown -> generate -> prompt enriched with description
7. **Reference URL**: Paste URL -> thumbnail shown -> generate -> prompt enriched
8. **Influence type**: Select "Color Palette" -> only color descriptors merged into prompt
9. **Stats**: Cards populated from API data on page load
10. **i18n**: Switch to Arabic — all strings translated, RTL layout correct
11. **Error handling**: API failure mid-batch — failed image skipped, batch continues

## Testing with Dev Mock

```bash
# In backend/.env
GEMINI_DEV_MOCK=true
```

This returns random images from picsum.photos instead of calling Gemini.
