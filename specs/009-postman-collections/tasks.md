# Implementation Tasks: Professional Postman Collections

**Branch**: `009-postman-collections` | **Date**: 2026-03-11
**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

---

## Phase 1: Setup

- [X] T001 Create `backend/postman/` directory if it doesn't exist
- [X] T002 [P] Review existing auth module structure at `backend/src/modules/auth/` to understand current patterns
- [X] T003 [P] Review existing `backend/prisma/schema.prisma` to understand User model structure
- [X] T004 [P] Verify backend server is running and accessible at `http://localhost:3001`

---

## Phase 2: Foundational

- [X] T005 Review existing auth routes in `backend/src/modules/auth/auth.routes.ts` to understand routing patterns
- [X] T006 Review existing auth controller in `backend/src/modules/auth/auth.controller.ts` to understand handler patterns
- [X] T007 Review existing auth service in `backend/src/modules/auth/auth.service.ts` to understand business logic patterns
- [X] T008 Review existing auth schemas in `backend/src/modules/auth/auth.schema.ts` to understand DTO patterns
- [X] T009 [P] Review existing middleware at `backend/src/shared/middleware/verifyToken.ts` and `verifyAdmin.ts` to understand verifyToken and verifyAdmin
- [X] T010 [P] Review existing API response envelope pattern to ensure consistency

---

## Phase 3: User Story 1 — Mobile App Collection

**Goal**: Mobile app developer can import collection and immediately explore API with auto-populating test scripts

**Independent Test**: Import Mobile App collection, run "Get All Apps" → "Get App Categories" → "Get Category Images" → "Get Top Rated Images". All return 200 with documented response shapes and IDs auto-captured.

