# Tasks: App Premium Users

**Input**: Design documents from `/specs/018-app-premium-users/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md, quickstart.md

**Tests**: Not requested — no test tasks included.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

**Context for implementer**: These tasks are written for a cheaper LLM model. Each task includes exact file paths, code patterns to follow, and references to existing files to copy patterns from. Read the referenced files before implementing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Database & Schema)

**Purpose**: Create the AppUser database model and generate Prisma client

- [X] T001 Add `AppUserType` enum and `AppUser` model to `backend/prisma/schema.prisma`. Copy the exact Prisma schema from `specs/018-app-premium-users/data-model.md` (the "Prisma Schema Addition" section). Add `appUsers AppUser[]` relation field to the existing `App` model (after the `categories` field). The enum has two values: `GUEST` and `PREMIUM`. The model has fields: `id` (UUID PK), `appId` (UUID FK to App with onDelete Cascade), `name` (optional VARCHAR 100), `email` (optional VARCHAR 255), `deviceId` (required VARCHAR 255), `userType` (AppUserType default GUEST), `tokenHash` (optional unique VARCHAR 64), `createdAt`, `updatedAt`. Add composite unique on `[appId, deviceId]`. Map table to `"app_users"`.

- [X] T002 Run `cd backend && npx prisma migrate dev --name add_app_users` to create the migration. Then run `npx prisma generate` to regenerate the Prisma client. IMPORTANT: Stop the dev server first if running (Prisma generate fails with EPERM if the server holds the DLL).

---

## Phase 2: Foundational (Shared Infrastructure)

**Purpose**: Create Zod schemas, service layer, and token resolution middleware that all user stories depend on

**CRITICAL**: No user story work can begin until this phase is complete

- [ ] T003 Create Zod validation schemas in `backend/src/modules/app-users/app-users.schema.ts`. Follow the pattern from `backend/src/modules/apps/apps.schema.ts`. Define these schemas:
  - `CreateAppUserSchema`: object with `name` (string, 1-100 chars, required), `email` (string, email format, optional), `deviceId` (string, 1-255 chars, required), `userType` (enum `GUEST`|`PREMIUM`, optional, default `GUEST`)
  - `UpdateAppUserSchema`: object with `name` (string, 1-100 chars, optional), `email` (string, email format, optional), `userType` (enum `GUEST`|`PREMIUM`, optional)
  - `ListAppUsersQuerySchema`: object with `page` (coerce number, min 1, default 1), `limit` (coerce number, min 1, max 50, default 20), `search` (string, optional), `type` (enum `GUEST`|`PREMIUM`, optional)
  - `AppIdParamSchema`: object with `appId` (string, uuid)
  - `UserIdParamSchema`: object with `appId` (string, uuid), `userId` (string, uuid)
  - Export inferred types using `z.infer<typeof SchemaName>` for each schema

- [ ] T004 Create the app-users service in `backend/src/modules/app-users/app-users.service.ts`. Follow the pattern from `backend/src/modules/apps/apps.service.ts` (services call Prisma directly, no repository layer). Import `prisma` from `../../shared/config/prisma.js` and `AppError` from `../../shared/errors/AppError.js`. Implement these functions:
  - `listAppUsers(appId: string, query: { page, limit, search?, type? })`: Returns `{ users, pagination: { page, limit, total, totalPages } }`. Use Prisma `findMany` with `where: { appId }`, add `OR` clause for search (name/email contains, case-insensitive), add `userType` filter if type provided. Use `skip`/`take` for pagination. Count total with `count()`.
  - `getAppUser(appId: string, userId: string)`: Find by id AND appId. Throw `AppError.notFound('User not found')` if missing.
  - `createAppUser(appId: string, data: CreateAppUserInput)`: First verify app exists with `prisma.app.findUnique({ where: { id: appId } })`, throw `AppError.notFound('App not found')` if missing. Then `prisma.appUser.create(...)`. Catch `PrismaClientKnownRequestError` with code `P2002` and throw `AppError.conflict('Device ID already exists for this app')`.
  - `updateAppUser(appId: string, userId: string, data: UpdateAppUserInput)`: First verify user exists (call `getAppUser`). Then `prisma.appUser.update(...)`. Use conditional spread for optional fields: `...(data.name !== undefined ? { name: data.name } : {})`.
  - `deleteAppUser(appId: string, userId: string)`: Verify exists, then `prisma.appUser.delete(...)`.
  - `findByTokenHash(tokenHash: string)`: `prisma.appUser.findUnique({ where: { tokenHash } })`. Returns user or null (no error thrown).
  - `registerMobileUser(appId: string, deviceId: string, name?: string, email?: string)`: Import `crypto` from Node.js. First verify app exists. Then `prisma.appUser.upsert({ where: { appId_deviceId: { appId, deviceId } }, create: { appId, deviceId, name, email, userType: 'GUEST', tokenHash }, update: { tokenHash, ...(name ? { name } : {}), ...(email ? { email } : {}) } })`. Generate token with `crypto.randomBytes(32).toString('hex')`. Hash with `crypto.createHash('sha256').update(rawToken).digest('hex')`. Return `{ user, token: rawToken }`. The raw token is returned to client; only the hash is stored.

- [ ] T005 Create the `resolveUserToken` middleware in `backend/src/shared/middleware/resolveUserToken.ts`. This is a Fastify `onRequest` hook. Follow the pattern from existing middleware in `backend/src/shared/middleware/`. Import `crypto` from Node.js and `prisma` from the config. The hook reads the `x-user-token` header (lowercase — Fastify normalizes headers). If present: hash it with SHA-256 (`crypto.createHash('sha256').update(token).digest('hex')`), look up `prisma.appUser.findUnique({ where: { tokenHash: hash } })`. If found, set `request.appUser = user`. If not found or no header, set `request.appUser = null`. NEVER throw an error — always call `done()` or return (async hook). Also add Fastify type augmentation at the top of the file: `declare module 'fastify' { interface FastifyRequest { appUser: AppUserFromPrisma | null } }` where `AppUserFromPrisma` is the Prisma `AppUser` type imported from `@prisma/client`.

**Checkpoint**: Foundation ready — Prisma model, Zod schemas, service layer, and token middleware all in place.

---

## Phase 3: User Story 1 — Admin Creates a Premium User (Priority: P1) MVP

**Goal**: Admin can create a new user (guest or premium) for a specific app via the dashboard.

**Independent Test**: Create a user for an existing app via the API or dashboard, verify it's saved and returned.

### Implementation for User Story 1

- [ ] T006 [US1] Create the app-users controller in `backend/src/modules/app-users/app-users.controller.ts`. Follow the exact pattern from `backend/src/modules/apps/apps.controller.ts` — import schemas, parse with `.safeParse()`, return `{ success, data, message }` envelope. Implement `createAppUser` handler: parse `request.params` with `AppIdParamSchema`, parse `request.body` with `CreateAppUserSchema`. If validation fails, return 400 with `{ success: false, data: null, message: error.message }`. Call `appUsersService.createAppUser(appId, data)`. Return 201 with `{ success: true, data: user, message: 'User created successfully' }`.

- [ ] T007 [US1] Create the app-users routes in `backend/src/modules/app-users/app-users.routes.ts`. Follow the exact pattern from `backend/src/modules/apps/apps.routes.ts`. Import `verifyToken` from `../../shared/middleware/verifyToken.js` and `verifyAdmin` from `../../shared/middleware/verifyAdmin.js`. Export `async function appUsersRoutes(app: FastifyInstance)`. Register ONE route for now: `app.post('/:appId/users', { preHandler: [verifyToken, verifyAdmin] }, controller.createAppUser)`.

- [ ] T008 [US1] Register the app-users routes in `backend/src/server.ts`. Add import: `const { appUsersRoutes } = await import('./modules/app-users/app-users.routes.js')`. Add registration: `await app.register(appUsersRoutes, { prefix: '/api/v1/apps' })`. Place it near the existing `appsRoutes` registration. NOTE: The prefix is `/api/v1/apps` because the route file defines `/:appId/users` — this produces `/api/v1/apps/:appId/users`.

- [ ] T009 [US1] Create the frontend API client in `frontend/src/features/apps-management/api/appUsersApi.ts`. Follow the pattern from `frontend/src/features/apps-management/api/appsManagementApi.ts`. Import `api` from `../../../shared/lib/axios`. Define TypeScript interfaces:
  - `AppUser`: `{ id: string, name: string | null, email: string | null, deviceId: string, userType: 'GUEST' | 'PREMIUM', createdAt: string, updatedAt: string }`
  - `AppUserListResponse`: `{ users: AppUser[], pagination: { page: number, limit: number, total: number, totalPages: number } }`
  - `CreateAppUserInput`: `{ name: string, email?: string, deviceId: string, userType?: 'GUEST' | 'PREMIUM' }`
  - `UpdateAppUserInput`: `{ name?: string, email?: string, userType?: 'GUEST' | 'PREMIUM' }`
  Implement `createAppUser(appId: string, data: CreateAppUserInput)`: `api.post(`/apps/${appId}/users`, data)`, extract `.data.data` from response.

- [ ] T010 [US1] Create the `useCreateAppUser` hook in `frontend/src/features/apps-management/hooks/useCreateAppUser.ts`. Follow the mutation hook pattern from `frontend/src/features/apps-management/hooks/useCreateApp.ts`. Use `useMutation` from `@tanstack/react-query`. `mutationFn` calls `createAppUser(appId, data)`. On success, invalidate query key `['app-users', appId]`. Return the mutation.

- [ ] T011 [US1] Create `UserFormModal.tsx` in `frontend/src/features/apps-management/components/UserFormModal.tsx`. Follow the modal pattern from `frontend/src/features/apps-management/components/AppFormModal.tsx`. Use Shadcn Dialog, React Hook Form with Zod resolver. Fields: `name` (text input, required), `email` (email input, optional), `deviceId` (text input, required), `userType` (select dropdown: GUEST/PREMIUM, default GUEST). On submit, call `createAppUser` mutation (for create mode) or `updateAppUser` mutation (for edit mode — will be wired in US3). The modal accepts `user: AppUser | null` prop — null means create mode, non-null means edit mode. All labels via `useTranslation()` with i18n keys like `t('manage.users.name')`, `t('manage.users.email')`, `t('manage.users.deviceId')`, `t('manage.users.type')`.

- [ ] T012 [US1] Add i18n keys for app users to `frontend/src/shared/i18n/locales/en/common.json`. Add under `"manage"` → create a new `"users"` object with keys: `"title": "Users"`, `"addUser": "Add User"`, `"editUser": "Edit User"`, `"deleteUser": "Delete User"`, `"name": "Name"`, `"email": "Email"`, `"deviceId": "Device ID"`, `"type": "Type"`, `"guest": "Guest"`, `"premium": "Premium"`, `"searchPlaceholder": "Search by name or email..."`, `"noUsers": "No users found"`, `"confirmDelete": "Are you sure you want to delete this user?"`, `"userCount": "{{count}} users"`, `"created": "Created"`, `"allTypes": "All Types"`.

- [ ] T013 [P] [US1] Add Arabic i18n keys for app users to `frontend/src/shared/i18n/locales/ar/common.json`. Add under `"manage"` → create a new `"users"` object with matching keys in Arabic: `"title": "المستخدمون"`, `"addUser": "إضافة مستخدم"`, `"editUser": "تعديل مستخدم"`, `"deleteUser": "حذف مستخدم"`, `"name": "الاسم"`, `"email": "البريد الإلكتروني"`, `"deviceId": "معرف الجهاز"`, `"type": "النوع"`, `"guest": "ضيف"`, `"premium": "مميز"`, `"searchPlaceholder": "البحث بالاسم أو البريد الإلكتروني..."`, `"noUsers": "لا يوجد مستخدمون"`, `"confirmDelete": "هل أنت متأكد أنك تريد حذف هذا المستخدم؟"`, `"userCount": "{{count}} مستخدمين"`, `"created": "تاريخ الإنشاء"`, `"allTypes": "جميع الأنواع"`.

**Checkpoint**: Admin can create users via API. Frontend form modal is ready. i18n keys in place.

---

## Phase 4: User Story 2 — Admin Views and Searches App Users (Priority: P1)

**Goal**: Admin can see a paginated list of users for an app with search and type filter.

**Independent Test**: View users list for an app, search by name, filter by PREMIUM type.

### Implementation for User Story 2

- [ ] T014 [US2] Add `listAppUsers` and `getAppUser` handlers to `backend/src/modules/app-users/app-users.controller.ts`. `listAppUsers`: parse `request.params` with `AppIdParamSchema`, parse `request.query` with `ListAppUsersQuerySchema`. Call `appUsersService.listAppUsers(appId, query)`. Return 200 with data. `getAppUser`: parse params with `UserIdParamSchema`, call `appUsersService.getAppUser(appId, userId)`, return 200.

- [ ] T015 [US2] Add list and get routes to `backend/src/modules/app-users/app-users.routes.ts`. Add: `app.get('/:appId/users', { preHandler: [verifyToken, verifyAdmin] }, controller.listAppUsers)` and `app.get('/:appId/users/:userId', { preHandler: [verifyToken, verifyAdmin] }, controller.getAppUser)`.

- [ ] T016 [US2] Add `listAppUsers` function to `frontend/src/features/apps-management/api/appUsersApi.ts`. Implement: `export async function listAppUsers(appId: string, params?: { page?: number, limit?: number, search?: string, type?: string }): Promise<AppUserListResponse>`. Call `api.get(`/apps/${appId}/users`, { params })`, extract `.data.data`.

- [ ] T017 [US2] Create the `useAppUsers` query hook in `frontend/src/features/apps-management/hooks/useAppUsers.ts`. Follow the pattern from `frontend/src/features/apps-management/hooks/useCategories.ts`. Use `useQuery` with `queryKey: ['app-users', appId, { page, search, type }]`. `queryFn` calls `listAppUsers(appId, { page, limit: 20, search, type })`. Set `enabled: !!appId`. Set `staleTime: 30_000`.

- [ ] T018 [US2] Create `UserCard.tsx` in `frontend/src/features/apps-management/components/UserCard.tsx`. This is a table row or card component showing a single user. Display: name (or "—" if null), email (or "—"), deviceId, userType badge (use Shadcn Badge — green for PREMIUM, gray for GUEST), createdAt (formatted with `Intl.DateTimeFormat`). Include edit button (pencil icon) and delete button (trash icon) — these call `onEdit(user)` and `onDelete(user)` callbacks passed as props. Use `lucide-react` icons: `Pencil`, `Trash2`, `Crown` (for premium badge), `User` (for guest badge). All text via i18n keys.

- [ ] T019 [US2] Create `UserList.tsx` in `frontend/src/features/apps-management/components/UserList.tsx`. This is the main component for the Users tab. Props: `appId: string`. Use `useAppUsers` hook. Render: search input (debounced, 300ms), type filter dropdown (All/Guest/Premium), "Add User" button that opens `UserFormModal`. Below: list of `UserCard` components mapped from `users` array. Below cards: pagination controls (Previous/Next buttons, page X of Y). If no users, show empty state with `t('manage.users.noUsers')`. Include `UserFormModal` and `UserDeleteDialog` in the component tree, controlled by state (`editingUser`, `deletingUser`).

- [ ] T020 [US2] Add a tab switcher to the right panel of `frontend/src/pages/AppsManagementPage.tsx`. Read the file first to understand current structure. Add state: `const [activeTab, setActiveTab] = useState<'categories' | 'users'>('categories')`. When an app is selected, show two tab buttons above the detail area: "Categories" and "Users" (using i18n keys `t('manage.categories.title')` and `t('manage.users.title')`). When `activeTab === 'categories'`, render existing `CategoryList`. When `activeTab === 'users'`, render `UserList` component with the selected `appId`. Style tabs with Tailwind — active tab gets `border-b-2 border-brand-cyan text-brand-cyan`, inactive gets `text-brand-muted`. Reset `activeTab` to `'categories'` when `selectedAppId` changes.

**Checkpoint**: Admin can view, search, and filter users in the dashboard. Full list with pagination works.

---

## Phase 5: User Story 3 — Admin Edits and Deletes App Users (Priority: P2)

**Goal**: Admin can edit user details (name, email, type) and delete users.

**Independent Test**: Edit a user's type from GUEST to PREMIUM, delete another user.

### Implementation for User Story 3

- [ ] T021 [US3] Add `updateAppUser` and `deleteAppUser` handlers to `backend/src/modules/app-users/app-users.controller.ts`. `updateAppUser`: parse params with `UserIdParamSchema`, parse body with `UpdateAppUserSchema`, call service, return 200. `deleteAppUser`: parse params, call service, return 200 with `data: null`.

- [ ] T022 [US3] Add update and delete routes to `backend/src/modules/app-users/app-users.routes.ts`. Add: `app.patch('/:appId/users/:userId', { preHandler: [verifyToken, verifyAdmin] }, controller.updateAppUser)` and `app.delete('/:appId/users/:userId', { preHandler: [verifyToken, verifyAdmin] }, controller.deleteAppUser)`.

- [ ] T023 [US3] Add `updateAppUser` and `deleteAppUser` functions to `frontend/src/features/apps-management/api/appUsersApi.ts`. `updateAppUser(appId, userId, data)`: PATCH request. `deleteAppUser(appId, userId)`: DELETE request.

- [ ] T024 [P] [US3] Create `useUpdateAppUser` hook in `frontend/src/features/apps-management/hooks/useUpdateAppUser.ts`. Follow mutation pattern. On success, invalidate `['app-users', appId]`.

- [ ] T025 [P] [US3] Create `useDeleteAppUser` hook in `frontend/src/features/apps-management/hooks/useDeleteAppUser.ts`. Follow mutation pattern. On success, invalidate `['app-users', appId]`.

- [ ] T026 [US3] Create `UserDeleteDialog.tsx` in `frontend/src/features/apps-management/components/UserDeleteDialog.tsx`. Follow the pattern from `frontend/src/features/apps-management/components/DeleteConfirmDialog.tsx`. Use Shadcn AlertDialog. Show user name and `t('manage.users.confirmDelete')`. On confirm, call `deleteAppUser` mutation. Close dialog on success or cancel.

- [ ] T027 [US3] Wire edit and delete into `UserList.tsx` and `UserFormModal.tsx`. In `UserList`: when `UserCard` calls `onEdit(user)`, set `editingUser` state and open `UserFormModal` in edit mode. When `onDelete(user)`, set `deletingUser` state and open `UserDeleteDialog`. In `UserFormModal`: when `user` prop is non-null (edit mode), pre-fill form fields. On submit, call `updateAppUser` mutation instead of `createAppUser`. Hide `deviceId` field in edit mode (device ID is not editable).

**Checkpoint**: Full admin CRUD is working — create, read, update, delete users in the dashboard.

---

## Phase 6: User Story 4 — Mobile Check Premium Status via Token (Priority: P1)

**Goal**: Mobile app can check if user is premium by sending token to `/mobile/users/me`.

**Independent Test**: Register a user via mobile, get token, call `/mobile/users/me` with token, verify profile returned.

**Depends on**: Phase 7 (US6 — registration) provides the token. However, the endpoint itself can be built and tested independently if you create a user with a token hash directly in the DB.

### Implementation for User Story 4

- [ ] T028 [US4] Add mobile user schemas to `backend/src/modules/mobile/mobile.schema.ts`. Add: `RegisterUserSchema` — object with `deviceId` (string, 1-255 chars, required), `name` (string, 1-100 chars, optional), `email` (string, email format, optional). Add `AppIdForRegisterSchema` — object with `appId` (string, uuid).

- [ ] T029 [US4] Add `checkUserStatus` handler to `backend/src/modules/mobile/mobile.controller.ts`. Read the `x-user-token` header from `request.headers`. If missing, return 401 `{ success: false, data: null, message: 'Token is required' }`. Hash the token with SHA-256. Call `appUsersService.findByTokenHash(hash)` (import from `../app-users/app-users.service.js`). If no user found, return 401 `{ success: false, data: null, message: 'Invalid or expired token' }`. If found, return 200 with `{ success: true, data: { id, name, email, deviceId, userType, appId, createdAt }, message: 'User status retrieved' }`.

- [ ] T030 [US4] Add the status check route to `backend/src/modules/mobile/mobile.routes.ts`. Add: `app.get('/users/me', mobileController.checkUserStatus)`. No auth middleware — but the handler itself validates the token. Place this route BEFORE any `/:appId` routes to avoid path conflicts.

**Checkpoint**: `/mobile/users/me` endpoint works — returns user profile with `userType` when valid token provided, 401 otherwise.

---

## Phase 7: User Story 6 — Mobile Registration (Priority: P2)

**Goal**: Mobile app registers with device ID, receives a token.

**Independent Test**: POST to register endpoint with device ID, receive token. Re-register with same device ID, receive new token (old one invalidated).

**NOTE**: Implementing US6 before US5 because US5 (token on all endpoints) depends on having a way to get a token first.

### Implementation for User Story 6

- [ ] T031 [US6] Add `registerUser` handler to `backend/src/modules/mobile/mobile.controller.ts`. Parse `request.params` with `AppIdForRegisterSchema`. Parse `request.body` with `RegisterUserSchema`. Call `appUsersService.registerMobileUser(appId, deviceId, name, email)`. The service returns `{ user, token }`. Determine status code: if user was just created (check `user.createdAt` is within last 5 seconds or compare before/after), use 201; otherwise 200. Return `{ success: true, data: { user: { id, name, email, deviceId, userType, createdAt }, token }, message: 'User registered successfully' }`.

- [ ] T032 [US6] Add the registration route to `backend/src/modules/mobile/mobile.routes.ts`. Add: `app.post('/apps/:appId/users/register', mobileController.registerUser)`. No auth middleware — this is a public endpoint.

**Checkpoint**: Mobile registration works. Token is returned. Re-registration invalidates old token and returns new one.

---

## Phase 8: User Story 5 — All Mobile Endpoints Accept Token (Priority: P2)

**Goal**: All existing mobile endpoints read optional `X-User-Token` and include `user` object in response when valid.

**Independent Test**: Call `GET /mobile/apps/:appId` with and without token — with token, response has `user` field; without, it doesn't.

**Depends on**: US4 (token middleware) and US6 (registration to get a token)

### Implementation for User Story 5

- [ ] T033 [US5] Register the `resolveUserToken` middleware on all mobile routes in `backend/src/modules/mobile/mobile.routes.ts`. Import `resolveUserToken` from `../../shared/middleware/resolveUserToken.js`. Add it as an `onRequest` hook for the entire mobile plugin: `app.addHook('onRequest', resolveUserToken)` at the top of the `mobileRoutes` function. This means every mobile route will have `request.appUser` populated (or null).

- [ ] T034 [US5] Update all existing mobile controller handlers in `backend/src/modules/mobile/mobile.controller.ts` to include user info in responses. For each handler (`getApp`, `getCategoryContent`, `getClassifications`, and the new `listApps` if it exists): after building the response data object, check `if (request.appUser)` and add `user: { id: request.appUser.id, name: request.appUser.name, userType: request.appUser.userType }` to the data object. If `request.appUser` is null, do not add the `user` field. This is backward-compatible — existing clients see no change.

- [ ] T035 [US5] Verify TypeScript compiles cleanly. Run `cd backend && npx tsc --noEmit`. Fix any type errors. Common issues: (1) `request.appUser` may not be recognized — ensure the type augmentation in `resolveUserToken.ts` is correct and the file is included in tsconfig. (2) Prisma `AppUser` type import — use `import type { AppUser } from '@prisma/client'`.

**Checkpoint**: All mobile endpoints include `user` field when token is provided. No errors when token is missing.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Postman collection, TypeScript check, final validation

- [ ] T036 Run `cd backend && npx tsc --noEmit` to verify entire backend compiles with zero errors. Fix any issues found.

- [ ] T037 Add App Users (Admin) folder to `backend/postman/wallpaper-studio.json`. Read the existing file first. Add a new folder named "App Users (Admin)" with 5 requests matching the API contracts in `specs/018-app-premium-users/contracts/api.md`: List App Users (GET), Get App User (GET), Create App User (POST with JSON body), Update App User (PATCH with JSON body), Delete App User (DELETE). Each request should have: URL with `{{baseUrl}}` variable, auth header `Bearer {{accessToken}}`, example request body where applicable, description.

- [ ] T038 Add mobile user endpoints to the "Mobile (Public)" folder in `backend/postman/wallpaper-studio.json`. Add 2 requests: Register User (POST `/mobile/apps/{{appId}}/users/register` with JSON body `{"deviceId": "test-device"}`) and Check User Status (GET `/mobile/users/me` with `X-User-Token: {{userToken}}` header). Add collection variables `userToken` and `appId` if not already present.

- [ ] T039 Run quickstart.md validation — follow the steps in `specs/018-app-premium-users/quickstart.md` to manually test: (1) register a user via mobile API, (2) check status with token, (3) create a user via admin API, (4) view users list in dashboard, (5) edit user type, (6) verify token still reflects updated type, (7) re-register and verify old token invalidated.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 (Prisma model must exist)
- **US1 (Phase 3)**: Depends on Phase 2 (schemas, service)
- **US2 (Phase 4)**: Depends on Phase 2 (schemas, service) — can run in parallel with US1
- **US3 (Phase 5)**: Depends on US1 + US2 (needs form modal and list)
- **US4 (Phase 6)**: Depends on Phase 2 (service layer)
- **US6 (Phase 7)**: Depends on Phase 2 (service layer) — can run in parallel with US4
- **US5 (Phase 8)**: Depends on US4 + US6 (needs token middleware and registration)
- **Polish (Phase 9)**: Depends on all user stories complete

### User Story Dependencies

```
Phase 1 (Setup)
    └── Phase 2 (Foundation)
            ├── US1 (Phase 3) ──┐
            ├── US2 (Phase 4) ──┤── US3 (Phase 5)
            ├── US4 (Phase 6) ──┤
            └── US6 (Phase 7) ──┘── US5 (Phase 8)
                                        └── Phase 9 (Polish)
