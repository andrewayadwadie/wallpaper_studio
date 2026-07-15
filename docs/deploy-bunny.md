# Deploying Wallpaper Studio to Bunny Magic Containers

**Feature**: [019-docker-containerization](../specs/019-docker-containerization/) — see that folder for the full spec, research, and contracts this runbook implements.

This is the operational runbook for taking the container image built from the root `Dockerfile` and running it on Bunny Magic Containers. It assumes the image already builds and passes the local smoke test in [`quickstart.md`](../specs/019-docker-containerization/quickstart.md).

## 1. Prerequisites

Provision these **before** touching Bunny — the container has no database, cache, or object storage of its own:

- **PostgreSQL 15+**, reachable from the public internet (or from Bunny's network specifically, if the provider supports private peering). Any managed provider works (Neon, Supabase, Railway, RDS, etc.).
- **Redis 7+**, likewise reachable. (Upstash, Redis Cloud, etc.)
- **Cloudflare R2 bucket** — already used by this project; reuse the existing bucket/credentials or create a new one. `STORAGE_PROVIDER=local` is rejected outright in production (the container refuses to start), so R2 is not optional.
- A **GitHub account** with permission to create packages on the repository, for GHCR (Section 2).
- A **Bunny.net account** with the Magic Containers product enabled.

## 2. Build and publish the image

Images are published manually to a **private** GitHub Container Registry repository (`ghcr.io`). There is no CI pipeline for this yet — every release is a manual build-tag-push from a maintainer's machine.

```bash
# From the repository root, on the branch/commit you're releasing
SHA=$(git rev-parse --short HEAD)
OWNER=<github-org-or-user>

docker build --platform linux/amd64 \
  -t ghcr.io/$OWNER/wallpaper-studio:$SHA \
  -t ghcr.io/$OWNER/wallpaper-studio:latest \
  .

echo "$GHCR_PAT" | docker login ghcr.io -u "$OWNER" --password-stdin
docker push ghcr.io/$OWNER/wallpaper-studio:$SHA
docker push ghcr.io/$OWNER/wallpaper-studio:latest
```

`$GHCR_PAT` is a GitHub Personal Access Token with the `write:packages` scope (classic PAT, or a fine-grained PAT with "Packages: write").

**On Apple Silicon / ARM workstations**: the `--platform linux/amd64` flag above forces cross-compilation via QEMU emulation — this works but is slower. If you don't have Docker Desktop's buildx multi-arch support enabled, run `docker buildx create --use` once first, then use `docker buildx build --platform linux/amd64 --push -t ...` instead of `docker build` to build and push in one step.

**Keep the image private.** After the first push, check GitHub → your profile/org → Packages → `wallpaper-studio` → Package settings → confirm visibility is "Private". Bunny needs a pull credential either way (Section 3).

## 3. Create the Magic Containers application

In the Bunny panel:

1. **New Magic Containers app.**
2. **Image**: `ghcr.io/<owner>/wallpaper-studio:<sha>` — use the specific commit-SHA tag for a release, not `latest`, so you know exactly what's deployed and can roll back precisely (Section 6).
3. **Registry credentials**: add `ghcr.io` with your GitHub username and a PAT scoped to `read:packages` (a separate, narrower PAT than the one used to push — the deployed app only needs to *pull*).
4. **Container port**: `3001` (matches the image's `EXPOSE 3001` / default `PORT`).
5. **Health checks**:
   - Readiness: `GET /api/v1/health` — returns `200` only when both PostgreSQL and Redis are reachable, `503` otherwise. Point Bunny's readiness/health probe here.
   - Liveness: `GET /api/v1/health/live` — returns `200` as soon as the process is up, regardless of dependency state. Point Bunny's liveness probe here if the platform distinguishes the two; otherwise `/api/v1/health` alone is acceptable.
6. **Replicas**: 1 to start. The app is stateless (session, rate-limit, and lockout state all live in Postgres/Redis; uploads live in R2 — see [`data-model.md`](../specs/019-docker-containerization/data-model.md#e4-state-placement-audit-fr-016--fr-017)), so scaling to N replicas later requires no application change.

## 4. Environment variables

Set these in the Bunny app's environment configuration. Full reference with types and defaults: [`contracts/environment-variables.md`](../specs/019-docker-containerization/contracts/environment-variables.md).

### Required everywhere

| Variable | Value | Secret? |
|---|---|---|
| `DATABASE_URL` | your managed Postgres connection string | ✅ |
| `REDIS_URL` | your managed Redis connection string | ✅ |
| `JWT_ACCESS_SECRET` | 32+ random chars, unique to this deployment | ✅ |
| `JWT_REFRESH_SECRET` | 32+ random chars, different from the access secret | ✅ |
| `CORS_ALLOWED_ORIGINS` | your Bunny app hostname, e.g. `https://wallpaper-studio.b-cdn.net` | — |

### Required for this deployment shape

| Variable | Value | Why |
|---|---|---|
| `NODE_ENV` | `production` | enables secure cookies, bcrypt floor, storage guard |
| `SERVE_FRONTEND` | `true` | image serves the dashboard SPA itself, single origin |
| `TRUST_PROXY` | `true` | Bunny terminates TLS at the edge and forwards `X-Forwarded-For`; without this, the rate limiter sees every user as the same IP (the edge proxy) and throttles the whole app as one client |
| `BCRYPT_ROUNDS` | `12` | constitution floor for production |
| `STORAGE_PROVIDER` | `r2` | `local` is rejected when `NODE_ENV=production` |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL` | your R2 bucket's values | required non-empty whenever `STORAGE_PROVIDER=r2` |

### Optional (feature-gated)

`GEMINI_API_KEY`, `UNSPLASH_ACCESS_KEY`, `NANO_BANANA_API_KEY`, `NANO_BANANA_API_URL` — set whichever integrations you want live; each is safely absent otherwise.

Missing any *required* variable is not a silent failure: the container validates all of them at startup and exits non-zero with the exact variable name in the log before it ever accepts traffic.

## 5. Deploy and create the first admin

1. Deploy the app in the Bunny panel. On first boot the container itself applies every migration in `backend/prisma/migrations/` against `DATABASE_URL` before it starts listening (see [`contracts/container-contract.md`](../specs/019-docker-containerization/contracts/container-contract.md#startup-sequence)) — there is no separate migration step to run.
2. Confirm `https://<your-bunny-hostname>/api/v1/health` returns `200` with `"database":"ok","redis":"ok"`.
3. Create the first admin account by running the **same published image** as a one-off container from any machine with Docker and network access to the hosted database — no shell access into the running Bunny replica, no admin password ever touches Bunny's environment config:

   ```bash
   docker run --rm -it \
     -e DATABASE_URL="<hosted-database-url>" \
     ghcr.io/<owner>/wallpaper-studio:<sha> \
     node dist/scripts/create-admin.js
   ```

   This runs the interactive prompt (email, password, confirm). For a scripted/CI-driven bootstrap instead, pass `-e ADMIN_EMAIL=... -e ADMIN_PASSWORD=...` and drop `-it` — the script skips prompting when both are set, and re-running it against an existing email is a safe no-op (exits 0, does not error).

4. Open `https://<your-bunny-hostname>/` and log in.

## 6. Rollout and rollback

**Rollout**: build and push a new image tagged with the new commit SHA (Section 2), then update the Bunny app's image reference to that tag and redeploy. The new container applies any new migrations on boot automatically.

**Rollback**: point the Bunny app's image reference back at the previous SHA tag and redeploy.

⚠️ **Migrations are forward-only.** There is no automatic "undo" when rolling back. If the release you're rolling back *past* included a migration that changed the schema in a way the older code can't handle (a dropped column the old code still reads, a renamed table, etc.), rolling back the image alone will not roll back the schema, and the old code will break against the new schema. Two ways to stay safe:

- **Preferred**: write migrations to be backward-compatible for at least one release — add columns as nullable, deprecate before dropping, expand-then-contract. Then any single-version rollback is always safe.
- **If a genuinely incompatible migration must ship**: coordinate the rollback with a manual reverse migration against the database before (or immediately after) rolling the image back. This is a deliberate, manual step — there is no tooling in this feature that automates it.

## 7. Troubleshooting

| Symptom | Likely cause | Where to look |
|---|---|---|
| Container exits immediately, log names a variable | missing/invalid required env var | the exact variable is in the exit message |
| Container exits after ~30s with `P1001` in the log | database unreachable from Bunny's network | `DATABASE_URL` host/port/firewall; the entrypoint retries 10× over ~30s before giving up |
| Container exits with `P3009` | a previously *failed* migration is recorded in `_prisma_migrations` on the target database | this is a database-state problem, not an image problem — see [Prisma's migrate-resolve docs](https://pris.ly/d/migrate-resolve); do not point a fresh image at a database with unresolved failed migrations |
| Readiness probe never turns green | Postgres or Redis reachable at boot but not at request time, or wrong credentials | `GET /api/v1/health` response body names which service (`database`/`redis`) is failing |
| Login works but silent refresh fails / users get logged out unexpectedly | `CORS_ALLOWED_ORIGINS` doesn't exactly match the Bunny hostname, or `TRUST_PROXY` is unset | cookie is `Secure; SameSite=Strict` — must be same-origin over HTTPS |
| All users rate-limited together / one user's requests throttle everyone | `TRUST_PROXY` not set to `true` | rate limiter is keyed on `request.ip`, which without `trustProxy` resolves to Bunny's edge proxy for every request |
