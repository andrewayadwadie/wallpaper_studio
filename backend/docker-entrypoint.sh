#!/bin/sh
set -e

MAX_ATTEMPTS=10
SLEEP_SECONDS=3
attempt=1

while [ "$attempt" -le "$MAX_ATTEMPTS" ]; do
  echo "[entrypoint] Applying database migrations (attempt $attempt/$MAX_ATTEMPTS)..."
  if npx prisma migrate deploy; then
    echo "[entrypoint] Migrations applied successfully."
    exec node dist/src/server.js
  fi

  echo "[entrypoint] Migration attempt $attempt failed." >&2
  attempt=$((attempt + 1))
  [ "$attempt" -le "$MAX_ATTEMPTS" ] && sleep "$SLEEP_SECONDS"
done

echo "[entrypoint] Migrations failed after $MAX_ATTEMPTS attempts. Exiting." >&2
exit 1
