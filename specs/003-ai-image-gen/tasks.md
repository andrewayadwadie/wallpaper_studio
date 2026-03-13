# Tasks: AI Image Generation

**Input**: Design documents from `/specs/003-ai-image-gen/`
**Prerequisites**: plan.md, spec.md, data-model.md, contracts/, research.md, quickstart.md

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.
**Tests**: No test tasks — not requested in spec.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install new packages, add env vars, and scaffold directories.

- [X] T001 Install @google/genai and cloudinary npm packages in backend/package.json (run: `cd backend && npm install @google/genai cloudinary`)
- [X] T002 Add GEMINI_API_KEY, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, CLOUDINARY_UPLOAD_PRESET, NANO_BANANA_API_KEY, NANO_BANANA_API_URL placeholder vars to backend/.env.example
- [X] T003 [P] Create backend module directories: backend/src/modules/ai/ and backend/src/modules/ai/providers/
- [X] T004 [P] Create frontend feature directories: frontend/src/features/ai-generate/components/, frontend/src/features/ai-generate/hooks/, frontend/src/features/ai-generate/api/

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Database schema, Cloudinary singleton, provider interface, Zod schemas, and static config — everything all user stories depend on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T005 Add Provider enum (GEMINI, NANO_BANANA) and GeneratedImage model (id, userId, prompt, style, size, provider, cloudinaryUrl, cloudinaryId, aspectRatio, createdAt) with @@index([userId]) and @@index([createdAt(sort: Desc)]) and @@map("generated_images") to backend/prisma/schema.prisma
- [X] T006 Add `generatedImages GeneratedImage[]` relation to the existing User model in backend/prisma/schema.prisma
- [X] T007 Run `cd backend && npx prisma migrate dev --name add_generated_images` to create and apply the migration for the generated_images table
- [X] T008 Create Cloudinary v2 singleton (configure with env vars: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) and export `cloudinary` instance in backend/src/shared/lib/cloudinary.ts
- [X] T009 Define `ImageGenerationProvider` TypeScript interface with `generate(params: { prompt: string; aspectRatio: string; style: string }): Promise<{ base64Image: string; mimeType: string }>` in backend/src/modules/ai/providers/provider.interface.ts
- [X] T010 [P] Define STYLES array (minimalist, abstract, nature, dark, neon, vintage), SIZES array (1080x1920→9:16, 1080x1080→1:1, 1920x1080→16:9, 2160x3840→9:16), and PROVIDERS array (gemini available:true, nanoBanana available:false) as typed const arrays in backend/src/modules/ai/ai.config.ts
- [X] T011 [P] Define Zod schemas: GenerateRequestSchema (prompt 1–500, style enum, size enum, provider enum, category optional UUID), GenerateResponseSchema, HistoryQuerySchema (page default 1, limit default 20 max 100), QuotaResponseSchema in backend/src/modules/ai/ai.schema.ts

**Checkpoint**: Schema migrated, Cloudinary singleton ready, interface and Zod schemas defined — user story implementation can now begin.

---

## Phase 3: User Story 1 — Generate AI Wallpaper Image (Priority: P1) 🎯 MVP

**Goal**: Admin fills the generation form, clicks Generate, sees loading state, receives a generated image preview with quota display. Backend calls Gemini/Imagen 3, uploads result to Cloudinary, persists the record, and enforces Redis 5-min cache + daily quota.

**Independent Test**: Navigate to /ai-generate, fill the form (prompt + style + size + provider), click Generate, verify a Cloudinary-hosted image appears in the preview. Repeat the same request within 5 min and verify `cached: true` returned instantly.

### Backend Implementation for User Story 1

