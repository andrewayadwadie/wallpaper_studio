# Tasks: Docker Containerization for Bunny Magic Containers

**Input**: Design documents from `/specs/019-docker-containerization/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Not requested in the spec — no TDD tasks. Each story ends with smoke-verification tasks that exercise its acceptance scenarios instead.

**Organization**: Tasks grouped by user story. US1 = buildable/runnable image (MVP). US2 = Bunny deployment. US3 = one-command local stack.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 / US2 / US3

## Path Conventions

Monorepo: `backend/`, `frontend/`, container artifacts at repository root. All paths relative to `C:\Users\Dell\Documents\claude\wallpaper_studio\`.

---

## Phase 1: Setup

**Purpose**: Build-context hygiene needed by every later phase.

- [X] T001 Create root `.dockerignore` excluding `node_modules`, `**/node_modules`, `**/dist`, `.env*`, `**/.env*`, `.git`, `.vercel`, `.specify`, `.claude`, `.opencode`, `specs/`, `e2e/`, `test-results/`, `backend/uploads/`, `*.md` docs not needed at build (keep `package*.json`, sources, `backend/prisma/`) — per research.md R2 and FR-002/FR-006

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Package/env changes every story's build depends on. MUST complete before any user story.

- [X] T002 In `backend/package.json`: fix `start` script to `node dist/src/server.js` (tsc emits `dist/src/`, current path is broken — research.md R14) and move `prisma` from `devDependencies` to `dependencies` (entrypoint needs the CLI at runtime — R4); run `npm install` in `backend/` to refresh `package-lock.json`
- [X] T003 In `backend/src/shared/config/env.ts`: add `SERVE_FRONTEND` and `TRUST_PROXY` (string-to-boolean coercion, default `false`); add `UNSPLASH_ACCESS_KEY` note is already present; add Zod refinements — (a) `NODE_ENV=production` + `STORAGE_PROVIDER=local` ⇒ validation error naming `STORAGE_PROVIDER` (FR-018), (b) when `STORAGE_PROVIDER=r2`, all five `R2_*` variables must be non-empty, error naming the missing one (FR-010). Keep every error message naming the exact variable
- [X] T004 [P] Update `backend/.env.example`: add `SERVE_FRONTEND=false`, `TRUST_PROXY=false`, and missing `UNSPLASH_ACCESS_KEY=""` with comments matching contracts/environment-variables.md

**Checkpoint**: `cd backend && npx tsc --noEmit` passes; dev server still boots with existing `.env`.

---

## Phase 3: User Story 1 — Build one deployable image of the whole product (P1) 🎯 MVP

**Goal**: One `docker build` at repo root produces a self-contained `linux/amd64` image serving SPA at `/` and API at `/api/v1` on one port; runs against external Postgres/Redis/R2 supplied via env.

**Independent Test**: On a machine with only Docker, `docker build` then `docker run` with env vars pointing at the existing local Docker Postgres (port 5434) and Redis (6379); dashboard loads at `http://localhost:3001`, admin login works, wallpaper list renders.

