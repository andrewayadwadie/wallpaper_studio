# Tasks: Vercel Deployment for Monorepo

**Input**: Design documents from `/specs/011-vercel-monorepo-deploy/`
**Prerequisites**: plan.md ✅ spec.md ✅ research.md ✅ data-model.md ✅ contracts/deployment.md ✅ quickstart.md ✅

**Tests**: No test tasks requested.

**Organization**: Tasks grouped by phase and user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story?] Description`
- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4, US5)
- Exact file paths in all descriptions

---

## Phase 1: Setup (Blocking — Configuration Foundation)

**Purpose**: Initialize project structure and create core configuration files for Vercel deployment. This is the single highest-leverage change — once done, enables automatic deployment on git push.

**⚠️ CRITICAL**: Run before any other task — these files block all subsequent work.

- [ ] T001 Create `vercel.json` at repository root with rewrite rules: `/api/*` → `/api/index.ts` and `/(.*)` → `/index.html`, configure output directory as `frontend/dist`, and set framework preset to None
- [ ] T002 Create `backend/api/index.ts` serverless entry point that imports Fastify app from `backend/src/app.ts`, exports default handler accepting Vercel request/response, and preserves all middleware (Helmet, rate limiting, CORS)
- [ ] T003 Update `backend/package.json` to add `postinstall` script: `"postinstall": "prisma generate"` for automatic Prisma client generation during Vercel builds
- [ ] T004 Create `vercel.ignore` at repository root to exclude unnecessary files from deployment: `.git/`, `node_modules/`, `.env*`, `*.log`, `coverage/`, `.vscode/`, `.DS_Store`

**Checkpoint**: `vercel.json`, `backend/api/index.ts`, and `backend/package.json` exist with correct configuration; `vercel.ignore` excludes build artifacts.

---

## Phase 2: User Story 1 — Vercel Project Configuration (Priority: P1) 🎯 MVP

**US1 Goal**: DevOps engineer creates Vercel configuration file that routes API requests to Fastify backend and serves React frontend for all other requests.

**Independent Test**: Create `vercel.json`, commit to GitHub, and Vercel correctly routes `/api/*` to backend while serving frontend for all other paths.

- [ ] T005 [P] [US1] Add rewrite rule for `/api/*` pattern pointing to `/api/index.ts` in `vercel.json`
- [ ] T006 [P] [US1] Add catch-all rewrite rule for `/(.*)` pattern pointing to `/index.html` in `vercel.json`
- [ ] T007 [P] [US1] Set `outputDirectory` to `frontend/dist` in `vercel.json`
- [ ] T008 [P] [US1] Set `buildCommand` to `cd frontend && npm run build` in `vercel.json`
- [ ] T009 [P] [US1] Set `framework` preset to `None` in `vercel.json` for auto-detection
- [ ] T010 [P] [US1] Verify `vercel.json` JSON syntax is valid using `cat vercel.json | jq .`
- [ ] T011 [US1] Test Vercel rewrite rules locally using `vercel dev` command and confirm API requests route to backend correctly
- [ ] T012 [US1] Document Vercel configuration in quickstart guide with exact build command and output directory settings for Dashboard

**Checkpoint**: Vercel configuration file is complete and correctly routes `/api/*` requests to backend, serves React frontend for all other paths, and quickstart guide provides exact Dashboard settings.

---

## Phase 3: User Story 2 — Serverless Backend Entry Point (Priority: P1) 🎯 MVP

**US2 Goal**: Create serverless entry point that allows Vercel's Node.js runtime to execute Fastify application without modifying core backend logic.

**Independent Test**: Create `backend/api/index.ts`, commit to GitHub, and Vercel successfully invokes backend API endpoints.

- [ ] T013 [P] [US2] Create directory `backend/api/` if it does not exist
- [ ] T014 [P] [US2] Create file `backend/api/index.ts` with TypeScript module type
- [ ] T015 [P] [US2] Import Fastify app instance from `backend/src/app.ts` in `backend/api/index.ts`
- [ ] T016 [P] [US2] Export default function handler that accepts Vercel request and response objects in `backend/api/index.ts`
- [ ] T017 [P] [US2] Implement request forwarding logic in serverless handler: read request body, pass to Fastify, capture response, return to Vercel with proper headers
- [ ] T018 [P] [US2] Verify TypeScript compilation of `backend/api/index.ts` using `cd backend && npx tsc --noEmit api/index.ts` to ensure zero errors
- [ ] T019 [US2] Test serverless entry point locally using `node backend/api/index.js` (after build) and verify it exports Fastify app correctly
- [ ] T020 [US2] Verify that all Fastify middleware (Helmet, rate limiting, CORS) is preserved when importing through serverless entry point
- [ ] T021 [US2] Update contracts/deployment.md with actual implementation details for serverless entry point interface

**Checkpoint**: Serverless entry point successfully imports Fastify app without modification, exports Vercel-compatible handler, preserves all middleware, and TypeScript compiles without errors.

---

## Phase 4: User Story 3 — Prisma Client Generation (Priority: P1) 🎯 MVP

**US3 Goal**: Ensure Prisma generates client automatically during Vercel build process to prevent runtime errors from missing Prisma client files.

**Independent Test**: Update `backend/package.json` with postinstall script, push to GitHub, and Vercel build completes successfully with Prisma client generated.

- [ ] T022 [P] [US3] Open `backend/package.json` file
- [ ] T023 [P] [US3] Add `"postinstall": "prisma generate"` script to `scripts` section in `backend/package.json`
- [ ] T024 [P] [US3] Verify that Prisma schema file exists at `backend/prisma/schema.prisma`
- [ ] T025 [P] [US3] Test postinstall script locally by running `npm run postinstall` in `backend/` directory and confirming Prisma client generates successfully
- [ ] T026 [P] [US3] Verify that Prisma client path resolution works correctly from `backend/api/index.ts` using relative path to schema
- [ ] T027 [US3] Document Prisma generation strategy in quickstart guide under troubleshooting section

**Checkpoint**: Prisma client generates automatically on every `npm install` via postinstall script, resolving schema path correctly from serverless entry point.

---

## Phase 5: User Story 4 — Environment Variable Configuration (Priority: P1) 🎯 MVP

**US4 Goal**: Configure all required environment variables in Vercel Dashboard (DATABASE_URL, REDIS_URL, JWT_SECRET, CORS_ORIGIN) for database connection, authentication, and CORS configuration.

**Independent Test**: Add environment variables to Vercel Dashboard, trigger deployment, and application connects to database and authenticates successfully.

- [ ] T028 [P] [US4] Document required environment variables in quickstart guide with exact names, descriptions, and validation rules
- [ ] T029 [P] [US4] Add section to quickstart.md explaining how to generate secure JWT_SECRET using `openssl rand -base64 32`
- [ ] T030 [P] [US4] Update quickstart.md with Vercel Dashboard navigation path: Settings → Environment Variables
- [ ] T031 [P] [US4] Document environment-specific settings in quickstart: Production, Preview, Development
- [ ] T032 [P] [US4] Add troubleshooting section to quickstart.md for missing or invalid environment variables
- [ ] T033 [US4] Create environment variable reference table in quickstart.md showing all 4 required variables with types, descriptions, and example values

**Checkpoint**: All 4 required environment variables (DATABASE_URL, REDIS_URL, JWT_SECRET, CORS_ORIGIN) are documented with exact configuration steps for Vercel Dashboard.

---

## Phase 6: User Story 5 — Monorepo Build Configuration (Priority: P2)

**US5 Goal**: Configure Vercel Dashboard settings to correctly build both frontend and backend from monorepo structure with proper root directory, build commands, and output directories.

**Independent Test**: Configure Vercel Dashboard with root directory settings and build commands, trigger deployment, and both frontend and backend build successfully.

- [ ] T034 [P] [US5] Update quickstart.md with Vercel Dashboard navigation for connecting GitHub repository
- [ ] T035 [P] [US5] Document exact Vercel Dashboard settings: Root Directory: `/`, Framework Preset: None, Build Command: empty (auto-detect)
- [ ] T036 [P] [US5] Add section to quickstart.md explaining how to configure frontend build settings in Vercel: Root Directory: `/`, Build Command: `cd frontend && npm run build`, Output Directory: `frontend/dist`
- [ ] T037 [P] [US5] Document backend build settings for Vercel: Root Directory: `/`, Build Command: empty (serverless functions auto-built), Output Directory: handled automatically
- [ ] T038 [P] [US5] Update quickstart.md with step-by-step instructions for saving build settings in Vercel Dashboard
- [ ] T039 [P] [US5] Add troubleshooting section to quickstart.md for Vercel build failures
- [ ] T040 [P] [US5] Document Vercel CLI alternative for project initialization if Dashboard is not preferred

**Checkpoint**: Vercel Dashboard build settings documented with exact commands and output directories for both frontend and backend in monorepo structure.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Validate all configurations work together, ensure local development is not broken, and complete deployment documentation.

- [ ] T041 [P] Verify that `npm run dev` still works in `backend/` directory without any configuration changes
- [ ] T042 [P] Verify that `npm run dev` still works in `frontend/` directory without any configuration changes
- [ ] T043 [P] Run TypeScript check `cd backend && npx tsc --noEmit` to confirm zero TypeScript errors in entire project
- [ ] T044 [P] Run ESLint check `cd backend && npm run lint` to confirm zero linting errors
- [ ] T045 [P] Verify all modified files follow TypeScript strict mode (no `any` types used)
- [ ] T046 [P] Review security configurations: Helmet headers, rate limiting, CORS middleware preserved in serverless deployment
- [ ] T047 [P] Finalize quickstart.md with complete troubleshooting guide and support resources links
- [ ] T048 [P] Verify that `vercel.json` follows Vercel configuration schema and best practices
- [ ] T049 [P] Create summary section in quickstart.md with next steps after deployment is complete

**Checkpoint**: Local development works unchanged, TypeScript and ESLint pass, security configurations preserved, and quickstart guide is complete.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 2 (US1)**: Depends on Phase 1 completion — vercel.json must exist before configuring rewrite rules
- **Phase 3 (US2)**: Depends on Phase 1 completion — backend/api directory must exist and `backend/src/app.ts` must be unchanged
- **Phase 4 (US3)**: Depends on Phase 1 completion — backend/package.json must exist before adding postinstall script
- **Phase 5 (US4)**: Independent — only documentation tasks, no blocking dependencies
- **Phase 6 (US5)**: Depends on Phase 1 completion — vercel.json must exist before documenting build settings
- **Phase 7 (Polish)**: Depends on all previous phases — all configurations must be in place

### Within Phase 2 (US1)
T005 → T006 → T007 → T008 → T009 → T010 → T011 → T012
(sequential order required — rewrite rules must be correct before testing)

### Within Phase 3 (US2)
T013 → T014 → T015 → T016 → T017 → T018 → T019 → T020 → T021
(sequential order required — import, export, and handler must be in place before testing)

### Within Phase 4 (US3)
T022 → T023 → T024 → T025 → T026 → T027
(sequential order required — package.json must be updated before testing)

### Within Phase 5 (US4)
T028 → T029 → T030 → T031 → T032 → T033
(all documentation tasks, can run in parallel if needed)

### Within Phase 6 (US5)
T034 → T035 → T036 → T037 → T038 → T039 → T040
(all documentation tasks, can run in parallel if needed)

### Parallel Opportunities

**Phase 2 (US1)**:
- T010 and T011 can run in parallel (different files)
- T012 is independent (documentation only)

**Phase 7 (Polish)**:
- T041, T042, T043, T044 can run in parallel
- T045, T046, T047, T048, T049 can run in parallel

---

## Implementation Strategy

### MVP First (User Stories 1, 2, 3, 4 — Core Deployment)

1. **Phase 1 (Setup)**: Create vercel.json, backend/api/index.ts, update backend/package.json — foundational files
2. **Phase 2 (US1)**: Configure Vercel rewrites and build settings — routes API to backend
3. **Phase 3 (US2)**: Serverless entry point — adapts Fastify for Vercel runtime
4. **Phase 4 (US3)**: Prisma generation automation — prevents runtime errors
5. **Phase 5 (US4)**: Environment variable documentation — guides configuration
6. **STOP and VALIDATE**: Local development works, TypeScript passes, all middleware preserved

### Incremental Delivery

1. **Phase 1 + 2** → Vercel configuration complete + routing configured
2. **+ Phase 3** → Backend serverless ready
3. **+ Phase 4** → Prisma generates automatically
4. **+ Phase 5** → Documentation guides Vercel Dashboard configuration
5. **+ Phase 7** → Full deployment ready with validation

### Task Count Summary

| Phase | Tasks | Parallelizable |
|--------|--------|-----------------|
| Phase 1: Setup | 4 | 0 |
| Phase 2: US1 Vercel Config | 8 | 2 |
| Phase 3: US2 Serverless Entry | 9 | 0 |
| Phase 4: US3 Prisma Gen | 6 | 0 |
| Phase 5: US4 Env Vars | 6 | 3 |
| Phase 6: US5 Build Settings | 7 | 4 |
| Phase 7: Polish | 9 | 9 |
| **Total** | **49** | **18** |

---

## Notes

- T001 (vercel.json) is the highest-leverage single task for Vercel deployment — all routing and build configuration in one file
- T002 (backend/api/index.ts) must NOT modify `backend/src/app.ts` — only import and export the app instance
- T003 (backend/package.json postinstall script) ensures Prisma client is generated automatically on every Vercel build
- Vercel auto-detects monorepo structure when `framework` preset is None and `rootDirectory` is `/`
- All tasks follow strict TypeScript typing with zero `any` types
- Security configurations (Helmet, rate limiting, CORS) are preserved by importing Fastify app without modification
- vercel.json rewrites use regex patterns that must match `/api/*` exactly for backend routing