- [X] T011 [US1] Create test data seeding script at `backend/postman/seed-test-data.sql` with 3 apps, 9 categories, 45 images using hardcoded UUIDs
- [ ] T012 [US1] Test seed script by running `psql $DATABASE_URL < backend/postman/seed-test-data.sql` and verify data exists
- [X] T013 [P] [US1] Create Mobile App collection JSON structure at `backend/postman/mobile-app-collection.json` with v2.1.0 schema and collection metadata
- [X] T014 [P] [US1] Define environment variables in `backend/postman/mobile-app-collection.json`: baseUrl (http://localhost:3001), appId, categoryId, accessToken with pre-populated example values
- [X] T015 [P] [US1] Create "Apps" folder in collection with GET All Apps request including platform filter query param example
- [X] T016 [US1] Add test script to GET All Apps request in `backend/postman/mobile-app-collection.json` that captures `apps[0].id` into `appId` variable
- [X] T017 [P] [US1] Add GET Single App request to Apps folder in collection with `{{appId}}` path parameter
- [X] T018 [P] [US1] Create "Categories" folder in collection with GET App Categories request for `{{appId}}`
- [X] T019 [US1] Add test script to GET App Categories request in `backend/postman/mobile-app-collection.json` that captures `categories[0].id` into `categoryId` variable
- [X] T020 [P] [US1] Add GET Category Detail request to Categories folder with `{{categoryId}}` path parameter
- [X] T021 [P] [US1] Create "Images" folder in collection with GET Category Images request with page/limit query params
- [X] T022 [P] [US1] Add GET Top Rated Images request to Images folder with `{{categoryId}}` and `?isTopRated=true` query param
- [X] T023 [US1] Add comprehensive descriptions to all requests in collection explaining purpose, parameters, and response shapes
- [X] T024 [US1] Add example responses to all requests in collection showing full API envelope structure
- [ ] T025 [US1] Validate collection JSON against Postman v2.1.0 schema using Postman import or Newman validation
- [ ] T026 [US1] Import collection into Postman and run all requests sequentially to verify auto-capturing of IDs works correctly

---

## Phase 4: User Story 2 — Admin User Management Collection + Backend Endpoints

**Goal**: Admin can manage user accounts via collection with full CRUD operations and backend supports new endpoints

**Independent Test**: Import Admin User Management collection, run login → register → edit → delete. All succeed and backend returns correct responses.

### Backend Implementation

- [X] T027 [US2] Add password complexity validation schema to `backend/src/modules/auth/auth.schema.ts` (min 12 chars, uppercase, lowercase, number, special char)
- [X] T028 [P] [US2] Add RegisterAdminInput Zod schema to `backend/src/modules/auth/auth.schema.ts` with name, email, password fields
- [X] T029 [P] [US2] Add UpdateCredentialsInput Zod schema to `backend/src/modules/auth/auth.schema.ts` with optional email and password fields
- [X] T030 [US2] Export inferred TypeScript types from new schemas in `backend/src/modules/auth/auth.schema.ts`
- [X] T031 [P] [US2] Implement `register()` method in auth service at `backend/src/modules/auth/auth.service.ts` that creates admin user with password hashing and validation
- [X] T032 [P] [US2] Implement `updateCredentials()` method in auth service at `backend/src/modules/auth/auth.service.ts` that updates email/password for authenticated user
- [X] T033 [P] [US2] Implement `deleteUser()` method in auth service at `backend/src/modules/auth/auth.service.ts` that prevents self-deletion (throws 409)
- [X] T034 [US2] Add `register()` controller handler to `backend/src/modules/auth/auth.controller.ts` with verifyToken and verifyAdmin middleware, returns 201 with user data
- [X] T035 [US2] Add `updateCredentials()` controller handler to `backend/src/modules/auth/auth.controller.ts` with verifyToken middleware, returns 200 with updated user data
- [X] T036 [US2] Add `deleteUser()` controller handler to `backend/src/modules/auth/auth.controller.ts` with verifyToken and verifyAdmin middleware, returns 204
- [X] T037 [US2] Add POST /api/v1/auth/register route to `backend/src/modules/auth/auth.routes.ts` with verifyToken and verifyAdmin middleware
- [X] T038 [US2] Add PATCH /api/v1/auth/me route to `backend/src/modules/auth/auth.routes.ts` with verifyToken middleware
- [X] T039 [US2] Add DELETE /api/v1/auth/users/:userId route to `backend/src/modules/auth/auth.routes.ts` with verifyToken and verifyAdmin middleware
- [ ] T040 [US2] Test POST /api/v1/auth/register endpoint with valid admin token returns 201 with user data
- [ ] T041 [US2] Test POST /api/v1/auth/register endpoint with weak password returns 400 with validation error
- [ ] T042 [US2] Test POST /api/v1/auth/register endpoint with duplicate email returns 409 Conflict
- [ ] T043 [US2] Test PATCH /api/v1/auth/me endpoint with email update returns 200 with updated user data
- [ ] T044 [US2] Test PATCH /api/v1/auth/me endpoint with password update returns 200 with updated user data
- [ ] T045 [US2] Test PATCH /api/v1/auth/me endpoint with no fields returns 400 validation error
- [ ] T046 [US2] Test DELETE /api/v1/auth/users/:userId endpoint returns 204
- [ ] T047 [US2] Test DELETE /api/v1/auth/users/:userId endpoint attempting to delete own account returns 409 Conflict
- [ ] T048 [US2] Test all three new endpoints without authentication return 401 Unauthorized
- [ ] T049 [US2] Test register and delete endpoints without admin role return 403 Forbidden

### Admin User Management Collection

- [X] T050 [P] [US2] Create Admin User Management collection JSON at `backend/postman/admin-user-management.json` with v2.1.0 schema
- [X] T051 [P] [US2] Define environment variables in collection: baseUrl, accessToken, refreshToken, targetUserId with pre-populated example values
- [X] T052 [P] [US2] Create "Auth" folder in collection with POST Admin Login request
- [X] T053 [US2] Add test script to POST Admin Login request that captures `accessToken` and `refreshToken` into environment variables
- [X] T054 [P] [US2] Add example response to POST Admin Login showing accessToken, refreshToken, and user object
- [X] T055 [P] [US2] Add POST Token Refresh request to Auth folder with `{{refreshToken}}` in body
- [X] T056 [P] [US2] Add POST Logout request to Auth folder with `{{accessToken}}` in Authorization header
- [X] T057 [P] [US2] Create "User CRUD" folder in collection with POST Register Admin request
- [X] T058 [US2] Add test script to POST Register New Admin request that captures `data.id` into `targetUserId` variable
- [X] T059 [US2] Add password requirements description to POST Register New Admin request documenting complexity rules
- [X] T060 [P] [US2] Add PATCH Edit Credentials request to User CRUD folder with `{{accessToken}}` in Authorization header
- [X] T061 [P] [US2] Add DELETE Admin request to User CRUD folder with `{{targetUserId}}` path parameter
- [X] T062 [US2] Add comprehensive descriptions to all requests in collection explaining purpose, headers, body schema, and all response codes
- [X] T063 [US2] Add example responses to all requests in collection showing full API envelope structure
- [X] T064 [US2] Add comprehensive descriptions to all requests in collection explaining purpose, headers, body schema, and all response codes
- [X] T065 [US2] Validate collection JSON against Postman v2.1.0 schema

---

## Phase 5: Polish & Cross-Cutting Concerns

- [ ] T066 Update `backend/postman/seed-test-data.sql` with descriptive comments explaining the data structure and relationships
- [ ] T067 [P] Create Postman environment file at `backend/postman/wallpaper-studio.postman_environment.json` for easy environment sharing
- [ ] T068 [P] Add troubleshooting section to quickstart.md covering common issues (401, 403, 409 errors, invalid tokens)
- [ ] T069 [P] Add Newman CLI examples to quickstart.md for running collections via command line
- [ ] T070 Add README.md to `backend/postman/` directory explaining collection files and how to use them
- [ ] T071 [P] Verify all collection test scripts follow best practices (clear assertions, console logging for debugging)
- [ ] T072 [P] Verify all collection environment variables have realistic example values that match seed data
- [ ] T073 Verify both collections import without errors or warnings in Postman
- [ ] T074 Test all endpoint error cases documented in spec edge cases section
- [ ] T075 Run backend test suite to ensure new endpoints don't break existing functionality
- [ ] T076 Update `AGENTS.md` if any new technologies or patterns were introduced (none expected)

---

## Dependencies

```
Phase 1 (Setup) → Phase 2 (Foundational) → [Phase 3 (US1) || Phase 4 (US2)] → Phase 5 (Polish)
```

**Story Completion Order**:
1. **Phase 3** (US1 - Mobile App Collection) can be completed independently of Phase 4
2. **Phase 4** (US2 - Admin User Management) requires Phase 2 but is independent of Phase 3
3. **Phase 5** (Polish) requires both Phase 3 and Phase 4 to complete

**Note**: Phase 3 and Phase 4 can be executed in parallel by different developers if both have completed Phase 2.

---

## Parallel Execution Examples

### Phase 3 (US1) - Parallel Tasks
```bash
# Terminal 1
- T015: Create Apps folder
- T018: Create Categories folder
- T021: Create Images folder

# Terminal 2
- T014: Define environment variables
- T017: Add GET Single App
- T020: Add GET Category Detail
```

### Phase 4 (US2) - Backend Parallel Tasks
```bash
# Terminal 1 (Schemas)
- T028: Add RegisterAdminInput schema
- T029: Add UpdateCredentialsInput schema
- T030: Export types

# Terminal 2 (Service Methods)
- T031: Implement register()
- T032: Implement updateCredentials()
- T033: Implement deleteUser()
```

### Phase 4 (US2) - Collection Parallel Tasks
```bash
# Terminal 1 (Auth Folder)
- T050: Create collection structure
- T052: Create Auth folder
- T055: Add token refresh request

# Terminal 2 (User CRUD Folder)
- T057: Create User CRUD folder
- T060: Add edit credentials request
- T061: Add delete admin request
```

---

## Implementation Strategy

### MVP Scope (First Deliverable)

**Minimum Viable Product**: User Story 1 only (Mobile App Collection)

**Rationale**:
- US1 delivers immediate value to mobile app developers
- No backend code changes required
- Faster time-to-value (can complete in ~4-6 hours)
- Validates Postman collection approach before investing in backend changes

**MVP Tasks**: T001-T026

### Incremental Delivery

**Deliverable 1**: Mobile App Collection (US1) - Day 1
**Deliverable 2**: Backend Endpoints + Admin Collection (US2) - Day 2
**Deliverable 3**: Polish & Documentation - Day 3

### Risk Mitigation

1. **Backend Complexity Risk**: Implement backend endpoints first (T027-T049) before collection to ensure API is stable
2. **Schema Validation Risk**: Validate collections early (T025, T064) to catch structural issues
3. **Test Data Risk**: Test seed script early (T012) to ensure collection IDs match database

---

## Testing Strategy

**Unit Tests**: Not explicitly requested in spec, but recommended for backend endpoints
- Test password complexity validation
- Test service methods (register, update, delete) with edge cases
- Test controller error handling

**Integration Tests**:
- T040-T049: Manual testing of new endpoints
- T026, T065: Manual testing of collections in Postman
- T075: Run existing backend test suite

**Collection Validation**:
- T025, T064: Schema validation via Postman import
- T026, T065: End-to-end workflow testing

---

## Notes

- All tasks follow strict checklist format: `- [ ] [TaskID] [P?] [Story?] Description with file path`
- Tasks marked `[P]` are parallelizable (different files, no blocking dependencies)
- Tasks marked `[US1]` belong to User Story 1, `[US2]` to User Story 2
- Setup and Foundational phases have no story labels
- Polish phase has no story labels
- Total: 76 tasks across 5 phases
