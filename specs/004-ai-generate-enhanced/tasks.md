# Tasks: AI Image Generation Enhanced UI

**Input**: Design documents from `/specs/004-ai-generate-enhanced/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Verify baseline and install new dependencies

- [X] T001 Verify SPEC 003 backend + frontend running and accessible at http://localhost:3001 and http://localhost:5173
- [X] T002 Install `@fastify/multipart` in `backend/` for reference image file upload support

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Backend config, i18n, utilities, and page layout that MUST be complete before user stories

### Backend Configuration

- [X] T003 [P] Update styles config in `backend/src/modules/ai/ai.config.ts` — 37 styles with id, label, emoji, organized in 6 categories (Original, Cultural & Historical, Artistic & Historical, Scientific & Technical, Specialized Nature, Modern & Innovative)
- [X] T004 [P] Update Zod schema in `backend/src/modules/ai/ai.schema.ts` — update `style` enum to match all 37 style IDs from ai.config.ts
- [X] T005 Add `category` field to each style in `backend/src/modules/ai/ai.config.ts` — add category string (original, cultural, artistic, scientific, nature, modern) for frontend grouping via styles API
- [X] T006 Update styles endpoint response in `backend/src/modules/ai/ai.routes.ts` or `ai.controller.ts` to include emoji and category fields in the GET /styles response

### Frontend Localization

- [X] T007 [P] Add i18n keys to `frontend/src/shared/i18n/locales/en/common.json` — style labels for 37 styles, 6 category names, and all component section keys under `aiGenerate` namespace
- [X] T008 [P] Add Arabic translations to `frontend/src/shared/i18n/locales/ar/common.json` — matching all new keys from T007

### Frontend Utilities & Layout

- [X] T009 [P] Create `frontend/src/features/ai-generate/utils/buildEnrichedPrompt.ts` — compose final prompt from form state (quality suffix, audience tag, color palette, text overlay, seed)
- [X] T010 [P] Create `frontend/src/features/ai-generate/utils/validateForm.ts` — form validation for all fields (prompt 20-500 chars, 37 valid styles, aspect ratio, quality, text overlay, seed, color palette, batch quota)
- [X] T011 Rework `frontend/src/pages/AiGeneratePage.tsx` layout — 3-section layout (stats row top, form 2/3 + sidebar 1/3, sidebar has tips only — no readiness check, no recent outputs)

**Checkpoint**: Backend config updated, i18n complete, utilities ready, page layout restructured

---

## Phase 3: User Story 1 — Describe & Generate a Wallpaper (Priority: P1) MVP

**Goal**: Content creators can write a prompt, select from 37 categorized styles, pick an aspect ratio, and generate a wallpaper with full-screen loading animation.

**Independent Test**: Write 50+ char prompt, select Cinematic style, keep 9:16 default, click Generate — modal animates, image appears in preview within 30s.

### Implementation for User Story 1

- [X] T012 [P] [US1] Create `frontend/src/features/ai-generate/components/PromptInput.tsx` — textarea with 500-char limit, live counter (green 0-399, yellow 400-479, red 480-500), AI Enhance button appends professional suffix, prompt checklist (subject/mood/min 20 chars) per FR-001 through FR-004
- [X] T013 [P] [US1] Create `frontend/src/features/ai-generate/components/StyleSelector.tsx` — 37 styles grouped in 6 collapsible category sections with emoji + label chips, single selection, highlighted active chip per FR-006 and FR-007
- [X] T014 [P] [US1] Create `frontend/src/features/ai-generate/components/AspectRatioPicker.tsx` — 4 visual ratio cards (9:16 default, 1:1, 16:9, Custom), Custom reveals width/height inputs, device preset dropdown (9 devices) auto-sets nearest ratio per FR-009 through FR-011
- [X] T015 [P] [US1] Create `frontend/src/features/ai-generate/components/GenerateModal.tsx` — full-screen overlay with 5-step progress animation (Analyzing prompt -> Sending to Gemini -> Generating -> Uploading to Cloudinary -> Done), auto-close 1s after completion per FR-027 and FR-028
- [X] T016 [US1] Update `frontend/src/features/ai-generate/components/GenerationForm.tsx` — integrate PromptInput, StyleSelector, AspectRatioPicker, wire up form state with React Hook Form (depends on T012, T013, T014)
- [X] T017 [US1] Implement generation flow in `frontend/src/pages/AiGeneratePage.tsx` — call buildEnrichedPrompt(), open GenerateModal, handle mutation success/error, show result in preview (depends on T015, T016)

**Checkpoint**: US1 complete — user can generate a single wallpaper with 37 styles, aspect ratios, full animation

---

## Phase 4: User Story 2 — Batch Generation (Priority: P2)

**Goal**: Generate multiple image variations sequentially with progress tracking.

**Independent Test**: Set batch=4, generate — modal shows "Generating 1/4" through "4/4", all 4 saved to history.

### Implementation for User Story 2

- [X] T018 [P] [US2] Create `frontend/src/features/ai-generate/components/BatchSelector.tsx` — button group for 1/2/4/8, shows credit cost (display-only), "Insufficient credits" warning when batchCount > remaining per FR-012 and FR-035
- [X] T019 [US2] Create or enhance `frontend/src/features/ai-generate/hooks/useBatchGenerate.ts` — sequential generation loop: pre-check quota, loop batchCount times calling generate API, update modal progress "Generating X/N...", collect successes/failures, continue on error per FR-013
- [X] T020 [US2] Enhance `GenerateModal.tsx` to accept batchIndex/batchTotal props and display batch progress text alongside step animation
- [X] T021 [US2] Integrate BatchSelector into GenerationForm and wire batch generation flow in `AiGeneratePage.tsx` (depends on T018, T019, T020)

**Checkpoint**: US2 complete — batch generation with sequential progress display

---

## Phase 5: User Story 3 — Advanced Prompt Customisation (Priority: P2)

**Goal**: Text overlay, seed control, and color palette lock modify the generation prompt.

**Independent Test**: Enable text overlay ("Stay Curious", Bottom, Bold), set seed 42, pick 2 colors — confirm prompt includes all in network tab.

### Implementation for User Story 3

- [X] T022 [P] [US3] Create `frontend/src/features/ai-generate/components/AdvancedOptions.tsx` — collapsible section with toggle header, smooth expand/collapse animation per FR-016
- [X] T023 [P] [US3] Create `frontend/src/features/ai-generate/components/TextOverlayControl.tsx` — toggle (OFF default), conditional text input, position select (Top/Center/Bottom), style select (Minimal/Bold/Elegant/Neon) per FR-017 and FR-018
- [X] T024 [P] [US3] Create `frontend/src/features/ai-generate/components/SeedControl.tsx` — number input (nullable), random button (0-999999), lock toggle (preserves seed on regenerate) per FR-019
- [X] T025 [P] [US3] Create `frontend/src/features/ai-generate/components/ColorPaletteControl.tsx` — up to 4 native `<input type="color">` swatches, "+ Add Color" button, remove button per swatch, hex values shown per FR-020
- [X] T026 [US3] Integrate advanced components into AdvancedOptions wrapper in GenerationForm, ensure buildEnrichedPrompt() includes text overlay, seed, and color palette in composed prompt (depends on T022-T025)

**Checkpoint**: US3 complete — advanced options modify the generation prompt

---

## Phase 6: User Story 4 — Target Audience & Quality Selection (Priority: P3)

**Goal**: Audience and quality selections append metadata to the generation prompt.

**Independent Test**: Select "Gaming" audience + "Ultra HD" quality, generate — prompt contains "target audience: gaming" and "photorealistic, ultra-detailed, 16K resolution, award-winning photography".

### Implementation for User Story 4

- [X] T027 [P] [US4] Create `frontend/src/features/ai-generate/components/AudienceSelector.tsx` — 9 chips with emoji (General, Kids, Teens, Professional, Premium, Gaming, Nature, Art, Abstract), single selection, default General per FR-022 and FR-023
- [X] T028 [P] [US4] Create `frontend/src/features/ai-generate/components/QualitySelector.tsx` — 3 radio cards (Standard/High default/Ultra HD) with estimated time + credit cost (display-only), maps to prompt suffix per FR-014 and FR-015
- [X] T029 [US4] Integrate AudienceSelector and QualitySelector into GenerationForm, wire to buildEnrichedPrompt() for audience tag and quality suffix composition (depends on T027, T028)

**Checkpoint**: US4 complete — audience and quality modify the prompt

---

## Phase 7: User Story 5 — Stats & Quota Feedback (Priority: P3)

**Goal**: Real-time stats cards and quota bar with countdown provide generation feedback.

**Independent Test**: Page loads — stats row shows Total Generated, Credits Used, Avg Quality (94%), Avg Gen Time; quota bar shows progress + "Resets in Xh Ym".

### Implementation for User Story 5

- [X] T030 [P] [US5] Create `frontend/src/features/ai-generate/components/StatsRow.tsx` — 4 stat cards: Total Generated (from history API total), Credits Used (from quota used/limit), Avg Quality Score (static 94%), Avg Generation Time (session-local) per FR-024
- [X] T031 [P] [US5] Create `frontend/src/features/ai-generate/components/QuotaBar.tsx` — progress bar (used/limit), countdown timer to midnight (computed from resetsAt), color-coded (green/yellow/red) per FR-025
- [X] T032 [US5] Integrate StatsRow at top of page and QuotaBar below stats in `AiGeneratePage.tsx`, wire to quota/history API data and session generation time tracking (depends on T030, T031)

**Checkpoint**: US5 complete — stats and quota feedback working

---

## Phase 8: User Story 6 — Reference Image Influence (Priority: P3)

**Goal**: Users can upload or paste URL of a reference image. Backend sends it to Gemini multimodal for description extraction, filters by influence type, and merges into generation prompt.

**Independent Test**: Upload a sunset photo, select "Color Palette" influence, generate — prompt includes color descriptors extracted from the reference.

### Backend Implementation

- [X] T033 [US6] Add Zod schemas in `backend/src/modules/ai/ai.schema.ts` — `ReferenceUploadSchema` (multipart validation), `ReferenceUrlSchema` (url body), update `GenerateRequestSchema` with optional `referenceId`, `influenceType` (enum: colorPalette|composition|style|all), `strength` (enum: low|medium|high)
- [X] T034 [US6] Add reference image routes in `backend/src/modules/ai/ai.routes.ts` — `POST /reference-upload` (multipart), `POST /reference-url` (JSON body), `GET /reference/:id/preview` (serve temp file)
- [X] T035 [US6] Add reference image handlers in `backend/src/modules/ai/ai.controller.ts` — `uploadReference` (validate file, store temp, return referenceId), `submitReferenceUrl` (validate URL, store metadata), `getReferencePreview` (serve file bytes)
- [X] T036 [US6] Add reference image service methods in `backend/src/modules/ai/ai.service.ts` — `storeReferenceFile(file)` (save to temp dir with UUID), `storeReferenceUrl(url)`, `getReferenceData(referenceId)` (read file or fetch URL), `cleanupReference(referenceId)` (delete temp file after generation or 1hr TTL)
- [X] T037 [US6] Add `describeImage(imageBuffer, mimeType)` method in `backend/src/modules/ai/providers/gemini.provider.ts` — use `gemini-2.5-flash` model with `createPartFromBase64()`, send structured prompt requesting style/colors/composition/mood description, return text description
- [X] T038 [US6] Update generate flow in `backend/src/modules/ai/ai.service.ts` — if `referenceId` provided, call `getReferenceData()`, call `describeImage()`, filter description by `influenceType`, apply `strength` weighting (low=brief, medium=moderate, high=detailed), prepend to prompt before calling Imagen provider, cleanup temp file after generation

### Frontend Implementation

- [X] T039 [P] [US6] Create `frontend/src/features/ai-generate/hooks/useReferenceImage.ts` — upload mutation (multipart FormData to POST /reference-upload), URL submission mutation (POST /reference-url), state management for referenceId/previewUrl/influenceType/strength
- [X] T040 [P] [US6] Create `frontend/src/features/ai-generate/components/ReferenceImageControl.tsx` — 3 tabs (Upload File, Paste URL, None default), Upload tab: file picker + drag-and-drop (JPEG/PNG/WebP, 5MB max), URL tab: text input + validate button, thumbnail preview with remove button, influence type chips (Color Palette/Composition/Style/All), strength selector (Low/Medium/High) per FR-021 and FR-036 through FR-041
- [X] T041 [US6] Integrate ReferenceImageControl into AdvancedOptions section in GenerationForm, pass referenceId + influenceType + strength to generate API request (depends on T039, T040)
- [X] T042 [US6] Add reference image i18n keys to `frontend/src/shared/i18n/locales/en/common.json` and `frontend/src/shared/i18n/locales/ar/common.json` — update reference section keys (remove "comingSoon", add upload/URL/influence/strength labels)

**Checkpoint**: US6 complete — reference image uploaded/URL'd, described by Gemini multimodal, merged into generation prompt

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Integration testing, RTL verification, and final validation

### Functional Verification

- [ ] T043 [P] Test all 37 styles — verify each style ID sent to API correctly, styles grouped by category in StyleSelector, selected style highlighted
- [ ] T044 [P] Test prompt composition pipeline — verify buildEnrichedPrompt() chains: base prompt + quality + audience + colors + text overlay + seed, and backend appends: reference description + style + negative keywords + wallpaper suffix
- [ ] T045 [P] Test batch generation end-to-end — batch=4, all 4 generate sequentially, modal shows 1/4...4/4, all saved to history
- [ ] T046 [P] Test quota pre-check — batch=8 with remaining=5 results in disabled Generate button with "Insufficient credits" message
- [ ] T047 [P] Test reference image upload — upload JPEG < 5MB, thumbnail shown, generate with "Color Palette" influence, confirm prompt enriched with color descriptors
- [ ] T048 [P] Test reference image URL — paste valid image URL, thumbnail loads, generate with "All" influence, confirm prompt enriched
- [ ] T049 [P] Test error scenarios — API failure mid-batch (batch continues), reference upload > 5MB (rejected), invalid URL (error shown), quota=0 (Generate disabled)

### Localization & Layout

- [ ] T050 [P] Verify RTL layout — switch to Arabic, all new components render correctly in RTL (margins, text direction, chip alignment)
- [ ] T051 [P] Verify all i18n keys — spot-check keys in en and ar, no missing translations, no hardcoded text in components
- [ ] T052 [P] Test responsive layout — desktop (1920x1080) sidebar visible, mobile (375x812) stacked layout, modal fits viewport

### Final Validation

- [ ] T053 Run quickstart.md verification scenarios — all 11 checks pass (prompt, styles, batch, quota, advanced, reference upload, reference URL, influence type, stats, i18n, error handling)
- [ ] T054 Generate sample wallpaper end-to-end — write prompt, select style, upload reference image, set audience + quality, generate, download, verify quality

**Checkpoint**: All user stories integrated, tested, and ready for deployment

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — verify baseline + install deps
- **Phase 2 (Foundational)**: Depends on Phase 1 — BLOCKS all user stories
- **Phase 3 (US1 - P1)**: Depends on Phase 2 — MVP target
- **Phase 4 (US2 - P2)**: Depends on Phase 3 (needs GenerateModal, generation flow)
- **Phase 5 (US3 - P2)**: Depends on Phase 2 (independent of US1 flow, but needs buildEnrichedPrompt)
- **Phase 6 (US4 - P3)**: Depends on Phase 2 (independent, just needs form + buildEnrichedPrompt)
- **Phase 7 (US5 - P3)**: Depends on Phase 2 (independent, just needs API data hooks)
- **Phase 8 (US6 - P3)**: Depends on Phase 2 (backend tasks independent, frontend needs AdvancedOptions from US3)
- **Phase 9 (Polish)**: Depends on all desired user stories being complete

### Critical Path to MVP

1. Phase 1: T001-T002 (baseline + deps)
2. Phase 2: T003-T011 (config + i18n + utils + layout)
3. Phase 3: T012-T017 (core generation)
4. **STOP and VALIDATE**: Test US1 independently

### Parallel Opportunities

**Phase 2** (after T001-T002):
```
T003 + T004 (backend config) — parallel
T005 + T006 (backend styles API) — sequential after T003
T007 + T008 (i18n en + ar) — parallel
T009 + T010 (utils) — parallel
T011 (page layout) — after T009, T010
```

**Phase 3** (after Phase 2):
```
T012 (PromptInput) + T013 (StyleSelector) + T014 (AspectRatioPicker) + T015 (GenerateModal) — all parallel
T016 (form integration) — after T012, T013, T014
T017 (generation flow) — after T015, T016
```

**Phase 5-8** (after Phase 2, independent of each other):
```
US3 (T022-T026) + US4 (T027-T029) + US5 (T030-T032) — can all run in parallel
US6 backend (T033-T038) — can run parallel with frontend stories
US6 frontend (T039-T042) — after T022 (needs AdvancedOptions) and T033-T038 (needs backend)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + Phase 2: Setup + foundational
2. Phase 3: Core generation with 37 styles, aspect ratios, animation
3. **VALIDATE**: Single image generation works end-to-end
4. Deploy MVP

### Incremental Delivery

- **Release 1 (US1)**: Core generation — 37 styles, aspect ratios, animation
- **Release 2 (US2+US3)**: Batch + Advanced options — power user features
- **Release 3 (US4+US5)**: Audience + Stats — professional dashboard
- **Release 4 (US6)**: Reference image influence — creative control

---

## Notes

- [P] = tasks can run in parallel (different files, no blocking dependencies)
- [USn] = maps task to specific user story for traceability
- Tasks marked [X] are already completed from previous implementation sessions
- Test batch generation with `GEMINI_DEV_MOCK=true` to avoid consuming Gemini quota
- Reference image temp files auto-cleaned after generation or 1hr TTL
- All i18n keys must be present in both en + ar locales before feature is complete
