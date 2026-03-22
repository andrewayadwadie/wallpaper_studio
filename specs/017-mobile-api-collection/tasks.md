# Tasks: Mobile API Collection & Documentation

**Input**: Design documents from `/specs/017-mobile-api-collection/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md, quickstart.md

**Tests**: Not requested — no test tasks generated.

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the mobile module directory and shared Zod schemas

- [X] T001 Create mobile module directory at `backend/src/modules/mobile/`
- [X] T002 Create Zod validation schemas at `backend/src/modules/mobile/mobile.schema.ts` — define `AppIdParamSchema` (params: `{ appId: uuid }`), `CategoryContentParamSchema` (params: `{ appId: uuid, categoryId: uuid }`), and `PaginationQuerySchema` (query: `{ page?: int default 1, limit?: int 1-50 default 20, classificationId?: uuid }`)

**Checkpoint**: Mobile module directory exists, schemas importable.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Register mobile routes in server — MUST complete before any endpoint work

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T003 Create mobile routes file at `backend/src/modules/mobile/mobile.routes.ts` — register as Fastify plugin with NO auth middleware (no `verifyToken`, no `verifyAdmin`); define route stubs for `GET /apps/:appId`, `GET /apps/:appId/categories/:categoryId/content`, and `GET /apps/:appId/categories/:categoryId/classifications`
- [X] T004 Create mobile controller file at `backend/src/modules/mobile/mobile.controller.ts` — export `mobileController` object with stub handlers (`getApp`, `getCategoryContent`, `getClassifications`) that return 501 Not Implemented
- [X] T005 Register mobile routes in `backend/src/server.ts` — import `mobileRoutes` and register with prefix `/api/v1/mobile`

**Checkpoint**: Foundation ready — `GET /api/v1/mobile/apps/:appId` returns 501. No authentication required.

---

## Phase 3: User Story 1 — Public App Data Endpoint (Priority: P1) 🎯 MVP

**Goal**: Mobile client can retrieve full app data (metadata + all categories with type, id, imageCount) in a single request.

**Independent Test**: `curl http://localhost:3001/api/v1/mobile/apps/{APP_ID}` — response includes app metadata and categories array with id, name, type, displayOrder, imageCount.

### Implementation for User Story 1

- [X] T006 [US1] Implement `getApp` handler in `backend/src/modules/mobile/mobile.controller.ts` — validate `appId` param with Zod schema, call `appsService.getApp(appId)` to get app with categories, call `categoriesService.listCategories(appId)` to get categories with counts, transform response to mobile shape: `{ app: { id, name, description, platform, about, privacyPolicy, termsOfUse, androidShareLink, iphoneShareLink, contactEmail, categories: [{ id, name, type, displayOrder, imageCount }] } }` where `imageCount = _count.imageAssignments + (_count.uploadedImages ?? 0)`
- [X] T007 [US1] Wire `getApp` route in `backend/src/modules/mobile/mobile.routes.ts` — connect `GET /apps/:appId` to `mobileController.getApp`, add Zod param validation

**Checkpoint**: App data endpoint works. Categories include type and imageCount. 404 for non-existent app.

---

## Phase 4: User Story 2 — Public Category Content Endpoint with Pagination (Priority: P1)

**Goal**: Mobile client can paginate through content items in a category, with correct fields for each category type (IMAGES, VIDEOS, IMAGE_CLASSIFICATION).

**Independent Test**: `curl "http://localhost:3001/api/v1/mobile/apps/{APP_ID}/categories/{CAT_ID}/content?page=1&limit=20"` — returns paginated items with url, thumbUrl, isTopRated, mediaType, and classification metadata for IMAGE_CLASSIFICATION categories.

### Implementation for User Story 2

- [X] T008 [US2] Update `backend/src/modules/apps/categories.service.ts` — in `getCategoryImages`, expand the classification include to also select `thumbnailUrl`: change `include: { classification: { select: { id: true, name: true } } }` to `include: { classification: { select: { id: true, name: true, thumbnailUrl: true } } }`, and add `classificationThumbnailUrl: u.classification?.thumbnailUrl ?? null` to the `uploadedMapped` object
- [X] T009 [US2] Implement `getCategoryContent` handler in `backend/src/modules/mobile/mobile.controller.ts` — validate params and query with Zod schemas, call `categoriesService.getCategoryImages(appId, categoryId, page, limit, classificationId)`, transform each item to mobile shape: `{ id, url: item.imageUrl, thumbUrl, isTopRated, mediaType: item.mediaType ?? 'IMAGE', classificationId, classificationName, classificationThumbnailUrl, createdAt: item.assignedAt }`; return `{ items, pagination }`
- [X] T010 [US2] Wire `getCategoryContent` route in `backend/src/modules/mobile/mobile.routes.ts` — connect `GET /apps/:appId/categories/:categoryId/content` to `mobileController.getCategoryContent`

**Checkpoint**: Category content endpoint works with pagination. VIDEO items show mediaType. IMAGE_CLASSIFICATION items include classification metadata.

---

## Phase 5: User Story 3 — Postman Collection Export (Priority: P1)

