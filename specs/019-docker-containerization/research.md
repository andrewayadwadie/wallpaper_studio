# Research: Docker Containerization for Bunny Magic Containers

**Feature**: 019-docker-containerization | **Date**: 2026-07-14

## R1. Base image

**Decision**: `node:20-bookworm-slim` for all build and runtime stages, pinned by digest in the Dockerfile.

**Rationale**: Prisma's query engine is built against glibc + OpenSSL 3; Debian bookworm ships both. Node 20 LTS matches the project's runtime constraint. `-slim` keeps the runtime layer small while avoiding Alpine's musl libc, which requires the separate `linux-musl` Prisma engine and has a history of subtle engine-resolution failures. Digest pinning satisfies FR-004 reproducibility.

**Alternatives considered**:
- `node:20-alpine` — smaller, but musl requires `linux-musl-openssl-3.0.x` binary target and OpenSSL compatibility has broken across Prisma releases. Rejected: reliability over ~40 MB.
- `gcr.io/distroless/nodejs20` — smallest attack surface, but no shell means the entrypoint script and one-off admin container get harder, and Prisma CLI needs `sh`. Rejected: operational friction outweighs the hardening gain here.

## R2. Multi-stage build layout

**Decision**: Single root-level `Dockerfile` with four stages:

1. `frontend-build` — `npm ci` in `/frontend`, `vite build` with `VITE_API_URL` unset (empty ⇒ same-origin relative requests).
2. `backend-build` — `npm ci` in `/backend`, `prisma generate`, `tsc` ⇒ `dist/`.
3. `backend-deps` — `npm ci --omit=dev` in `/backend` for production `node_modules` (includes Prisma CLI, see R4).
4. `runtime` — copy `dist/`, production `node_modules`, generated Prisma client, `prisma/` (schema + migrations), frontend build output to `public/`, entrypoint script. `USER node`, `EXPOSE 3001`.

A root `.dockerignore` excludes `node_modules`, `dist`, `.env*`, `specs/`, `test-results/`, `e2e/`, `.git`, `.vercel`, `uploads/` (FR-002, FR-006).

**Rationale**: Build toolchain (tsc, vite, dev deps) never reaches the runtime layer. Separate deps stage caches production install independently of source edits.

**Alternatives considered**:
- Two Dockerfiles (one per workspace) — contradicts clarification Q1 (single image).
- `npm prune --production` after build — slower, leaves npm cache artifacts; two-install approach is the established pattern.

## R3. Serving the SPA from Fastify

**Decision**: Extend the existing `@fastify/static` usage: when `SERVE_FRONTEND=true` (new env var, default `false`), register `@fastify/static` with `root: <image>/public` at prefix `/`, and add a `setNotFoundHandler` that returns `public/index.html` for any GET request whose path does not start with `/api/` or `/uploads/` (SPA history-mode fallback). API 404s keep the JSON envelope.

**Rationale**: Q1 locked single-image/single-process. `@fastify/static` is already a dependency (used for local uploads), so no new technology enters the stack. The flag keeps local dev unchanged (Vite dev server still serves the UI on :5173).

**Alternatives considered**:
- nginx sidecar in the same image via supervisor — second process, second failure mode, contradicts one-process-per-container practice. Rejected.
- Fastify `@fastify/http-proxy` to a static server — pointless indirection. Rejected.

## R4. Prisma migrations at container boot

**Decision**: Entrypoint shell script runs `prisma migrate deploy` with a bounded retry loop (up to 10 attempts, 3 s apart ⇒ ~30 s tolerance for slow-starting databases, FR-013), then `exec node dist/src/server.js`. Non-zero exit if retries exhaust or the migration itself fails (FR-020a). Move the `prisma` package from `devDependencies` to `dependencies` so the CLI exists in the runtime image.

**Rationale**: Q2 locked migrations into container startup. `migrate deploy` is non-interactive, applies only committed migration history (FR-019), and Prisma serializes concurrent runs with a Postgres advisory lock (FR-020). `exec` hands PID 1 to Node so SIGTERM reaches the server directly (FR-014).

**Alternatives considered**:
- `npx prisma@5 migrate deploy` at boot — pulls from the npm registry at runtime; fails offline, unpinned. Rejected.
- Copying only the migration engine binary — undocumented internal layout, breaks across Prisma versions. Rejected.
- Running migrations inside `server.ts` before `listen()` — couples app code to CLI invocation, harder to reuse the entrypoint for the one-off admin container. Rejected.

## R5. Frontend API base URL

**Decision**: `axios.ts` changes to `const BASE_URL = (import.meta.env['VITE_API_URL'] as string | undefined) ?? ''`. The production image builds the frontend with `VITE_API_URL` unset, so every request is same-origin relative (`/api/v1/...`). Local dev keeps `VITE_API_URL=http://localhost:3001` in `frontend/.env`.

**Rationale**: All existing call sites already pass full `/api/v1/...` paths, so empty baseURL yields correct same-origin URLs. One image works on any hostname (FR-011). Verified: `VITE_API_URL` is referenced in exactly one place (`axios.ts`).

**Alternatives considered**:
- Runtime injection of a `config.js` served by the backend — solves a problem (per-environment API address) that same-origin already removes. Rejected as needless complexity.

## R6. Proxy awareness, cookies, CORS on Bunny

**Decision**: New env var `TRUST_PROXY` (boolean, default `false`); when true, `Fastify({ trustProxy: true })`. Set `true` on Bunny. Refresh-token cookie keeps `httpOnly; Secure; SameSite` attributes — same-origin means `SameSite=Strict` keeps working (no cross-site dashboard→API hop). `CORS_ALLOWED_ORIGINS` remains required and is set to the Bunny hostname; it now only governs non-dashboard clients (mobile app, external tools).