```

### Within Each User Story

- Backend before frontend
- Schemas before controllers
- Controllers before routes
- Routes registered in server.ts before frontend API calls
- API client before hooks
- Hooks before components

### Parallel Opportunities

- T012 and T013 (EN/AR i18n) can run in parallel
- T024 and T025 (update/delete hooks) can run in parallel
- US1 and US2 can run in parallel after Phase 2
- US4 and US6 can run in parallel after Phase 2

---

## Implementation Strategy

### MVP First (US1 + US2 Only)

1. Complete Phase 1: Setup (T001–T002)
2. Complete Phase 2: Foundation (T003–T005)
3. Complete Phase 3: US1 — Create users (T006–T013)
4. Complete Phase 4: US2 — List/search users (T014–T020)
5. **STOP and VALIDATE**: Admin can create and view users in dashboard

### Incremental Delivery

1. Setup + Foundation → DB and service ready
2. US1 + US2 → Admin CRUD (create + list) working → MVP!
3. US3 → Admin edit + delete working
4. US4 + US6 → Mobile registration + status check
5. US5 → Token propagation to all mobile endpoints
6. Polish → Postman collection + final validation

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- IMPORTANT: Always read referenced existing files before implementing to match patterns exactly
- The `app-users` backend module follows the EXACT same patterns as `apps` module
- Frontend components follow the EXACT same patterns as existing `apps-management` components
- All Prisma field names use camelCase in code, snake_case in DB (via `@map`)
- Token is 64-char hex string (32 random bytes). Hash is 64-char hex (SHA-256)