- [X] T012 Implement GeminiProvider class implementing ImageGenerationProvider: initialize `@google/genai` SDK with GEMINI_API_KEY, use model `imagen-3.0-generate-001`, call `generateImages({ prompt, aspectRatio, numberOfImages: 1 })`, extract base64 from response, handle SAFETY finishReason as AppError 400, handle other errors as AppError 502 in backend/src/modules/ai/providers/gemini.provider.ts
- [X] T013 [P] Implement NanaBananaProvider class implementing ImageGenerationProvider: throw `AppError.unprocessable('Nano Banana 2 provider not yet configured')` in generate() — mark with TODO comment for future implementation in backend/src/modules/ai/providers/nanoBanana.provider.ts
- [X] T014 Create AiRepository class with Prisma: `create(data)` → insert GeneratedImage row; `findById(id, userId)` → fetch single row; export singleton instance in backend/src/modules/ai/ai.repository.ts
- [X] T015 Create AiService class with: `checkAndIncrementQuota(userId)` using Redis INCR on `quota:generate:{userId}:{YYYY-MM-DD}` key with EXPIREAT midnight (throw AppError 429 if count > 50, return warning:true if count >= 40); `getCachedResult(cacheKey)` and `setCachedResult(cacheKey, url)` using Redis GET/SETEX 300s on `ai:cache:{sha256hash}`; `generateImage(userId, dto)` orchestrating quota check → cache check → provider selection → generate() call → Cloudinary upload (data URI format) → DB persist → cache store → return GenerateResponse; `getQuota(userId)` returning used/limit/remaining/resetsAt/warning in backend/src/modules/ai/ai.service.ts
- [X] T016 Create AiController class with: `generateImage(request, reply)` calling aiService.generateImage(), returning 200 with API envelope; `getQuota(request, reply)` calling aiService.getQuota(); `getStyles(request, reply)` returning STYLES config; `getSizes(request, reply)` returning SIZES config; `getProviders(request, reply)` returning PROVIDERS config in backend/src/modules/ai/ai.controller.ts
- [X] T017 Create ai.routes.ts: register fastify plugin with prefix `/api/v1/ai`; add `preHandler: [verifyToken]` to all routes; register POST /generate, GET /quota, GET /styles, GET /sizes, GET /providers with correct Zod schemas for request/reply serialization in backend/src/modules/ai/ai.routes.ts
- [X] T018 Register AI routes plugin in backend/src/app.ts: `app.register(import('./modules/ai/ai.routes'), { prefix: '' })` (prefix already included in routes file)

### Frontend Implementation for User Story 1

