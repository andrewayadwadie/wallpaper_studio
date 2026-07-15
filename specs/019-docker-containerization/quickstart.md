# Quickstart: Containerized Wallpaper Studio

**Feature**: 019-docker-containerization

## Prerequisite

A container runtime (Docker Desktop / Docker Engine with Compose v2). Nothing else — no Node.js, no PostgreSQL, no Redis on the host.

## Local full stack (one command)

```bash
git clone <repo> && cd wallpaper_studio
docker compose up --build
```

What happens:

1. Image builds (frontend → static assets, backend → compiled server).
2. `postgres:15` and `redis:7` start; app waits for both to be healthy.
3. App entrypoint applies all Prisma migrations, then serves on `http://localhost:3001`.
4. One-shot `seed` service creates admin `admin@example.com` / `Admin1234!`.

Then open **http://localhost:3001** and log in. Data survives `docker compose down` (named volume); wipe with `docker compose down -v`.

Port conflict? Create root `.env`:

```env
APP_HOST_PORT=3002
POSTGRES_HOST_PORT=5435
REDIS_HOST_PORT=6380
```

## Build & publish (manual)

```bash
SHA=$(git rev-parse --short HEAD)
docker build --platform linux/amd64 \
  -t ghcr.io/<owner>/wallpaper-studio:$SHA \
  -t ghcr.io/<owner>/wallpaper-studio:latest .
echo $GHCR_PAT | docker login ghcr.io -u <owner> --password-stdin
docker push ghcr.io/<owner>/wallpaper-studio:$SHA
docker push ghcr.io/<owner>/wallpaper-studio:latest
```

## Deploy to Bunny Magic Containers (summary — full runbook in `docs/deploy-bunny.md`)

1. Provision managed PostgreSQL + Redis reachable from Bunny; have R2 credentials ready.
2. Bunny panel → new Magic Containers app → image `ghcr.io/<owner>/wallpaper-studio:<sha>`, registry credentials = GitHub PAT with `read:packages`.
3. Set env vars per `contracts/environment-variables.md` ("Required" + "Required in production").
4. Expose container port `3001`; readiness probe `GET /api/v1/health`, liveness `GET /api/v1/health/live`.
5. Deploy. First boot applies migrations automatically.
6. Create first admin (one-off, from any machine with Docker):

   ```bash
   docker run --rm -it -e DATABASE_URL=<hosted-url> \
     ghcr.io/<owner>/wallpaper-studio:<sha> node dist/scripts/create-admin.js
   ```

7. Open the Bunny hostname, log in.

**Rollback**: point the app back at the previous `<sha>` tag. Safe only if the newer release's migrations are read-compatible with the older image (migrations are forward-only).

## Smoke checklist after any deploy

- [ ] `GET /api/v1/health` → 200, `database: ok`, `redis: ok`
- [ ] Dashboard loads at `/`, login works, silent refresh works (wait >15 min or delete access token)
- [ ] Wallpaper list renders with R2 thumbnails
- [ ] Upload an image → visible after container restart
