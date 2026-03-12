# Data Model: Vercel Deployment for Monorepo

**Branch**: `011-vercel-monorepo-deploy`
**Date**: 2026-03-12

---

## Overview

This is a DevOps/deployment configuration feature. The data model focuses on deployment artifacts, configuration entities, and environment variables required for Vercel platform integration.

---

## Key Entities

### VercelConfiguration

**Purpose**: Root-level configuration file that defines deployment behavior for monorepo

**Attributes**:
- `rewrites`: Array of routing rules to direct API requests to backend
- `buildCommand`: Command to execute for building frontend
- `outputDirectory`: Directory containing built frontend assets
- `functions`: Configuration for serverless function deployment
- `framework`: Detected framework for optimized deployment

**Relationships**:
- References `backend/api/index.ts` (serverless entry point)
- References `frontend/dist` (build output)

**Validation Rules**:
- Must be valid JSON format
- Rewrite patterns must be valid regex
- Paths must be relative to repository root

---

### ServerlessEntryPoint

**Purpose**: Bridge file that adapts Fastify app for Vercel's Node.js serverless runtime

**Attributes**:
- `sourcePath`: Path to Fastify app instance (`backend/src/app.ts`)
- `exportType`: Default export for Vercel serverless handler
- `middleware`: Preserved (Helmet, rate limiting, CORS, error handling)
- `routes`: All API routes from Fastify app

**Relationships**:
- Imports `app` from `backend/src/app.ts`
- Exported to Vercel serverless runtime
- Depends on `Prisma Client` (generated during build)

**Validation Rules**:
- Must not modify core application logic
- Must preserve all existing middleware
- Must use TypeScript with proper typing

---

### EnvironmentVariable

**Purpose**: Runtime configuration values injected by Vercel platform

**Attributes**:
- `name`: Variable name (e.g., DATABASE_URL)
- `value`: Secret or configuration value
- `environment`: Target environment (Production, Preview, Development)
- `sensitive`: Boolean indicating if value is a secret

**Types**:

#### Database Variables
- `DATABASE_URL`: PostgreSQL connection string (Required)
- `REDIS_URL`: Redis connection string (Required)

#### Authentication Variables
- `JWT_SECRET`: Secret for JWT token signing (Required)

#### Security Variables
- `CORS_ORIGIN`: Allowed cross-origin request origins (Required)

**Validation Rules**:
- Database and Redis URLs must be valid connection strings
- JWT_SECRET must be cryptographically secure (minimum 32 characters)
- CORS_ORIGIN must be valid URL or wildcard pattern

**Lifecycle States**:
1. **Created**: Variable added to Vercel Dashboard
2. **Configured**: Variable assigned to specific environment(s)
3. **Injected**: Variable available to application at runtime
4. **Rotated**: Secret value changed (requires re-deployment)

---

### PrismaClient

**Purpose**: Generated database client for type-safe database access

**Attributes**:
- `schemaPath`: Path to Prisma schema (`backend/prisma/schema.prisma`)
- `clientPath`: Generated output directory (`backend/node_modules/.prisma/client`)
- `generationTimestamp`: When client was last generated
- `schemaVersion`: Version of Prisma schema used for generation

**Relationships**:
- Generated from `backend/prisma/schema.prisma`
- Imported by `backend/src/app.ts`
- Imported by serverless entry point `backend/api/index.ts`

**Validation Rules**:
- Schema must be valid Prisma DSL
- Generation must complete without errors
- Client types must match current schema version

**Lifecycle States**:
1. **Generated**: `npx prisma generate` completes successfully
2. **Cached**: Previous client used from node_modules
3. **Outdated**: Schema changed but client not regenerated (build will fail)

---

### DeploymentConfiguration

**Purpose**: Vercel Dashboard settings for building and deploying monorepo

**Attributes**:
- `rootDirectory`: Repository root for Vercel project
- `frameworkPreset`: Framework detection override (None = auto-detect)
- `buildCommand`: Command to execute for building application
- `outputDirectory`: Directory containing build artifacts
- `installCommand`: Command to install dependencies
- `nodeVersion`: Node.js version for serverless runtime

**Types**:

#### Frontend Configuration
- `rootDirectory`: `/` (repository root)
- `buildCommand`: `cd frontend && npm run build`
- `outputDirectory`: `frontend/dist`

#### Backend Configuration
- `rootDirectory`: `/` (repository root)
- `buildCommand`: N/A (serverless functions built automatically)
- `outputDirectory`: N/A (handled by Vercel)

**Validation Rules**:
- Commands must be executable in Vercel build environment
- Output directories must exist after build
- Node version must be compatible with Vercel runtime

**Relationships**:
- Configured in Vercel Dashboard
- References `vercel.json` (rewrites, build settings)
- Deploys from GitHub repository

---

## Data Flow

### Build Process

```
Git Push → Vercel Webhook → Build Trigger
     ↓
npm install → postinstall script → Prisma generate
     ↓
npm run build → Frontend build → frontend/dist
     ↓
Vercel Deployment → Serverless functions deployed
     ↓
Environment Variables Injected → Application running
```

### Request Flow

```
User Request → Vercel Edge Network → vercel.json (rewrites)
     ↓
/api/* → backend/api/index.ts → Fastify app → Prisma → Database
     ↓
/* → frontend/dist → React Application
```

---

## Schema Definitions

### TypeScript Types

```typescript
// Vercel configuration structure
interface VercelConfig {
  rewrites: RewriteRule[]
  buildCommand?: string
  outputDirectory?: string
  functions?: FunctionConfig
}

interface RewriteRule {
  source: string
  destination: string
}

// Environment variable metadata
interface EnvironmentVariable {
  name: string
  value: string
  environment: 'Production' | 'Preview' | 'Development'
  sensitive: boolean
}

// Serverless entry point export
type ServerlessHandler = (req: VercelRequest, res: VercelResponse) => Promise<void>

// Prisma client metadata
interface PrismaClientMetadata {
  schemaPath: string
  clientPath: string
  generationTimestamp: Date
  schemaVersion: string
}
```

---

## Validation Rules

### Vercel Configuration Validation

- `vercel.json` must be valid JSON
- Rewrite source patterns must be valid regex
- Rewrite destinations must exist and be accessible
- Build commands must reference correct relative paths

### Environment Variable Validation

- `DATABASE_URL` must follow PostgreSQL connection string format
- `REDIS_URL` must follow Redis connection string format
- `JWT_SECRET` must be at least 32 characters
- `CORS_ORIGIN` must be valid URL or `*` (wildcard)

### Serverless Entry Point Validation

- Must export a function accepting Vercel request/response objects
- Must import Fastify app without modification
- Must preserve all middleware from original app
- TypeScript must compile without errors

---

## Constraints

### Technical Constraints

- Serverless entry point must NOT modify core backend logic
- Frontend build output must be in `frontend/dist`
- Prisma client must be generated during build, not manually
- Environment variables must NOT be committed to repository

### Security Constraints

- Secrets must be managed in Vercel Dashboard
- Environment variables must NOT be exposed in client-side code
- Serverless functions must preserve security middleware
- CORS must be restricted to specific origins (no wildcards in production)

### Performance Constraints

- Prisma generation must complete within Vercel build timeout
- Frontend build must complete within Vercel build timeout
- Deployment must trigger within 2 minutes of git push

---

## Notes

- Vercel configuration file is declarative - no imperative scripts needed
- Serverless functions are stateless - each request is isolated
- Environment variables are injected at build time, not runtime
- Prisma client generation is a one-time build step, not runtime operation
