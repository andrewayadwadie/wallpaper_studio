# Quickstart: AI Image Generation Enhanced UI

**Feature**: 004-ai-generate-enhanced
**Date**: 2026-03-08

---

## Prerequisites

1. SPEC 003 fully implemented and working (backend + frontend)
2. Docker containers running: PostgreSQL (port 5400) + Redis (port 6379)
3. Backend running on http://localhost:3001
4. Frontend running on http://localhost:5173
5. Valid GEMINI_API_KEY in `backend/.env` (or `GEMINI_DEV_MOCK=true` for testing)

## Development Setup

```bash
# Ensure on feature branch
git checkout 004-ai-generate-enhanced

# Backend — only 2 files change, no new dependencies
cd backend
npm run dev

# Frontend — no new dependencies needed
cd frontend
npm run dev
```

## Implementation Order

### Phase 1: Backend Changes (2 files)

1. **`backend/src/modules/ai/ai.config.ts`** — Update STYLES array from 6 to 12 styles
2. **`backend/src/modules/ai/providers/gemini.provider.ts`** — Add negative keywords + wallpaper suffix to enrichedPrompt
3. **`backend/src/modules/ai/ai.schema.ts`** — Update style enum in Zod schema to match new 12 styles

### Phase 2: Frontend Core Components

Build order (dependency-driven):

1. **PromptInput.tsx** — Textarea + char counter + AI Enhance + checklist (replaces inline textarea)
2. **StyleSelector.tsx** — Update to 12 styles with emoji chips
3. **AspectRatioPicker.tsx** — Ratio cards + device presets (replaces SizeSelector)
4. **BatchSelector.tsx** — 1/2/4/8 button group
5. **QualitySelector.tsx** — Standard/High/Ultra HD cards

### Phase 3: Frontend Advanced Components

6. **AdvancedOptions.tsx** — Collapsible container
7. **TextInImage.tsx** — Toggle + inputs
8. **SeedControl.tsx** — Number + random + lock
9. **ColorPaletteLock.tsx** — Color swatches
10. **ReferenceImage.tsx** — Tabs with Coming Soon
11. **AudienceSelector.tsx** — 9 chips

### Phase 4: Frontend Dashboard & Sidebar

12. **StatsRow.tsx** — 4 stat cards
13. **QuotaBar.tsx** — Progress bar + countdown
14. **ReadinessCheck.tsx** — Live checklist
15. **RecentOutputs.tsx** — 3x2 thumbnail grid
16. **WallpaperTips.tsx** — Static tips card

### Phase 5: Generation Flow

17. **GenerateModal.tsx** — Full-screen animation modal
18. **Batch generation hook** — Sequential generation with progress
19. **Prompt composition utility** — `buildEnrichedPrompt()` function

### Phase 6: Page Assembly & i18n

20. **AiGeneratePage.tsx** — Major rework with new layout
21. **en/common.json** — Add ~80 new i18n keys
22. **ar/common.json** — Add ~80 Arabic translations

## Verification

After implementation, verify:

1. **Prompt**: 500-char limit, counter colors (green/yellow/red), AI Enhance appends suffix
2. **Styles**: 12 styles visible, single selection, correct ID sent to API
3. **Batch**: Select 4, generate — modal shows 1/4...4/4, all 4 in history
4. **Quota pre-check**: Set batch=8 with 5 remaining — Generate disabled, "Insufficient credits" shown
5. **Advanced options**: Text overlay, seed, color palette all modify the prompt correctly
6. **Stats**: Cards populated from API data on page load
7. **i18n**: Switch to Arabic — all strings translated, RTL layout correct
8. **Error handling**: API failure mid-batch — failed image skipped, batch continues

## Testing with Dev Mock

For rapid testing without consuming Gemini API quota:

```bash
# In backend/.env
GEMINI_DEV_MOCK=true
```

This returns random images from picsum.photos instead of calling Gemini.
