# Contract: Environment Variables

**Feature**: 019-docker-containerization

Complete injection contract for the image. Source of truth at runtime: Zod schema in `backend/src/shared/config/env.ts`. Any violation of a "required" rule aborts startup with the variable named.

## Required (all environments)

| Variable | Rule | Secret | Example |
|---|---|---|---|
| `DATABASE_URL` | valid URL | ✅ | `postgresql://user:pw@host:5432/wallpaper_studio?sslmode=require` |
| `REDIS_URL` | valid URL | ✅ | `rediss://default:pw@host:6379` |
| `JWT_ACCESS_SECRET` | ≥32 chars | ✅ | 32+ random chars |
| `JWT_REFRESH_SECRET` | ≥32 chars, ≠ access secret | ✅ | 32+ random chars |
| `CORS_ALLOWED_ORIGINS` | non-empty, comma-separated origins | ❌ | `https://<app>.bunny.run` |

## Required in production deployment (Bunny)

| Variable | Value on Bunny | Why |
|---|---|---|
| `NODE_ENV` | `production` | secure cookies, bcrypt floor, storage guard |
| `SERVE_FRONTEND` | `true` | image serves the SPA itself |
| `TRUST_PROXY` | `true` | real client IPs behind the edge proxy |
| `BCRYPT_ROUNDS` | `12` (or higher ≤14) | constitution: ≥12 in prod |
| `STORAGE_PROVIDER` | `r2` | `local` is rejected when `NODE_ENV=production` |
| `R2_ACCOUNT_ID` | account id | required non-empty when provider is `r2` |
| `R2_ACCESS_KEY_ID` | key id (✅ secret) | 〃 |
| `R2_SECRET_ACCESS_KEY` | key (✅ secret) | 〃 |
| `R2_BUCKET_NAME` | bucket | 〃 |
| `R2_PUBLIC_URL` | `https://pub-<hash>.r2.dev` | 〃 |

## Optional (feature-gated at use time)

| Variable | Default | Enables |
|---|---|---|
| `PORT` | `3001` | listen port |
| `GEMINI_API_KEY` (✅ secret) | `''` | AI image generation |
| `UNSPLASH_ACCESS_KEY` (✅ secret) | `''` | Unsplash browser |
| `NANO_BANANA_API_KEY` / `NANO_BANANA_API_URL` | `''` | stub provider, off |
| `UPLOAD_DIR` | `./uploads` | local-dev storage path only |

## One-off admin container only

| Variable | Rule |
|---|---|
| `ADMIN_EMAIL` | valid email; both present ⇒ non-interactive create |
| `ADMIN_PASSWORD` | ≥8 chars; never set on the long-running app |

## Local compose overrides (root `.env`, untracked)

| Variable | Default | Purpose |
|---|---|---|
| `APP_HOST_PORT` | `3001` | host port for the app |
| `POSTGRES_HOST_PORT` | `5434` | avoids local PG on 5432/5433 |
| `REDIS_HOST_PORT` | `6379` | |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@example.com` / `Admin1234!` | seed service credentials |

## Invariants

- No variable's value is baked into the image; `docker inspect` of a published image reveals no credential (SC-006).
- `VITE_API_URL` is intentionally **absent** in the production build: the SPA calls the API same-origin via relative paths. It exists only in `frontend/.env` for local Vite dev.
