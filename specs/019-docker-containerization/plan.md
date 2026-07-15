# Implementation Plan: Docker Containerization for Bunny Magic Containers

**Branch**: `019-docker-containerization` | **Date**: 2026-07-14 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/019-docker-containerization/spec.md`

## Summary

Package the whole product as **one** `linux/amd64` container image: a multi-stage root Dockerfile compiles the backend, builds the SPA with no baked API address, and produces a slim non-root runtime where Fastify serves the dashboard at `/` and the API at `/api/v1` on a single port. The entrypoint applies Prisma migrations (advisory-lock-safe, bounded retries) before binding. Small backend deltas make the image platform-ready: SPA serving behind `SERVE_FRONTEND`, `TRUST_PROXY` for real client IPs behind Bunny's edge, real graceful shutdown, a liveness endpoint, a production guard against local-filesystem storage, and a non-interactive path for `create-admin` so the published image bootstraps the first admin as a one-off container. A root docker-compose gives the one-command local stack (app + Postgres + Redis + seeded admin); image ships to private ghcr.io tagged by commit SHA; a runbook covers Bunny deployment and rollback.

## Technical Context

**Language/Version**: TypeScript 5.4+ on Node.js 20 LTS (backend), React 18 + Vite 5 (frontend)
**Primary Dependencies**: Fastify 4, Prisma 5, ioredis, `@fastify/static` (already present — reused for SPA); Docker multi-stage build on `node:20-bookworm-slim` (digest-pinned)
**Storage**: PostgreSQL 15+ (external/managed), Redis 7+ (external/managed), Cloudflare R2 (uploads) — all outside the container; container filesystem holds no user state
**Testing**: Vitest (existing unit suites unchanged, run outside the image); container verified via compose smoke run + quickstart checklist
**Target Platform**: Bunny Magic Containers (`linux/amd64`, ephemeral FS, single HTTP port, env-injected secrets, HTTPS edge proxy); locally via docker-compose
**Project Type**: Web application (monorepo `/backend` + `/frontend`) → single deployable image
**Performance Goals**: Container ready ≤30 s from start incl. migration no-op (SC-003); runtime request performance unchanged from current backend
**Constraints**: Stateless replicas (N-safe), forward-only migrations applied at boot under advisory lock, no dev deps/secrets/source in runtime layer, non-root user, stdout-only logs
**Scale/Scope**: Same product surface; 1→N replicas against shared Postgres/Redis/R2; ~6 backend files touched, 1 frontend file, plus Dockerfile/compose/entrypoint/docs

## Constitution Check

*GATE: evaluated pre-Phase-0 and re-checked post-Phase-1 design — PASS (no violations).*

| Principle | Verdict | Notes |
|---|---|---|
| I. Clean Layered Architecture | ✅ | No layer crossings. SPA-serving + trustProxy land in `app.ts` (bootstrap), shutdown in `server.ts`, liveness in `modules/health/`, storage guard in `shared/config/env.ts`. No new modules. |
| II. Type-Safety | ✅ | New env vars (`SERVE_FRONTEND`, `TRUST_PROXY`) and the storage refinement enter through the existing Zod schema — the single I/O boundary. No `any`. |
| III. Security by Default | ✅ | Non-root runtime user; secrets only via env (never in image or tracked files); `BCRYPT_ROUNDS=12` documented for prod; httpOnly/Secure/SameSite cookie flow unchanged and same-origin removes the cross-site hop; `TRUST_PROXY` restores per-client rate limiting behind the edge (without it, the limiter would key every user to the proxy IP). CORS allowlist kept, wildcard still forbidden. |
| IV. Observability & Error Handling | ✅ | Structured Pino logs to stdout only; migration/env failures exit non-zero with cause; readiness (503 on degraded deps) + liveness split; graceful shutdown replaces the current drop-everything `process.exit(0)` — an existing gap this feature closes. |
| V. Localization-First | ✅ | No UI strings, no layout changes. SPA served byte-identical to current Vite build output. |
| Tech Stack Constraints | ✅ | No application-layer technology added or replaced. Docker/Compose are deployment tooling below the approved-stack table's scope, consistent with the constitution's existing env-var/CI-CD workflow provisions. |
| Development Workflow | ✅ | Branch `019-docker-containerization` conforms; lint/type gates unaffected (entrypoint is shell, excluded from tsc). |

## Project Structure

### Documentation (this feature)

```text
specs/019-docker-containerization/
├── plan.md              # This file
├── research.md          # Phase 0 — 14 resolved decisions (R1–R14)
├── data-model.md        # Phase 1 — image/env/compose/state-placement shapes
├── quickstart.md        # Phase 1 — one-command local stack + deploy summary
├── contracts/
│   ├── container-contract.md      # ports, probes, startup/shutdown, exit codes
│   └── environment-variables.md   # full injection contract incl. secrets flags
└── tasks.md             # Phase 2 (/speckit.tasks — not created here)
```

### Source Code (repository root)

```text
Dockerfile                      # NEW — 4-stage: frontend-build / backend-build / backend-deps / runtime
.dockerignore                   # NEW — excludes node_modules, dist, .env*, .git, specs, e2e, uploads
docker-compose.yml              # NEW — app + postgres:15 + redis:7 + one-shot seed
docs/
└── deploy-bunny.md             # NEW — Bunny runbook (registry, panel config, env vars, rollback)

backend/
├── docker-entrypoint.sh        # NEW — migrate deploy w/ retry → exec node dist/src/server.js
├── package.json                # MOD — fix start→dist/src/server.js; move `prisma` to dependencies
├── scripts/create-admin.ts     # MOD — non-interactive path via ADMIN_EMAIL/ADMIN_PASSWORD
└── src/
    ├── app.ts                  # MOD — trustProxy option; SPA static + history fallback (SERVE_FRONTEND)
    ├── server.ts               # MOD — graceful shutdown (app.close, prisma/redis disconnect, 10 s cap)
    ├── modules/health/         # MOD — add GET /health/live; rate-limit exemption for both probes
    └── shared/config/env.ts    # MOD — SERVE_FRONTEND, TRUST_PROXY; refinements: local-storage prod guard, R2 vars required when provider=r2

frontend/
└── src/shared/lib/axios.ts    # MOD — BASE_URL defaults to '' (same-origin) when VITE_API_URL unset
```

**Structure Decision**: Existing monorepo layout untouched; feature adds root-level container artifacts and edits seven existing files in place. Single image per clarification Q1 — no per-workspace Dockerfiles, no proxy sidecar.

## Complexity Tracking

No constitution violations — table intentionally empty.

## Phase 0 → 1 outcome

- All Technical Context unknowns resolved in `research.md` (R1–R14); zero NEEDS CLARIFICATION outstanding.
- Two latent production bugs surfaced and scheduled for fix as part of this feature: broken `npm start` path (R14) and SIGTERM dropping in-flight requests (R7).
- Post-design constitution re-check: PASS (table above reflects final design).
