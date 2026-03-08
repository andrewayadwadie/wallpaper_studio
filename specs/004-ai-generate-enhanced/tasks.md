# Tasks: AI Image Generation Enhanced UI

**Input**: Design documents from `/specs/004-ai-generate-enhanced/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅, quickstart.md ✅

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure — minimal tasks since SPEC 003 foundation exists

- [ ] T001 Verify SPEC 003 backend + frontend running and accessible at http://localhost:3001 and http://localhost:5173

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented. This includes backend config updates and i18n keys.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Backend Configuration Updates

- [ ] T002 [P] Update styles config in `backend/src/modules/ai/ai.config.ts` — replace 6 styles with 12 new styles (cinematic, anime, abstract, nature, cosmic, dark, neon, watercolor, urban, minimal, pastel, cyberpunk) with lowercase slug IDs
- [ ] T003 [P] Update Zod schema in `backend/src/modules/ai/ai.schema.ts` — update `style` enum to match 12 new styles from ai.config.ts
- [ ] T004 Enhance Gemini provider in `backend/src/modules/ai/providers/gemini.provider.ts` — inject negative keywords (`"Avoid: faces, text, watermark, logo, UI elements, blurry, low quality, distorted, cropped"`) and wallpaper suffix (`"no text, no UI elements, full bleed image, suitable for mobile wallpaper, high quality"`) into the enrichedPrompt

### Frontend Localization & Form Infrastructure

- [ ] T005 [P] Add ~80 new i18n keys to `frontend/src/shared/i18n/locales/en/common.json` under `aiGenerate` namespace grouped by component section (stats, quotaBar, prompt, aspectRatio, batch, quality, advanced, textOverlay, seed, colorPalette, reference, audience, readiness, generateModal, recentOutputs, tips)
- [ ] T006 [P] Add ~80 Arabic translations to `frontend/src/shared/i18n/locales/ar/common.json` matching all new keys from T005
- [ ] T007 Create utility function `frontend/src/features/ai-generate/utils/buildEnrichedPrompt.ts` to compose final prompt from form state (adds quality suffix, audience tag, color palette, text overlay, seed)
- [ ] T008 Create `frontend/src/features/ai-generate/utils/validateForm.ts` with form validation logic for all fields (prompt min 20 chars, style required, aspect ratio has default, etc.)
- [ ] T009 Rework `frontend/src/pages/AiGeneratePage.tsx` layout — change from 2-column (form + preview) to 3-section layout (top stats row, main content area with form + preview, right sidebar with readiness + recent outputs + tips)

**Checkpoint**: Backend config updated, i18n complete, page layout ready for component placement — user story implementation can now begin

---

## Phase 3: User Story 1 — Describe & Generate a Wallpaper (Priority: P1) 🎯 MVP

**Goal**: Content creators can write a detailed prompt, select a visual style, pick an aspect ratio, and click Generate to produce a high-quality wallpaper image with full-screen loading animation and preview display.

**Independent Test**:
1. Write a prompt with 50+ characters
2. Select any style (visually highlighted)
3. Click Generate with 9:16 ratio (default)
4. Full-screen modal appears with animated progress steps
5. Image appears in preview panel within 30 seconds
6. Image is saved to history (appears in recent outputs)

### Implementation for User Story 1

#### Prompt Input Component
- [ ] T010 [P] [US1] Create `frontend/src/features/ai-generate/components/PromptInput.tsx` — textarea with 500-char limit, live character counter (green/yellow/red states), AI Enhance button that appends professional suffix, auto-detecting checklist (shows subject/mood/min 20 chars) per FR-001 through FR-004
- [ ] T011 [US1] Update form state type in `frontend/src/features/ai-generate/api/aiApi.ts` to include new prompt-related fields and export `GenerateImageRequest` interface with all new form fields

#### Style & Aspect Ratio Selection
- [ ] T012 [P] [US1] Create `frontend/src/features/ai-generate/components/StyleSelector.tsx` — chip grid with all 12 styles + emoji labels, single selection, visual highlight per FR-006 and FR-007
- [ ] T013 [P] [US1] Create `frontend/src/features/ai-generate/components/AspectRatioPicker.tsx` — visual ratio cards (9:16, 1:1, 16:9, Custom) with ratio preview shapes, Custom reveals width/height inputs, maps to existing size values per FR-009 and FR-010

#### Generation Modal & Animation
- [ ] T014 [P] [US1] Create `frontend/src/features/ai-generate/components/GenerateModal.tsx` — full-screen overlay modal with 5-step progress animation (Analyzing prompt → Sending to Gemini → Generating image → Uploading to Cloudinary → Done), auto-closes 1s after completion per FR-027 and FR-028
- [ ] T015 [US1] Create `frontend/src/features/ai-generate/hooks/useGenerateImage.ts` enhancement — add error handling, loading states, response mapping, success toast, and local session tracking of generation times for average calculation

#### Preview & History
- [ ] T016 [P] [US1] Create `frontend/src/features/ai-generate/components/RecentOutputs.tsx` — 3x2 thumbnail grid showing 6 most recent images from history, hover reveals download + favorite icons, "View all →" link per FR-029 and FR-030
- [ ] T017 [P] [US1] Update existing `GeneratedImagePreview.tsx` (if needed) to show generated image with download button and metadata display

#### Form Integration
- [ ] T018 [US1] Update `frontend/src/features/ai-generate/components/GenerationForm.tsx` to integrate PromptInput, StyleSelector, AspectRatioPicker components (depends on T010, T012, T013)
- [ ] T019 [US1] Implement form submission logic in `AiGeneratePage.tsx` — call buildEnrichedPrompt(), validate with validateForm(), call mutation, open modal, handle success/error per FR-027

**Checkpoint**: At this point, User Story 1 (core generation flow) should be fully functional and independently testable — user can generate a single wallpaper with style, aspect ratio, and see it in preview + history

---

## Phase 4: User Story 2 — Batch Generation (Priority: P2)

**Goal**: Content creators can select batch count (1/2/4/8) and click Generate to produce multiple image variations sequentially, with modal showing progress (Generating 2/4...) and all results saved to history.

**Independent Test**:
1. Set batch count to 4
2. Click Generate with valid prompt and style
3. Modal shows "Generating 1/4", then "2/4", etc. as each completes
4. After ~30s, all 4 images appear in recent outputs
5. History count increases by 4

### Implementation for User Story 2

- [ ] T020 [P] [US2] Create `frontend/src/features/ai-generate/components/BatchSelector.tsx` — button group for 1/2/4/8, shows credit cost (display-only: "Uses N credits"), color-coded cost levels per FR-012 and FR-035
- [ ] T021 [US2] Create or enhance `frontend/src/features/ai-generate/hooks/useBatchGenerate.ts` — sequential generation loop with:
  - Pre-check quota: `remaining >= batchCount` (FR-035)
  - Loop `batchCount` times, calling generate API sequentially
  - Update modal with "Generating X/N..." after each call
  - Collect successes + failures, continue on error
  - Per FR-013, FR-035
- [ ] T022 [US2] Enhance `GenerateModal.tsx` to show batch progress — update modal title/text based on batchIndex and batchTotal props, display "Generating 2/4..." alongside step name
- [ ] T023 [US2] Integrate batch selector into `AiGeneratePage.tsx` — form field for batchCount, quota pre-check before enabling Generate button, disable with "Insufficient credits" if remaining < batchCount (depends on T020, T021)

**Checkpoint**: User Story 2 is now functional — creators can batch generate 2-8 images and see sequential progress

---

## Phase 5: User Story 3 — Advanced Prompt Customisation (Priority: P2)

**Goal**: Content creators can use advanced options (text overlay, seed control, color palette) to fine-tune generated images, with all modifications appended to the prompt sent to Gemini.

**Independent Test**:
1. Open Advanced Options section (collapsed by default)
2. Enable Text in Image: type "Stay Curious", select Bottom position, select Bold style
3. Enter seed value 42, click lock
4. Select 2 colors via color swatches
5. Generate — confirm prompt in network tab includes: `"include text 'Stay Curious' positioned at bottom in bold style"` + `"dominant colors: #hex, #hex"` + `"seed: 42"`

### Implementation for User Story 3

- [ ] T024 [P] [US3] Create `frontend/src/features/ai-generate/components/AdvancedOptions.tsx` — collapsible section container with toggle header, smooth expand/collapse animation per FR-016
- [ ] T025 [P] [US3] Create `frontend/src/features/ai-generate/components/TextInImage.tsx` — toggle switch (OFF by default), text input, position select (Top/Center/Bottom), style select (Minimal/Bold/Elegant/Neon) all conditional on toggle per FR-017 and FR-018
- [ ] T026 [P] [US3] Create `frontend/src/features/ai-generate/components/SeedControl.tsx` — number input (nullable), random button (fills with 0-999999), lock button (toggles seed.locked state), seed appended to prompt when provided per FR-019
- [ ] T027 [P] [US3] Create `frontend/src/features/ai-generate/components/ColorPaletteLock.tsx` — up to 4 native color picker swatches, "+ Add color" button, display selected hex values, colors appended to prompt as "dominant colors: #hex, #hex" per FR-020
- [ ] T028 [P] [US3] Create `frontend/src/features/ai-generate/components/ReferenceImage.tsx` — tabs (Upload File, Paste URL, None), all tabs show "Coming Soon" badge and are non-functional, influence type chips + strength slider visible but disabled per FR-021
- [ ] T029 [US3] Integrate advanced sections into AdvancedOptions container in `AiGeneratePage.tsx` (depends on T024, T025, T026, T027, T028)
- [ ] T030 [US3] Update `buildEnrichedPrompt()` in T007 to include text overlay, seed, and color palette composition (if not already implemented)

**Checkpoint**: User Story 3 functional — creators can enable advanced options and see them reflected in the final prompt sent to the API

---

## Phase 6: User Story 4 — Target Audience & Quality Selection (Priority: P3)

**Goal**: Content creators can select a target audience (General, Kids, Teens, Professional, Premium, Gaming, Nature, Art, Abstract) and output quality (Standard, High, Ultra HD) to fine-tune the generated image characteristics.

**Independent Test**:
1. Select "Gaming" from audience chips
2. Select "Ultra HD" from quality cards
3. Generate — confirm prompt includes: `"target audience: gaming"` + `"photorealistic, ultra-detailed, 16K resolution, award-winning photography"`
4. High quality (default) appends: `"ultra-detailed, 8K resolution"`
5. Standard appends nothing beyond base suffix

### Implementation for User Story 4

- [ ] T031 [P] [US4] Create `frontend/src/features/ai-generate/components/AudienceSelector.tsx` — 9 chips (General, Kids, Teens, Professional, Premium, Gaming, Nature, Art, Abstract) with emoji, single selection, default General per FR-022
- [ ] T032 [P] [US4] Create `frontend/src/features/ai-generate/components/QualitySelector.tsx` — 3 cards (Standard/High/Ultra HD) with estimated time + credit cost (display-only), default High, single selection, color-coded by tier per FR-014 and FR-015
- [ ] T033 [US4] Integrate audience + quality into main form in `AiGeneratePage.tsx` (depends on T031, T032)
- [ ] T034 [US4] Update `buildEnrichedPrompt()` to append audience tag ("target audience: gaming") and quality suffix based on selection (depends on T007 baseline)

**Checkpoint**: User Story 4 functional — creators can select audience and quality tiers

---

## Phase 7: User Story 5 — Stats, Quota, and Readiness Feedback (Priority: P3)

**Goal**: Content creators see real-time feedback on their generation readiness, daily quota usage, and performance statistics, enabling them to make informed decisions.

**Independent Test**:
1. Page loads — stats row shows: Total Generated (from history count), Credits Used (from quota API), Avg. Quality Score (static 94%), Avg. Generation Time (0ms initially)
2. Quota bar shows progress (e.g., 12/50) and countdown (e.g., "Resets in 12h 34m")
3. Readiness checklist shows red for missing prompt, red for missing style, green for aspect ratio (has default), red for insufficient credits if batch > remaining, green for quality (has default)
4. After generation, avg time updates, checklist reflects new state
5. All fields update automatically when form changes

### Implementation for User Story 5

- [ ] T035 [P] [US5] Create `frontend/src/features/ai-generate/components/StatsRow.tsx` — 4 stat cards showing Total Generated, Credits Used, Avg. Quality Score (static 94%), Avg. Generation Time, all populated from API data on load and after generation per FR-024
- [ ] T036 [P] [US5] Create `frontend/src/features/ai-generate/components/QuotaBar.tsx` — progress bar (used/limit), countdown timer ("Resets in Xh Ym" calculated from resetsAt), color indicators (green when plenty, yellow when warning, red when exceeded) per FR-025
- [ ] T037 [P] [US5] Create `frontend/src/features/ai-generate/components/ReadinessCheck.tsx` — sidebar checklist with live indicators for: prompt written (>=20 chars), aspect ratio selected (always green, has default), style selected, sufficient credits (remaining >= batchCount), quality set (always green, has default), colors reflect status (green/red) per FR-026
- [ ] T038 [P] [US5] Create `frontend/src/features/ai-generate/components/WallpaperTips.tsx` — static info card with 5 professional wallpaper creation tips (read-only, hardcoded) per FR-032
- [ ] T039 [US5] Integrate stats, quota, readiness, tips into sidebar and top of page in `AiGeneratePage.tsx` layout (depends on T035, T036, T037, T038)
- [ ] T040 [US5] Track average generation time in GenerationSession state — store each generation duration, compute mean, display in stats row, update on each new generation

**Checkpoint**: User Story 5 functional — all dashboard feedback (stats, quota, readiness) working

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Integration, testing, and final refinements across all user stories

### Integration & Testing

- [ ] T041 [P] Verify hardcoded quality defaults in backend (FR-005) — negative keywords always injected, quality/wallpaper suffix always appended, no exposure in API response
- [ ] T042 [P] Test all 12 styles — verify each style ID is correct, styles appear in StyleSelector, correct style sent to API, displays in preview metadata
- [ ] T043 [P] Test all 9 audiences — verify chips selectable, correct audience appended to prompt, appears in network inspector
- [ ] T044 [P] Test quality tiers — Standard (no suffix), High (8K), Ultra HD (16K) all appended correctly, display-only credit costs
- [ ] T045 [P] Test prompt composition pipeline — verify buildEnrichedPrompt() correctly chains: base prompt → quality suffix → audience → colors → text overlay → seed in final API request
- [ ] T046 [P] Test aspect ratio picker — 9:16 default, 1:1/16:9 selectable, Custom reveals width/height, device preset dropdown auto-sets nearest ratio
- [ ] T047 Test device presets — 8 devices map correctly to aspect ratios, resolution displayed
- [ ] T048 Test batch generation end-to-end — batch=4, all 4 images generate, modal shows 1/4...4/4, all 4 in history after completion
- [ ] T049 Test quota pre-check — batch=8 with remaining=5 → Generate disabled, "Insufficient credits" shown, hover tooltip explains
- [ ] T050 Test error scenarios — API failure mid-batch, generation timeout, safety filter, network error all handled gracefully with toast

### Localization & RTL

- [ ] T051 [P] Verify RTL layout — switch frontend to Arabic, all new components render correctly in RTL mode (margins, padding, text direction), no LTR-specific positioning breaks
- [ ] T052 [P] Verify all i18n keys — spot-check ~80 keys in en and ar, no missing translations, all component text uses keys not hardcoded

### Browser & Responsiveness

- [ ] T053 [P] Test on desktop (1920x1080) — layout stable, sidebar visible, stats row full-width
- [ ] T054 Test on mobile (375x812) — stacked layout, form full-width, sidebar below, modal fits screen
- [ ] T055 Test native color picker — works on Chrome, Firefox, Safari, shows color swatches correctly

### Final Validation

- [ ] T056 Run quickstart.md verification scenarios — all 5 verification checks pass (prompt, styles, batch, quota, advanced options)
- [ ] T057 Generate sample wallpaper end-to-end — write prompt, select style, generate, download, verify image quality matches Gemini expectations

**Checkpoint**: All user stories integrated, tested, documented, and ready for deployment

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies - verify SPEC 003 baseline
- **Phase 2 (Foundational)**: Depends on Phase 1 completion - BLOCKS all user stories
  - Backend config (T002-T004) can run in parallel [P]
  - i18n (T005-T006) can run in parallel [P]
  - Form infrastructure (T007-T009) sequential with form setup
- **Phase 3 (US1 - P1)**: Depends on Phase 2 completion
  - Component creation (T010-T017) mostly parallel [P] except form integration (T018-T019)
  - This is the MVP — stop and validate here for initial delivery
- **Phase 4 (US2 - P2)**: Depends on Phase 3 completion
  - Batch components (T020-T022) can parallel [P], integration (T023) sequential
- **Phase 5 (US3 - P2)**: Depends on Phase 3 completion (same priority as US2)
  - Advanced components (T024-T028) mostly parallel [P], integration (T029-T030) sequential
- **Phase 6 (US4 - P3)**: Depends on Phase 2 completion
  - Quality/Audience components (T031-T032) parallel [P], integration (T033-T034) sequential
- **Phase 7 (US5 - P3)**: Depends on Phase 2 completion
  - Stats components (T035-T038) mostly parallel [P], integration/tracking (T039-T040) sequential
- **Phase 8 (Polish)**: Depends on all user stories being complete
  - Testing tasks (T041-T055) can run in parallel [P]
  - Final validation (T056-T057) sequential

### Critical Path to MVP

1. Complete Phase 1 (verify baseline)
2. Complete Phase 2 (foundational config + i18n)
3. Complete Phase 3 (US1 - core generation)
4. **STOP** and validate US1 independently
5. Deploy/demo if satisfied, or continue with Phase 4-7

### Parallel Opportunities

**Phase 2 Parallelization**:
```
T002 (styles config) — can run parallel
T003 (schema update) — can run parallel (different file)
T004 (provider enrichment) — can run sequential after T003 (depends on schema)
T005 (i18n en) — can run parallel
T006 (i18n ar) — can run parallel (different file)
T007 (buildEnrichedPrompt) — sequential after T006 (needs keys)
```

**Phase 3 Parallelization (after T008 page layout)**:
```
T010 (PromptInput) — parallel
T012 (StyleSelector) — parallel
T013 (AspectRatioPicker) — parallel
T014 (GenerateModal) — parallel
T016 (RecentOutputs) — parallel
T015 (useGenerateImage hook) — parallel
→ T011 (form interface) — depends on above components to know field structure
→ T018 (form integration) — depends on all components
→ T019 (submission logic) — depends on T018
```

**Phase 4-7 Parallelization** (after Phase 3):
- US2, US3, US4, US5 can all work in parallel once Phase 2 is done
- Within each story, components can parallel [P] until integration

---

## Implementation Strategy

### MVP First (Recommended for Fast Delivery)

```
1. Complete Phase 1 (T001) — 5min baseline check
2. Complete Phase 2 (T002-T009) — 2-3 hours backend + i18n
3. Complete Phase 3 (T010-T019) — 3-4 hours core generation
4. **STOP and VALIDATE**: Test User Story 1 independently
   - Can user generate a single image with style + aspect ratio?
   - Does it appear in preview + history?
   - Do toasts show success/error?
