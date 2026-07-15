# syntax=docker/dockerfile:1
#
# Single image serving the Wallpaper Studio dashboard (SPA) and API on one port.
# linux/amd64 only — see specs/019-docker-containerization/research.md R1/R5.

ARG NODE_IMAGE=node@sha256:2cf067cfed83d5ea958367df9f966191a942351a2df77d6f0193e162b5febfc0

# ---------------------------------------------------------------------------
# Stage 1: build the frontend SPA (no API URL baked in — same-origin at runtime)
# ---------------------------------------------------------------------------
FROM --platform=linux/amd64 ${NODE_IMAGE} AS frontend-build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---------------------------------------------------------------------------
# Stage 2: compile the backend TypeScript sources
# ---------------------------------------------------------------------------
FROM --platform=linux/amd64 ${NODE_IMAGE} AS backend-build
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
COPY backend/prisma ./prisma
RUN npm ci && npx prisma generate
COPY backend/ ./
RUN npx tsc

# ---------------------------------------------------------------------------
# Stage 3: production-only node_modules (separate from the build toolchain)
# ---------------------------------------------------------------------------
FROM --platform=linux/amd64 ${NODE_IMAGE} AS backend-deps
WORKDIR /app/backend
# openssl CLI must be present before `prisma generate` so it downloads the
# correct engine binary (debian-openssl-3.0.x) — see runtime stage comment.
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*
COPY backend/package.json backend/package-lock.json ./
COPY backend/prisma ./prisma
RUN npm ci --omit=dev && npx prisma generate

# ---------------------------------------------------------------------------
# Stage 4: runtime
# ---------------------------------------------------------------------------
FROM --platform=linux/amd64 ${NODE_IMAGE} AS runtime
ENV NODE_ENV=production \
    SERVE_FRONTEND=true \
    PORT=3001
WORKDIR /app

# node:20-bookworm-slim ships libssl3 but not the openssl CLI, which Prisma's
# engine-selection script shells out to. Without it, Prisma silently defaults
# to the wrong engine (openssl-1.1.x) and the schema engine fails at runtime.
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=backend-deps /app/backend/node_modules ./node_modules
COPY --from=backend-build /app/backend/dist ./dist
COPY backend/prisma ./prisma
COPY backend/docker-entrypoint.sh ./docker-entrypoint.sh
COPY --from=frontend-build /app/frontend/dist ./public

RUN chmod +x ./docker-entrypoint.sh && chown -R node:node /app

USER node
EXPOSE 3001

ENTRYPOINT ["./docker-entrypoint.sh"]