- [X] T019 [P] Add all ai-generate i18n keys to frontend/src/shared/i18n/locales/en/common.json: page title, form labels (prompt, style, size, provider, category), button labels (generate, regenerate, download, addToApp, confirm, cancel), placeholder text, error messages, quota warning, quota limit message, loading text, empty history message, history section title, modal title, topRated label, success/error toast messages
- [X] T020 [P] Add Arabic translations for all ai-generate i18n keys to frontend/src/shared/i18n/locales/ar/common.json mirroring the en/common.json keys added in T019
- [X] T021 Create aiApi.ts exporting: `generateImage(dto)` → POST /api/v1/ai/generate; `getStyles()` → GET /api/v1/ai/styles; `getSizes()` → GET /api/v1/ai/sizes; `getProviders()` → GET /api/v1/ai/providers; `getQuota()` → GET /api/v1/ai/quota — all using the shared axios instance with auth interceptors in frontend/src/features/ai-generate/api/aiApi.ts
- [X] T022 Create useGenerateImage.ts: TanStack Query `useMutation` calling aiApi.generateImage(); expose `mutate`, `isPending`, `data`, `error`; on error show react-hot-toast error toast; export typed result type in frontend/src/features/ai-generate/hooks/useGenerateImage.ts
- [X] T023 [P] Create ProviderToggle.tsx: two-button toggle (Gemini Pro | Nano Banana 2) using brand tokens; mark Nano Banana 2 as disabled (available:false from GET /providers); accept `value` and `onChange` props; localized labels via useTranslation in frontend/src/features/ai-generate/components/ProviderToggle.tsx
- [X] T024 [P] Create StyleSelector.tsx: grid of style cards (3 columns); each card shows style label; selected card highlighted with brand-cyan border; accept `value`, `onChange`, `styles` props; skeleton loading state when styles not yet fetched in frontend/src/features/ai-generate/components/StyleSelector.tsx
- [X] T025 [P] Create SizeSelector.tsx: horizontal card group showing Portrait, Square, Landscape, 4K; each card shows label + dimensions; selected card highlighted; accept `value`, `onChange`, `sizes` props; skeleton loading state in frontend/src/features/ai-generate/components/SizeSelector.tsx
- [X] T026 Create GenerationForm.tsx: React Hook Form + Zod validation (prompt required min 1 max 500, style required, size required, provider required); character counter for prompt textarea; render StyleSelector, SizeSelector, ProviderToggle, category dropdown (GET /api/v1/categories); Generate button with spinner when `isPending`; Regenerate button re-submits same values; show quota warning banner when remaining < 10; disable Generate when quota exhausted; accept `onSubmit` callback prop in frontend/src/features/ai-generate/components/GenerationForm.tsx
- [X] T027 Create GeneratedImagePreview.tsx: display generated image full-width with object-cover; zoom/fullscreen via dialog (Shadcn Dialog); show prompt, style, size, provider metadata below image; expose `imageData` prop typed as GenerateResponse; skeleton state when no image yet in frontend/src/features/ai-generate/components/GeneratedImagePreview.tsx
- [X] T028 Create AiGeneratePage.tsx: import GenerationForm, GeneratedImagePreview; manage `generatedImage` state; call useGenerateImage mutation on form submit; show loading skeleton during generation; show error toast on failure; render Generate/Regenerate/Download/"Add to App" action buttons below preview; use brand-bg background and responsive two-column layout (form left, preview right on desktop; stacked on mobile) in frontend/src/pages/AiGeneratePage.tsx
- [X] T029 Add /ai-generate lazy route in frontend/src/router/index.tsx pointing to AiGeneratePage; protect with auth guard (redirect to /login if not authenticated)
- [X] T030 Add AI Generate navigation item to frontend/src/layouts/Sidebar.tsx: use Sparkles icon from lucide-react; localized label via useTranslation (aiGenerate key); active state with brand-cyan color; position after existing nav items

**Checkpoint**: Full US1 flow functional — admin can generate images, see loading state, view preview, and see quota status.

---

## Phase 4: User Story 2 — Save Generated Image to an App (Priority: P2)

**Goal**: Admin clicks "Add to App" after generation, selects an app and category, optionally marks as Top Rated, and confirms — the Cloudinary URL is saved to the content library via POST /api/v1/content/images.

**Independent Test**: Generate an image, click "Add to App", select an app and category, confirm, then verify the image appears in the content library with the permanent Cloudinary URL.

- [X] T031 [P] Add saveToApp() to frontend/src/features/ai-generate/api/aiApi.ts: POST /api/v1/content/images with body `{ generatedImageId, appId, categoryId, topRated }`, return created content item
- [X] T032 [P] Add getApps() to frontend/src/features/ai-generate/api/aiApi.ts: GET /api/v1/apps returning apps list for modal selector
- [X] T033 Create AddToAppModal.tsx: Shadcn Dialog; app selector dropdown (loads from GET /api/v1/apps via useQuery); category selector dropdown (loads from GET /api/v1/categories); "Top Rated" checkbox; Confirm button calling aiApi.saveToApp(); show success toast on 201, error toast on failure; accept `isOpen`, `onClose`, `generatedImageId`, `generatedImageUrl` props; validate app selection required before submit in frontend/src/features/ai-generate/components/AddToAppModal.tsx
- [X] T034 Wire AddToAppModal into AiGeneratePage.tsx: add `isAddToAppOpen` state; open modal on "Add to App" button click; pass `generatedImage.id` and `generatedImage.cloudinaryUrl` to modal; close modal on success or cancel in frontend/src/pages/AiGeneratePage.tsx

**Checkpoint**: Admin can assign any generated image to an app via the modal. US1 and US2 both independently functional.

---

