# Deployment Contract: Vercel Serverless Integration

**Branch**: `011-vercel-monorepo-deploy`
**Date**: 2026-03-12
**Contract Type**: Serverless Deployment

---

## Overview

This contract defines the interface between the Wallpaper Studio monorepo and Vercel's serverless runtime. It specifies how the Fastify backend is adapted for serverless execution and how requests are routed between the frontend and backend.

---

## API Contract: Serverless Entry Point

### Interface Definition

**File Location**: `backend/api/index.ts`

**Export Type**: Vercel Serverless Handler

```typescript
// Vercel serverless function signature
export default function handler(
  request: VercelRequest,
  response: VercelResponse
): Promise<void>
```

**Behavior Contract**:

| Phase | Description | Requirements |
|--------|-------------|--------------|
| Initialization | Import Fastify app instance from `backend/src/app.ts` | Must NOT modify app configuration |
| Request Handling | Pass Vercel request to Fastify | Must preserve all request headers and body |
| Response Handling | Return Fastify response to Vercel | Must preserve all response headers and status |
| Error Handling | Preserve Fastify error middleware | Must return proper error responses |
| Cleanup | Close Fastify connection if needed | Must be idempotent |

### Constraints

- **CRITICAL**: MUST NOT modify core logic in `backend/src/app.ts`
- MUST preserve all Fastify middleware (Helmet, rate limiting, CORS)
- MUST handle Vercel's serverless request/response types
- MUST be compatible with Vercel Node.js runtime

---

## Configuration Contract: Vercel JSON

### Interface Definition

**File Location**: `vercel.json` (repository root)

**Schema**:

```json
{
  "rewrites": RewriteRule[],
  "buildCommand": string,
  "outputDirectory": string,
  "framework": string | null
}
```

**Routing Rules**:

| Pattern | Destination | Purpose |
|---------|-------------|---------|
| `/api/(.*)` | `/api/index.ts` | Route API requests to backend serverless |
| `/(.*)` | `/index.html` | Route all other requests to frontend |

### Constraints

- MUST define rewrites as array of objects
- MUST specify correct output directory for frontend builds
- MUST NOT include hardcoded environment variables
- MUST support both production and preview deployments

---

## Environment Variables Contract

### Required Variables

| Variable Name | Type | Description | Validation |
|----------------|------|-------------|--------------|
| `DATABASE_URL` | string | PostgreSQL connection string | Must be valid connection URL |
| `REDIS_URL` | string | Redis connection string | Must be valid connection URL |
| `JWT_SECRET` | string | JWT signing secret | Minimum 32 characters |
| `CORS_ORIGIN` | string | Allowed CORS origins | Must be valid URL or `*` |

### Optional Variables

| Variable Name | Type | Description | Default |
|----------------|------|-------------|---------|
| `NODE_ENV` | string | Environment identifier | `production` |

### Constraints

- MUST be configured in Vercel Dashboard (not in code)
- MUST NOT be committed to repository
- MUST be injected at build time and runtime
- Secrets must have restricted access in Vercel

---

## Build Output Contract

### Frontend Build

**Location**: `frontend/dist/`

**Contents**:
- Static HTML entry (`index.html`)
- JavaScript bundles (Vite output)
- CSS assets (Tailwind compiled)
- Static assets (images, fonts)

**Requirements**:
- MUST be optimized for production
- MUST include Inter font assets from Google Fonts
- MUST contain no source maps in production

### Backend Build

**Location**: `backend/` (serverless functions)

**Contents**:
- TypeScript compiled JavaScript (serverless entry)
- Prisma client (generated during build)
- Node.js dependencies (installed during build)

**Requirements**:
- MUST be compatible with Vercel Node.js runtime
- MUST include all required dependencies
- MUST have generated Prisma client

---

## Performance Contract

### Deployment Metrics

| Metric | Target | Measurement |
|----------|--------|-------------|
| Build Time | < 3 minutes | Vercel build logs |
| Deployment Time | < 2 minutes | Time from git push to live |
| Cold Start Time | < 500ms | First request to serverless function |
| Warm Start Time | < 100ms | Subsequent requests |
| API Response Time | < 200ms (p95) | Backend endpoint responses |
| Page Load Time | < 1s | Frontend initial render |

### Availability Contract

| Metric | Target | SLA |
|----------|--------|------|
| Uptime | 99.9% | Monthly average |
| Error Rate | < 0.1% | Of all requests |
| Build Success Rate | > 99% | Of all deployments |

---

## Security Contract

### Middleware Preservation

The serverless entry point MUST preserve all security middleware from the Fastify app:

| Middleware | Purpose | Must Be Enabled |
|------------|---------|-----------------|
| Helmet | Secure HTTP headers | ✓ YES |
| Rate Limiting | Prevent abuse | ✓ YES |
| CORS | Cross-origin requests | ✓ YES |
| JWT Validation | Authentication | ✓ YES |
| Error Handler | Consistent errors | ✓ YES |

### Headers Contract

All responses MUST include:

| Header | Value | Source |
|---------|-------|--------|
| `X-Content-Type-Options` | `nosniff` | Helmet |
| `X-Frame-Options` | `DENY` | Helmet |
| `X-XSS-Protection` | `1; mode=block` | Helmet |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | Helmet |
| `Content-Security-Policy` | Defined by Helmet | Helmet |
| `Access-Control-Allow-Origin` | Value from CORS_ORIGIN | CORS middleware |
| `RateLimit-Limit` | Current limit value | Rate limiting |

---

## Compliance Contract

### Type Safety

- All serverless code MUST use TypeScript
- No `any` types allowed in production code
- All request/response objects MUST be typed

### Error Handling

- All errors MUST be logged with context
- Internal errors MUST NOT be exposed to clients
- Serverless functions MUST return appropriate HTTP status codes:
  - 400: Bad request (validation errors)
  - 401: Unauthorized (missing/invalid token)
  - 403: Forbidden (insufficient permissions)
  - 404: Not found (resource missing)
  - 500: Internal server error (unexpected failures)

### Observability

- All serverless invocations MUST be logged
- Logs MUST include: timestamp, requestId, statusCode, duration
- Slow requests (> 1s) MUST be logged at WARN level
- Errors MUST be logged at ERROR level

---

## Testing Requirements

### Unit Tests

Serverless entry point MUST have tests for:
- Request routing to Fastify
- Response handling from Fastify
- Error propagation
- Environment variable injection

### Integration Tests

Deployment process MUST test:
- Vercel configuration validity
- Rewrite rules correctness
- Environment variable injection
- Database connectivity
- API endpoint accessibility

---

## Notes

- This contract assumes Vercel serverless functions with Node.js runtime
- Fastify app instance is imported, not instantiated twice
- All middleware is preserved from the original application
- Error handling is delegated to Fastify's error handler
