# Contract: Container Runtime Interface

**Feature**: 019-docker-containerization

What the platform (Bunny Magic Containers, docker-compose, or any OCI host) may rely on.

## Ports

- Exactly one HTTP port, `PORT` (default `3001`), bound on `0.0.0.0`.
- Serves: `/` → dashboard SPA (when `SERVE_FRONTEND=true`), `/api/v1/*` → API, `/uploads/*` → only in local-storage dev mode.

## Startup sequence

1. Entrypoint runs `prisma migrate deploy` against `DATABASE_URL`.
   - Retries up to 10 times, 3 s apart, while the database is unreachable.
   - Concurrent replicas serialize on Prisma's Postgres advisory lock; exactly one applies pending migrations.
   - Migration failure or retry exhaustion ⇒ **exit non-zero, no HTTP traffic ever served**.
2. `exec node dist/src/server.js` (Node becomes PID 1).
3. Env validation runs before `listen()`; any missing/invalid mandatory variable ⇒ exit non-zero with the variable named in the error.
4. Ready within 30 s of container start under normal conditions (SC-003).

## Health probes

| Endpoint | Meaning | Success | Failure |
|---|---|---|---|
| `GET /api/v1/health/live` | process is up (liveness) | `200` always once listening | connection refused only |
| `GET /api/v1/health` | ready for traffic (readiness) | `200` when Postgres AND Redis reachable | `503` with `{ success: false, data: { services: { database, redis } } }` |

Both endpoints are exempt from rate limiting. Envelope: `{ success, data, message }`.

## Shutdown

- `SIGTERM`/`SIGINT` → stop accepting connections, drain in-flight requests, close Prisma and Redis connections, exit `0`.
- Hard deadline 10 s; if draining hangs, exit `1`.

## Logging

- Structured JSON (Pino) to stdout/stderr only. No log files. Fields include `level`, `time`, `requestId`, `module`.

## Filesystem

- Read-only usage except `/tmp`-style scratch. No user data written to the container filesystem in production (`STORAGE_PROVIDER=local` is rejected when `NODE_ENV=production`).

## Exit codes

| Code | Meaning |
|---|---|
| `0` | clean shutdown after SIGTERM/SIGINT |
| `1` | env validation failure, migration failure, bind failure, or drain timeout — message on stderr names the cause |

## One-off commands (same image)

| Purpose | Command |
|---|---|
| Create admin (interactive) | `docker run --rm -it -e DATABASE_URL=<url> <image> node dist/scripts/create-admin.js` |
| Create admin (non-interactive) | add `-e ADMIN_EMAIL=<email> -e ADMIN_PASSWORD=<pw>` and drop `-it` |

These bypass the entrypoint's server start (command overrides), but still require a migrated schema.