5. **DEPLOY MVP** if satisfied — User Story 1 is fully functional
6. Continue with Phase 4-7 for enhanced features (batch, advanced, stats, audience, quality)
7. Phase 8 polish after all stories
```

**Time Estimate**: ~9-10 hours for MVP (Phase 1-3), ~8-10 hours for full feature (Phase 4-7), ~3-4 hours polish

### Incremental Delivery by Priority

- **Release 1 (US1)**: Core generation — user can describe + generate single image ✅ MVP
- **Release 2 (US2+US3)**: Batch + Advanced — power users get fine control
- **Release 3 (US4+US5)**: Audience + Stats — professional creators get full dashboard
- Each release is independently tested and deployable

### Parallel Team Strategy

With 2-3 developers after Phase 2:

```
Developer A: Phase 3 (US1) — 3-4 hours
Developer B: Phase 4 (US2) + Phase 5 (US3) — 4-5 hours
Developer C: Phase 6 (US4) + Phase 7 (US5) — 4-5 hours
→ All complete around same time
→ Phase 8 (Polish) — all team together ~3-4 hours
```

---

## Notes

- [P] = tasks can run in parallel (different files, no blocking dependencies)
- [Story] label = US1/US2/US3/US4/US5 — maps task to specific user story for traceability
- Each user story phase can be independently completed and tested
- Verify form validations fail for missing required fields (prompt, style, aspect ratio, quality inferred)
- Test batch generation with GEMINI_DEV_MOCK=true to avoid consuming quota during development
- All i18n keys must be present in both locales before feature is complete
- Readiness checklist must update synchronously as form changes (no lag)
- Quota pre-check happens before ANY generation attempt (prevents partial batch failures)