## Phase 5: User Story 3 — Download Generated Image (Priority: P3)

**Goal**: Admin clicks "Download" and the generated image file is saved to their device.

**Independent Test**: Generate an image, click Download, verify the image file downloads to the device's downloads folder.

- [X] T035 Add download handler to GeneratedImagePreview.tsx: create an `<a>` element with `href` set to cloudinaryUrl and `download` attribute set to `wallpaper-{id}.png`; programmatically click it; add a `onDownload` callback prop in frontend/src/features/ai-generate/components/GeneratedImagePreview.tsx
- [X] T036 Expose "Download" button in AiGeneratePage.tsx that calls the download handler on GeneratedImagePreview when a generated image exists in frontend/src/pages/AiGeneratePage.tsx

**Checkpoint**: Download works for freshly generated images.

---

## Phase 6: User Story 4 — Browse and Reuse Past Generations (Priority: P4)

**Goal**: Admin opens the history panel, sees all past generated images with metadata (prompt, style, size, provider, date), can select a past image and perform "Add to App" or "Download" actions on it.

**Independent Test**: Generate 2+ images, navigate to history, verify both appear ordered by newest-first with correct metadata. Select one and verify "Add to App" and "Download" work identically to freshly generated images.

### Backend for User Story 4

- [X] T037 Add `findByUserId(userId: string, page: number, limit: number)` to AiRepository: paginated query `ORDER BY createdAt DESC` with skip/take, also return total count in backend/src/modules/ai/ai.repository.ts
- [X] T038 Add `getHistory(userId, page, limit)` method to AiService: call repository.findByUserId, return `{ items, total, page, limit }` in backend/src/modules/ai/ai.service.ts
- [X] T039 Add `getHistory(request, reply)` handler to AiController: parse and validate HistoryQuerySchema query params, call aiService.getHistory(), return 200 with paginated envelope in backend/src/modules/ai/ai.controller.ts
- [X] T040 Add `GET /history` route to the AI routes plugin in backend/src/modules/ai/ai.routes.ts with verifyToken preHandler

### Frontend for User Story 4

- [X] T041 Add `getHistory(page, limit)` to frontend/src/features/ai-generate/api/aiApi.ts: GET /api/v1/ai/history with query params, return paginated HistoryResponse
- [X] T042 Create useGenerationHistory.ts: TanStack Query `useQuery` with key `['ai-history', page]` calling aiApi.getHistory(); expose `data`, `isLoading`, `isError`, `page`, `setPage`; enable pagination in frontend/src/features/ai-generate/hooks/useGenerationHistory.ts
- [X] T043 Create GenerationHistory.tsx: grid of image cards (thumbnail + prompt preview + style/size/date badges); empty state message when `items.length === 0`; pagination controls; clicking a card selects it and shows full preview with "Add to App" and "Download" action buttons; skeleton loading while fetching; accept `onAddToApp(item)` and `onDownload(item)` callback props in frontend/src/features/ai-generate/components/GenerationHistory.tsx
- [X] T044 Integrate GenerationHistory panel into AiGeneratePage.tsx: add tabbed or collapsible section below the generation form; pass `onAddToApp` and `onDownload` callbacks that reuse the existing AddToAppModal and download handler logic in frontend/src/pages/AiGeneratePage.tsx

**Checkpoint**: Admin can browse all past generations and reuse them without regenerating.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Postman collection, env examples, final validation.