- [X] T005 [P] [US1] In `frontend/src/shared/lib/axios.ts`: change `BASE_URL` to `(import.meta.env['VITE_API_URL'] as string | undefined) ?? ''` so unset var ⇒ same-origin relative requests (FR-011, R5); update `frontend/src/vite-env.d.ts` to mark `VITE_API_URL` optional (`readonly VITE_API_URL?: string`)
- [X] T006 [P] [US1] In `backend/src/app.ts`: pass `trustProxy: env.TRUST_PROXY` to the `Fastify()` options (R6); when `env.SERVE_FRONTEND` is true, register `@fastify/static` with `root: path.resolve('public')`, `prefix: '/'`, `wildcard: false`, and add `app.setNotFoundHandler` that serves `public/index.html` for GET/HEAD requests whose `url` does not start with `/api/` or `/uploads/` (SPA history fallback, R3) while non-matching requests keep the JSON 404 envelope; guard so the existing local-uploads static registration still works alongside
- [X] T007 [P] [US1] In `backend/src/modules/health/`: add `GET /health/live` route returning static 200 `{ success: true, data: { status: 'alive' }, message: 'Alive' }` (liveness, R8); set `config: { rateLimit: false }` on BOTH `/health` and `/health/live` routes so platform probes never consume the IP budget (FR-012)
- [X] T008 [P] [US1] In `backend/src/server.ts`: implement graceful shutdown (FR-014, R7) — shared `shutdown(signal)` handler for SIGTERM/SIGINT that calls `await app.close()`, then `prisma.$disconnect()` and `redis.quit()`, exits 0; `setTimeout` 10 s (unref'd) forcing `process.exit(1)` if drain hangs; requires `start()` to expose the `app` instance to the handlers
- [X] T009 [US1] Create `backend/docker-entrypoint.sh` (LF line endings, executable): loop up to 10 attempts of `npx prisma migrate deploy` sleeping 3 s between failures (FR-013/FR-019/FR-020); on final failure `exit 1` with message to stderr (FR-020a); on success `exec node dist/src/server.js` so Node receives signals as PID 1 (R4)
- [X] T010 [US1] Create root `Dockerfile` per research.md R2 — four stages on digest-pinned `node:20-bookworm-slim`: (1) `frontend-build`: copy `frontend/package*.json`, `npm ci`, copy `frontend/`, `npm run build` with `VITE_API_URL` unset; (2) `backend-build`: copy `backend/package*.json` + `backend/prisma/`, `npm ci`, `npx prisma generate`, copy `backend/`, `npx tsc`; (3) `backend-deps`: `npm ci --omit=dev` + `npx prisma generate` for the production client; (4) `runtime`: workdir `/app`, copy `node_modules` from backend-deps, `dist/` from backend-build, `prisma/` (schema+migrations), frontend build output to `/app/public`, `docker-entrypoint.sh`; `ENV NODE_ENV=production SERVE_FRONTEND=true PORT=3001`, `EXPOSE 3001`, `USER node`, `ENTRYPOINT ["./docker-entrypoint.sh"]`
- [X] T011 [US1] Build and smoke-test locally: `docker build --platform linux/amd64 -t wallpaper-studio:dev .`; run with `-e DATABASE_URL=postgresql://postgres:password@host.docker.internal:5434/wallpaper_studio -e REDIS_URL=redis://host.docker.internal:6379` plus JWT secrets, `CORS_ALLOWED_ORIGINS=http://localhost:3001`, `TRUST_PROXY=false`, R2 vars from `backend/.env`; verify acceptance scenarios — dashboard at `http://localhost:3001`, admin login (admin@example.com/Admin1234!), wallpaper list with R2 thumbnails, `GET /api/v1/health` 200, `GET /api/v1/health/live` 200, deep-link refresh (e.g. `/dashboard/ai`) serves the SPA not a JSON 404
- [X] T012 [US1] Negative-path verification (FR-010, FR-018, FR-014): run image without `JWT_ACCESS_SECRET` ⇒ exits non-zero naming the variable; run with `STORAGE_PROVIDER=local` + `NODE_ENV=production` ⇒ exits naming `STORAGE_PROVIDER`; run with unreachable `DATABASE_URL` ⇒ ~30 s of retries then exit 1; `docker stop` on healthy container ⇒ clean exit 0 within grace period

**Checkpoint**: US1 acceptance scenarios 1–4 all pass. Image is the MVP artifact.

---

## Phase 4: User Story 2 — Deploy the image to Bunny Magic Containers (P2)

**Goal**: Image published to private ghcr.io; Bunny Magic Containers app serves the product on its public hostname; first admin created via one-off container; multi-replica safe.

**Independent Test**: Follow `docs/deploy-bunny.md` end-to-end; public hostname serves dashboard, login + silent refresh work over HTTPS, uploaded image survives container replacement.

- [X] T013 [P] [US2] In `backend/scripts/create-admin.ts`: add non-interactive mode (R10, FR-021/FR-021a) — when `ADMIN_EMAIL` and `ADMIN_PASSWORD` env vars are both set, validate them with the same rules (email regex, ≥8 chars), skip readline entirely, and make the "already exists" case exit 0 with a notice instead of 1 (idempotent for the compose seed service); interactive prompt path unchanged when vars absent
- [ ] T014 [US2] Publish image to GHCR (R12): `docker build --platform linux/amd64` tagged `ghcr.io/<owner>/wallpaper-studio:<git-sha>` and `:latest`; `docker login ghcr.io` with a PAT (`write:packages`); push both tags; verify the package is private in GitHub Packages settings (FR-022a, SC-006 — also run `docker history` and inspect final layer for absence of `.env*` files)
- [X] T015 [US2] Create `docs/deploy-bunny.md` runbook (FR-022/FR-023/FR-025) covering: prerequisites (managed PostgreSQL + Redis reachable from Bunny, R2 bucket); building/tagging/pushing to private ghcr.io including the ARM-workstation note (`docker buildx build --platform linux/amd64`, FR-005); Bunny panel setup — image reference, registry credentials (PAT with `read:packages`), container port 3001, readiness probe `GET /api/v1/health`, liveness probe `GET /api/v1/health/live`; full env-var table copied from `specs/019-docker-containerization/contracts/environment-variables.md` with secret flags; first-admin one-off command (`docker run --rm -it -e DATABASE_URL=<hosted> <image> node dist/scripts/create-admin.js`, FR-021); rollout (retag/redeploy) and rollback (previous SHA tag) procedure including the forward-only-migrations compatibility warning (spec edge case); troubleshooting section (migration failure ⇒ container exits, check logs)
- [ ] T016 [US2] Deploy to Bunny per the runbook and verify acceptance scenarios: app reaches running state without manual container edits; health probe green only when DB+Redis reachable; dashboard + login + silent refresh over HTTPS on the Bunny hostname with `TRUST_PROXY=true` and `CORS_ALLOWED_ORIGINS=<bunny-hostname>`; upload an image then force a container restart/replacement and confirm the image persists (R2) and session survives (FR-016/FR-017); if the plan allows >1 replica, scale to 2 and verify login/session across replicas (US2 scenario 3)

**Checkpoint**: Product live on Bunny hostname; runbook proven by actual use.

---

## Phase 5: User Story 3 — Reproduce the full stack locally with one command (P3)

**Goal**: `docker compose up --build` ⇒ app + Postgres + Redis running, schema migrated, admin seeded, dashboard at localhost.

**Independent Test**: On a host without local Postgres/Redis in use on the chosen ports, single command yields a login-able dashboard; data survives restart.

- [X] T017 [US3] Create root `docker-compose.yml` (R11, FR-026/FR-027): services — `postgres` (`postgres:15`, `POSTGRES_DB=wallpaper_studio`, named volume `wallpaper_pgdata`, host port `${POSTGRES_HOST_PORT:-5434}`, healthcheck `pg_isready`), `redis` (`redis:7`, host port `${REDIS_HOST_PORT:-6379}`, healthcheck `redis-cli ping`), `app` (build `.`, host port `${APP_HOST_PORT:-3001}`, `depends_on` postgres+redis healthy, env: internal `DATABASE_URL=postgresql://postgres:password@postgres:5432/wallpaper_studio`, `REDIS_URL=redis://redis:6379`, dev JWT secrets, `CORS_ALLOWED_ORIGINS=http://localhost:${APP_HOST_PORT:-3001}`, `STORAGE_PROVIDER=local` requires `NODE_ENV=development` — set `NODE_ENV=development` and mount nothing (uploads ephemeral OK locally) or pass R2 vars from optional `.env`; healthcheck `wget -qO- http://localhost:3001/api/v1/health`), `seed` (same built image, `depends_on` app healthy, `restart: "no"`, command `node dist/scripts/create-admin.js`, env `ADMIN_EMAIL=${ADMIN_EMAIL:-admin@example.com}` `ADMIN_PASSWORD=${ADMIN_PASSWORD:-Admin1234!}` + `DATABASE_URL`)
- [X] T018 [P] [US3] Create root `.env.compose.example` documenting `APP_HOST_PORT`, `POSTGRES_HOST_PORT`, `REDIS_HOST_PORT`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` overrides; ensure root `.gitignore` covers `.env` at root (compose reads it automatically)
- [X] T019 [US3] Verify US3 acceptance scenarios on this machine: `docker compose up --build` with default ports (5434 free here) ⇒ app healthy, seed exits 0, login at `http://localhost:3001` with seeded admin; `docker compose down` then `up` ⇒ data persists; rerun of seed service exits 0 (idempotency from T013); port-override path — root `.env` with `POSTGRES_HOST_PORT=5435` boots cleanly (FR-027)

**Checkpoint**: Quickstart.md flow works verbatim.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T020 [P] Quality gates: `cd backend && npx tsc --noEmit && npm test`; `cd frontend && npm run lint && npm test`; confirm zero regressions from T002–T008 edits
- [X] T021 [P] Update `CLAUDE.md` Commands section with the container workflows: `docker compose up --build` (local stack) and pointer to `docs/deploy-bunny.md`; keep existing non-Docker dev commands
- [X] T022 Final SC sweep against spec Success Criteria: SC-003 (time container start→ready, must be ≤30 s), SC-006 (`docker run --rm <image> sh -c 'ls -la /app && ls /app/node_modules/.package-lock.json'` + check no `.env`, no `src/*.ts`, no devDependencies like `tsx`/`vitest` in `/app/node_modules`), SC-007 (each mandatory var removed one at a time ⇒ named failure)

---

## Dependencies

```text
Phase 1 (T001) ─┐
Phase 2 (T002–T004) ─┴─► Phase 3 US1 (T005–T012) ─┬─► Phase 4 US2 (T013–T016)
                                                   └─► Phase 5 US3 (T017–T019)
                                                            (US2 ∥ US3 — independent)
All ─► Phase 6 (T020–T022)
```

- T013 (create-admin non-interactive) is listed under US2 but is also consumed by US3's seed service — if US3 is attempted before US2, pull T013 forward.
- T011/T012 need the local Docker Postgres/Redis containers running (memory: ports 5434/6379).

## Parallel Execution Examples

- **Phase 2**: T004 parallel with T003 (different files); T002 first (lockfile).
- **US1**: T005, T006, T007, T008 all parallel (four different files); then T009→T010 sequential; T011→T012 sequential after build.
- **US2**: T013 ∥ T015 (script vs doc); T014 after US1 image final; T016 last.
- **US3**: T017 ∥ T018; T019 last.
- **Polish**: T020 ∥ T021; T022 last.

## Implementation Strategy

**MVP = Phase 1 + 2 + 3 (US1)**: a buildable, runnable, verified image — deliverable on its own. Stop-and-ship point.

Then US2 (the stated goal: Bunny) and US3 (developer convenience) in either order; they share only the US1 image and T013. Polish phase closes quality gates and success-criteria evidence.

**Operator-dependent tasks**: T014 needs a GitHub PAT; T016 needs a Bunny account + provisioned managed Postgres/Redis. Everything else is fully local.

## Format Validation

✅ All 22 tasks: checkbox + sequential ID + exact file paths; [P] only where files/deps independent; story labels only in Phases 3–5.