**Rationale**: Bunny terminates TLS at its edge and forwards `X-Forwarded-For`. Without `trustProxy`, `request.ip` is the proxy's address, so the global rate limiter (keyed on `request.ip`) would throttle all users as one client — a production outage waiting to happen (FR-017, edge case "rate limiting across replicas").

**Alternatives considered**: hardcoding `trustProxy: true` — wrong on a directly-exposed local container where clients could spoof `X-Forwarded-For` to evade rate limits. Env-gated is strictly safer.

## R7. Graceful shutdown

**Decision**: Replace the bare `process.exit(0)` SIGTERM/SIGINT handlers with: `await app.close()` (Fastify stops accepting, drains in-flight requests), then `prisma.$disconnect()` and `redis.quit()`, then exit 0; a 10 s timer forces exit 1 if draining hangs (FR-014 bounded grace period).

**Rationale**: Current handler drops in-flight requests on every platform-initiated restart or rescale.

## R8. Health endpoints

**Decision**: Keep `/api/v1/health` as the readiness probe (already checks Postgres + Redis, returns 503 when degraded — matches FR-012 exactly). Add `/api/v1/health/live` returning static 200 as the liveness probe. Both exempt from rate limiting.

**Rationale**: Platform probes must not consume the 100 req/min IP budget, and liveness must not flap when a dependency blips (only readiness should).

## R9. Enforcing statelessness in production

**Decision**: Add a startup guard in `env.ts` refinement: `NODE_ENV=production` + `STORAGE_PROVIDER=local` ⇒ validation error, process exits naming the setting (FR-010, FR-018). R2 variables become required (non-empty) whenever `STORAGE_PROVIDER=r2`.

**Rationale**: Sessions, refresh tokens, rate-limit and lockout counters already live in Postgres/Redis (verified in auth module + rate-limit config), so uploads were the only filesystem-state leak. Zod refinement keeps validation in the single existing boundary.

## R10. First-admin bootstrap (one-off container)

**Decision**: `create-admin.ts` gains a non-interactive path: when `ADMIN_EMAIL` and `ADMIN_PASSWORD` env vars are present, skip the readline prompts; otherwise prompt as today (works under `docker run -it`). It already compiles to `dist/scripts/create-admin.js` with zero dev-dependency imports (dotenv, readline, bcrypt, @prisma/client — all runtime deps), satisfying FR-021a with no build change. Runbook command:
`docker run --rm -it -e DATABASE_URL=<hosted-url> <image> node dist/scripts/create-admin.js`

**Rationale**: Q5 locked the one-off-container approach. Interactive TTY mode keeps the password out of shell history and env listings; the env-var path enables the compose seed service (R11).

## R11. Local one-command stack

**Decision**: Root `docker-compose.yml`: `app` (build: `.`), `postgres:15` (named volume, host port `${POSTGRES_HOST_PORT:-5434}` — this machine's 5432/5433 are occupied), `redis:7` (`${REDIS_HOST_PORT:-6379}`), plus a one-shot `seed` service that waits for `app` healthy and runs `node dist/scripts/create-admin.js` non-interactively with `ADMIN_EMAIL`/`ADMIN_PASSWORD` (compose defaults `admin@example.com` / `Admin1234!`). App healthcheck hits `/api/v1/health`. Host ports overridable via untracked root `.env` (FR-027). Schema comes up via the app's own entrypoint migration step — no separate migrate service.

**Alternatives considered**: seeding via `seed.sql` in postgres `/docker-entrypoint-initdb.d` — runs at initdb before the app has applied migrations, so the `users` table doesn't exist yet. Rejected.

## R12. Registry and tagging

**Decision**: Private `ghcr.io/<owner>/wallpaper-studio`. Manual publish (CI out of scope): `docker build -t ghcr.io/<owner>/wallpaper-studio:<git-sha> -t ghcr.io/<owner>/wallpaper-studio:latest .` then push both tags. Bunny gets a GitHub PAT (scope `read:packages`) as registry credentials. Runbook documents `docker buildx build --platform linux/amd64` for ARM workstations (FR-005).

## R13. Bunny Magic Containers deployment shape

**Decision**: One Magic Containers app, one exposed HTTP port (`PORT`, default 3001), env vars + secrets set in the Bunny panel, health probe pointed at `/api/v1/health`, liveness at `/api/v1/health/live`. External services: managed PostgreSQL and Redis (any provider reachable from Bunny's network — e.g. Neon/Supabase + Upstash), R2 already in use. Rollout = update image tag; rollback = point back to the previous SHA tag (FR-025). Migrations are forward-only, so the runbook carries the warning that a schema-changing release must stay read-compatible with the previous image for rollback to be safe (spec edge case).

**Rationale**: Encodes spec assumption A-001/A-002. Platform-specific panel details are confirmed against the live Bunny dashboard during implementation of the runbook — the contract the image satisfies (single port, env-driven config, stdout logs, probes) does not depend on them.

## R14. Broken `npm start` path (discovered)

**Decision**: Fix `backend/package.json` `start` script to `node dist/src/server.js`.

**Rationale**: `tsconfig.json` includes both `src` and `scripts`, so tsc computes the common root as the package root and emits `dist/src/server.js` and `dist/scripts/create-admin.js`. The current `start: node dist/server.js` points at a file that does not exist — never noticed because production start was never used (dev uses `tsx watch`). The Docker entrypoint depends on the correct path.