- [X] T045 Add actual values for GEMINI_API_KEY and CLOUDINARY_* env vars to backend/.env (from project credentials) — ensure backend/.env is in .gitignore and these values are NOT committed to source
- [X] T046 [P] Update backend/postman/wallpaper-studio.json: add AI folder with requests for POST /api/v1/ai/generate, GET /api/v1/ai/quota, GET /api/v1/ai/history, GET /api/v1/ai/styles, GET /api/v1/ai/sizes, GET /api/v1/ai/providers — all with Bearer auth pre-request script
- [X] T047 [P] Verify quota warning banner appears in AiGeneratePage.tsx when GET /api/v1/ai/quota returns `warning: true` (used >= 40), and that Generate button is disabled when `remaining === 0`
- [X] T048 [P] Verify RTL layout in Arabic mode for AiGeneratePage, GenerationForm, GeneratedImagePreview, AddToAppModal, and GenerationHistory — switch language to Arabic and confirm correct text direction and no layout breakage
- [X] T049 Run quickstart.md Scenarios 1–6 manually against running backend and frontend; fix any issues found

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 — BLOCKS all user story phases
- **US1 (Phase 3)**: Depends on Phase 2 — backend and frontend tasks within this phase can overlap once backend schemas are ready
- **US2 (Phase 4)**: Depends on Phase 3 (AddToAppModal needs generatedImage from US1 flow)
- **US3 (Phase 5)**: Depends on Phase 3 (download acts on a generated image); can overlap with US2
- **US4 (Phase 6)**: Backend tasks (T037–T040) depend only on Phase 2; frontend tasks (T041–T044) depend on Phase 3 frontend completion
- **Polish (Phase 7)**: Depends on all user stories complete

### User Story Dependencies

- **US1 (P1)**: Foundational complete → can start; no dependency on other stories
- **US2 (P2)**: US1 frontend complete (needs generated image state and page structure)
- **US3 (P3)**: US1 frontend complete (needs GeneratedImagePreview component); independent of US2
- **US4 (P4)**: Phase 2 complete for backend; US1 frontend complete for frontend integration

### Within Phase 3 (US1)

- Backend: T012 → T014 → T015 → T016 → T017 → T018 (sequential)
- T013 [P] can run alongside T012
- Frontend: T019, T020 [P] → T021 → T022 → T023, T024, T025 [P] → T026 → T027 → T028 → T029 → T030

---

## Parallel Execution Examples

### Phase 1 (can all start together after T001, T002)

```
T003: Create backend/src/modules/ai/ directories
T004: Create frontend/src/features/ai-generate/ directories
```

### Phase 2 (T010 and T011 can run in parallel after T009)

```
T010: Create ai.config.ts (STYLES, SIZES, PROVIDERS)
T011: Create ai.schema.ts (Zod schemas)
```

### Phase 3 Backend (T013 parallel with T012)

```
T012: Implement gemini.provider.ts
T013: Implement nanoBanana.provider.ts (stub)
```

### Phase 3 Frontend (after T021)

```
T023: ProviderToggle.tsx
T024: StyleSelector.tsx
T025: SizeSelector.tsx
```

### Phase 4 (T031 and T032 parallel)

```
T031: Add saveToApp() to aiApi.ts
T032: Add getApps() to aiApi.ts
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (schema migration, Cloudinary, interface, Zod)
3. Complete Phase 3: User Story 1 (backend + frontend)
4. **STOP and VALIDATE**: Admin can generate images end-to-end with quota + cache working
5. Deploy/demo if ready

### Incremental Delivery

1. Setup + Foundational → Infrastructure ready
2. US1 → Generation page live (MVP)
3. US2 → Add to App modal live
4. US3 → Download live
5. US4 → History panel live
6. Polish → Postman collection, RTL checks, quickstart validation

---

## Notes

- [P] tasks = different files, no dependency conflicts
- Gemini returns base64 — backend must decode and upload to Cloudinary before returning to frontend
- Nano Banana 2 provider is a stub — `available: false` in GET /providers; frontend should disable its toggle
- Redis keys: `ai:cache:{sha256hash}` (5 min TTL) and `quota:generate:{userId}:{YYYY-MM-DD}` (midnight EXPIREAT)
- Daily quota: INCR before generation, DECR if count > 50 (roll back), EXPIREAT midnight on first INCR
- Cloudinary upload: use `data:image/png;base64,{base64}` data URI format with `upload_preset: ANDREW_STUDIO`
- All API responses must use the project's mandatory envelope: `{ success, data, message }`
- Mark each task `[X]` in this file immediately upon completion