**Goal**: Comprehensive Postman collection JSON file documenting all endpoints (admin + mobile) with descriptions, parameters, and example responses.

**Independent Test**: Import `backend/postman/wallpaper-studio.json` into Postman, run all requests against a running backend, verify all return successful responses.

### Implementation for User Story 3

- [X] T011 [US3] Build comprehensive Postman collection at `backend/postman/wallpaper-studio.json` — organize in folders: Auth (login, refresh, logout, me), Apps (list, create, get, update, delete, profile), Categories (list, create, update, delete, get images), Classifications (list, create, update, delete), Content (upload image, assign unsplash, update image, delete image), Unsplash (search, categories), AI Generate (generate, history, providers, add to app), Mobile (get app, get content, get classifications). Each request includes: description, URL with path/query params, request body examples, auth header where needed. Use `{{baseUrl}}` variable (default `http://localhost:3001`), `{{accessToken}}` for admin auth, and example UUIDs for path params.
- [ ] T012 [US3] Test the Postman collection — start backend server, run through each folder's requests manually verifying 200/201 responses, fix any incorrect URLs or body shapes

**Checkpoint**: Postman collection imports cleanly and all requests work against a live backend.

---

## Phase 6: User Story 4 — Public Classifications List Endpoint (Priority: P2)

**Goal**: Mobile client can list all classifications in an IMAGE_CLASSIFICATION category, with id, name, thumbnailUrl, and itemCount.

**Independent Test**: `curl http://localhost:3001/api/v1/mobile/apps/{APP_ID}/categories/{CAT_ID}/classifications` — returns classifications array with itemCount.

### Implementation for User Story 4

- [X] T013 [US4] Implement `getClassifications` handler in `backend/src/modules/mobile/mobile.controller.ts` — validate params with Zod, verify category exists and is type IMAGE_CLASSIFICATION (return 400 if not), call `classificationsService.listClassifications(categoryId)`, transform to mobile shape: `{ classifications: [{ id, name, thumbnailUrl, itemCount: _count.uploadedImages }] }`
- [X] T014 [US4] Wire `getClassifications` route in `backend/src/modules/mobile/mobile.routes.ts` — connect `GET /apps/:appId/categories/:categoryId/classifications` to `mobileController.getClassifications`

**Checkpoint**: Classifications endpoint works. Returns 400 for non-IMAGE_CLASSIFICATION categories. Returns 404 for non-existent category.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final verification across all stories

- [X] T015 Run TypeScript compilation (`npx tsc --noEmit`) in `backend/` — fix any type errors
- [ ] T016 Run quickstart.md validation — start backend, test all 6 scenarios from quickstart.md, verify all responses match expected shapes
- [ ] T017 Update Postman collection with any final URL or response changes from implementation

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 completion — BLOCKS all user stories
- **User Stories (Phases 3-6)**: All depend on Phase 2 completion
  - US1 (Phase 3): Can start immediately after Phase 2
  - US2 (Phase 4): Can start immediately after Phase 2 (independent of US1)
  - US3 (Phase 5): Should start after US1 + US2 + US4 are complete (needs final endpoint URLs for collection)
  - US4 (Phase 6): Can start immediately after Phase 2 (independent of US1/US2)
- **Polish (Phase 7)**: Depends on all stories being complete

### User Story Dependencies

- **US1 (App Data)**: After Phase 2 — no deps on other stories
- **US2 (Category Content)**: After Phase 2 — no deps on other stories
- **US3 (Postman Collection)**: After US1 + US2 + US4 complete (needs all endpoints finalized)
- **US4 (Classifications)**: After Phase 2 — no deps on other stories

### Parallel Opportunities

- T001, T002 can run in parallel (Setup phase)
- T003, T004 are sequential (T003 imports from T004)
- US1, US2, US4 can all run in parallel after Phase 2 (different handler functions in same controller)
- T015, T016 can run sequentially in Polish phase

---

## Parallel Example: After Phase 2

```bash
# Launch US1, US2, and US4 simultaneously:
Task T006: "Implement getApp handler in mobile.controller.ts"
Task T008: "Update categories.service.ts — add classificationThumbnailUrl"
Task T013: "Implement getClassifications handler in mobile.controller.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T002)
2. Complete Phase 2: Foundational (T003-T005)
3. Complete Phase 3: User Story 1 (T006-T007)
4. **STOP and VALIDATE**: `curl` the app data endpoint, verify response shape
5. Continue with remaining stories

### Incremental Delivery

1. Setup + Foundational → Mobile module registered, routes return 501
2. US1 (App Data) → Test app endpoint → MVP done
3. US2 (Category Content) + US4 (Classifications) → Test content + classifications
4. US3 (Postman Collection) → Build and test comprehensive collection
5. Polish → Final validation

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story
- No new database migrations or Prisma schema changes needed
- The mobile controller calls existing service functions — no new service layer
- T008 is the only task that modifies an existing file outside the mobile module (categories.service.ts)
- The Postman collection (T011) is the most time-consuming task — it requires documenting ~25 endpoints
