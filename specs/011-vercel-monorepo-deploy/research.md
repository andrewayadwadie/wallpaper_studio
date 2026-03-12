# Research: Vercel Deployment for Monorepo

**Branch**: `011-vercel-monorepo-deploy`
**Feature**: Vercel Deployment Configuration
**Date**: 2026-03-12

---

## Decision 1: Vercel Configuration File Location

**Decision**: Place `vercel.json` at repository root
**Rationale**: Vercel automatically detects configuration at root. This is the standard location for monorepo configuration.

**Alternatives considered**:
- Place in `.vercel` directory (older pattern, less discoverable)
- Place in `.vercelignore` file (incorrect purpose, would be ignored)
- Place in both `/frontend` and `/backend` directories (would cause conflicts)

---

## Decision 2: API Routing Strategy

**Decision**: Use Vercel rewrites to route `/api/*` requests to backend serverless function
**Rationale**: Clean separation - frontend handles all routes except `/api/*`, backend handles only API routes. No CORS configuration needed for monorepo.

**Alternatives considered**:
- Use separate Vercel projects for frontend and backend (more complex, harder to manage)
- Use path-based routing with separate domains (requires additional DNS configuration)
- Use proxy server in front (adds latency, unnecessary complexity)

---

## Decision 3: Serverless Entry Point Location

**Decision**: Create `backend/api/index.ts` as serverless entry point
**Rationale**: Vercel serverless functions must be in `/api` directory at root or project root. Placing in `backend/api/` keeps backend structure clean and separated from source code.

**Alternatives considered**:
- Place at root `/api/index.ts` (mixes with project root, harder to maintain)
- Modify existing `backend/src/server.ts` (violates constraint: no core logic changes)
- Use Vercel's automatic serverless detection (would require restructuring backend exports)

---

## Decision 4: Prisma Client Generation Strategy

**Decision**: Use `postinstall` script in `backend/package.json` to generate Prisma client
**Rationale**: Vercel runs `npm install` during build, so `postinstall` will automatically generate Prisma client before build.

**Alternatives considered**:
- Use `vercel build` script (less portable, requires Vercel-specific knowledge)
- Manually run `npx prisma generate` before each deployment (prone to human error)
- Use Vercel environment variable to trigger generation (complex, hard to debug)

---

## Decision 5: Build Command for Vercel

**Decision**: Use separate build commands for frontend and backend
**Rationale**: Vercel supports monorepo builds. Frontend builds to `frontend/dist`, backend compiles TypeScript for serverless runtime.

**Alternatives considered**:
- Single build command from root (requires complex build orchestration)
- Use Vercel's automatic build detection (less control, may fail for monorepo)
- Build backend in place and copy to dist (slower build times)

---

## Decision 6: Environment Variable Strategy

**Decision**: Configure all environment variables in Vercel Dashboard
**Rationale**: Vercel provides secure environment variable management. Variables are injected at build time and runtime, no need to commit secrets.

**Alternatives considered**:
- Commit `.env` files to repository (security risk - secrets exposed in code)
- Use Vercel secrets API (more complex, requires Vercel CLI setup)
- Use separate `.env.production` files (still requires secure storage mechanism)

---

## Decision 7: Serverless Runtime Configuration

**Decision**: Export Fastify app instance for Vercel's Node.js runtime
**Rationale**: Vercel serverless functions expect a default export. Fastify's ready-to-serve instance can be exported directly without modification.

**Alternatives considered**:
- Create new Fastify instance in serverless entry (duplicates configuration, harder to maintain)
- Use Express adapter layer (adds unnecessary abstraction)
- Rewrite backend for Vercel SDK (would violate constraint of no core logic changes)

---

## Decision 8: Security Headers in Serverless

**Decision**: Preserve Helmet middleware from existing Fastify app
**Rationale**: Helmet is already configured in backend. Serverless entry point just exports the app, so existing security middleware remains active.

**Alternatives considered**:
- Add Vercel-specific security headers (duplicates Helmet functionality)
- Use Vercel edge middleware (different execution model, may break existing code)
- Remove Helmet and rely on Vercel defaults (loses custom security policies)

---

## Decision 9: Rate Limiting in Serverless

**Decision**: Preserve existing Redis-backed rate limiting
**Rationale**: Vercel provides Redis for caching. Existing rate limiting implementation using Redis will work in serverless environment with REDIS_URL.

**Alternatives considered**:
- Use Vercel's built-in rate limiting (less flexible, no shared state)
- Remove rate limiting for serverless (security risk, performance degradation)
- Use in-memory rate limiting (loses state across serverless instances)

---

## Decision 10: Prisma Schema Path Resolution

**Decision**: Use relative path from `backend/api/index.ts` to Prisma schema
**Rationale**: Serverless entry point is in `backend/api/`, Prisma schema is in `backend/prisma/`. Relative path ensures correct resolution regardless of build output location.

**Alternatives considered**:
- Use absolute path from repository root (brittle, breaks if directory structure changes)
- Copy Prisma schema to build output (wastes build time, creates duplicate files)
- Use Vercel environment variable for schema path (adds configuration complexity)

---

## Best Practices for Vercel Deployment

### Monorepo Structure

- Keep `vercel.json` at repository root
- Use rewrites to separate API and frontend routing
- Maintain clear separation between `/frontend` and `/backend` directories

### Serverless Functions

- Export Fastify app instance directly (no wrapper overhead)
- Preserve all middleware (Helmet, rate limiting, CORS)
- Use existing error handling from Fastify app

### Build Optimization

- Generate Prisma client in `postinstall` script
- Cache dependencies to speed up Vercel builds
- Use build-time environment variables for configuration

### Security

- Never commit secrets to repository
- Use Vercel Dashboard for environment variable management
- Preserve all security middleware from existing application
- Validate CORS_ORIGIN environment variable

### Performance

- Preconnect to Google Fonts CDN for faster font loading
- Configure Vercel CDN for static assets
- Use Vercel's edge network for global distribution

---

## Unknowns Resolved

None - All technical decisions have been made based on best practices and Vercel platform documentation.

---

## References

- [Vercel Configuration Documentation](https://vercel.com/docs/configuration)
- [Vercel Serverless Functions](https://vercel.com/docs/concepts/functions/serverless-functions)
- [Vercel Environment Variables](https://vercel.com/docs/projects/environment-variables)
- [Vercel Monorepo Support](https://vercel.com/docs/concepts/monorepos)
