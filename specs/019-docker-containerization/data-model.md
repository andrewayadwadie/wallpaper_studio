# Data Model: Docker Containerization

**Feature**: 019-docker-containerization | **Date**: 2026-07-14

No database schema changes. No new Prisma models, no new migrations authored by this feature (the container *applies* the existing migration history at boot; it adds nothing to it).

The "entities" of this feature are configuration and artifact shapes.

## E1. Container image

| Attribute | Value |
|---|---|
| Registry / name | `ghcr.io/<owner>/wallpaper-studio` (private) |
| Tags | `<git-sha>` (immutable, one per build) + `latest` (moving release pointer) |
| Architecture | `linux/amd64` only |
| Base | `node:20-bookworm-slim`, digest-pinned |
| User | `node` (non-root) |
| Exposed port | `3001` (overridable via `PORT`) |
| Entrypoint | `docker-entrypoint.sh` → `prisma migrate deploy` (retry ≤10×3 s) → `exec node dist/src/server.js` |
| Contents | `backend/dist/` (compiled server + scripts), production `node_modules` (incl. Prisma CLI + generated client), `backend/prisma/` (schema + migrations), `public/` (built SPA) |
| Excluded | dev dependencies, source `.ts`, tests, `.env*` files, `.git`, specs, uploads |

## E2. Runtime configuration (environment variables)

Validated by the existing Zod boundary in `backend/src/shared/config/env.ts`. Startup fails fast naming the offending variable (FR-010).

### Mandatory in every environment

| Variable | Type / rule | Secret |
|---|---|---|
| `DATABASE_URL` | URL | yes |
| `REDIS_URL` | URL | yes |
| `JWT_ACCESS_SECRET` | string ≥32 chars | yes |
| `JWT_REFRESH_SECRET` | string ≥32 chars | yes |
| `CORS_ALLOWED_ORIGINS` | non-empty comma list | no |

### Deployment-shape variables (new in this feature)

| Variable | Type / rule | Default | Purpose |
|---|---|---|---|
| `SERVE_FRONTEND` | boolean-ish (`'true'`/`'false'`) | `false` | Serve built SPA from `public/` at `/` with history fallback |
| `TRUST_PROXY` | boolean-ish | `false` | Honor `X-Forwarded-For` behind the platform edge (real client IPs for rate limiting) |

### Existing optional / conditional

| Variable | Rule | Notes |
|---|---|---|
| `NODE_ENV` | enum, default `development` | `production` on Bunny |
| `PORT` | positive int, default `3001` | |
| `BCRYPT_ROUNDS` | int 10–14, default `10` | ≥12 in production |
| `STORAGE_PROVIDER` | `r2` \| `local`, default `r2` | **New refinement**: `local` + `NODE_ENV=production` → startup failure (FR-018) |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL` | **New refinement**: required non-empty when `STORAGE_PROVIDER=r2` | keys are secrets |
| `GEMINI_API_KEY`, `UNSPLASH_ACCESS_KEY`, `NANO_BANANA_API_KEY`, `NANO_BANANA_API_URL` | optional, feature-gated at use time | secrets |
| `UPLOAD_DIR` | path, default `./uploads` | local dev only |

### One-off admin container only

| Variable | Rule |
|---|---|
| `ADMIN_EMAIL` | valid email — presence of both triggers non-interactive mode |
| `ADMIN_PASSWORD` | ≥8 chars |

## E3. Local stack (docker-compose)

| Service | Image | State | Host port (overridable) |
|---|---|---|---|
| `app` | built from root Dockerfile | stateless | `${APP_HOST_PORT:-3001}` |
| `postgres` | `postgres:15` | named volume `wallpaper_pgdata` | `${POSTGRES_HOST_PORT:-5434}` |
| `redis` | `redis:7` | none | `${REDIS_HOST_PORT:-6379}` |
| `seed` | same image as `app` | one-shot, exits after creating admin | — |

Dependency order: `postgres`/`redis` healthy → `app` starts (entrypoint migrates) → `app` healthy → `seed` runs.

## E4. State placement audit (FR-016 / FR-017)

| State | Where it lives | Container-local? |
|---|---|---|
| Uploaded media | Cloudflare R2 | no (local mode blocked in prod) |
| Refresh-token records | PostgreSQL (SHA-256 hashes) | no |
| Access tokens | stateless JWT | no |
| Rate-limit counters | Redis (`@fastify/rate-limit` redis store) | no |
| Login lockout counters | Redis | no |
| AI generation cache / quotas | Redis | no |
| Logs | stdout/stderr | no files written |

Conclusion: with the `STORAGE_PROVIDER=local` production guard in place, no user-visible state touches the container filesystem; N replicas share all state through Postgres/Redis/R2.
