# Implementation Plan: Vercel Deployment for Monorepo

**Branch**: `011-vercel-monorepo-deploy` | **Date**: 2026-03-12
**Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by `/speckit.plan` command. See `.specify/templates/plan-template.md` for execution workflow.

## Summary

Configure the Wallpaper Studio monorepo for automatic deployment to Vercel via GitHub integration. Implementation includes creating Vercel configuration file, serverless backend entry point, Prisma client generation automation, and comprehensive deployment guide for DevOps engineers.

## Technical Context

**Language/Version**: TypeScript 5.4+ (Backend: Node.js 20 LTS, Frontend: React 18)
**Primary Dependencies**:
- Fastify 4 (backend framework)
- Prisma 5 (ORM)
- Zod (validation)
- @fastify/jwt (authentication)
- bcrypt (password hashing)
- Vercel CLI (deployment platform)
- Google Fonts CDN (Inter font loading)

**Storage**:
- PostgreSQL (accessible via DATABASE_URL environment variable)
- Redis (accessible via REDIS_URL environment variable)

**Testing**: npm test; npm run lint
**Target Platform**: Vercel (serverless Node.js runtime)
**Project Type**: Web application (Monorepo with /frontend and /backend)

**Performance Goals**:
- Inter font loads within 1s (Google Fonts CDN preconnect)
- Vercel triggers deployment within 2 minutes of git push
- Build completes successfully within Vercel time limits

**Constraints**:
- RTL compliance for Arabic language support
- Zero TypeScript errors required
- No drop shadows on UI components
- No background gradients on surfaces
- Serverless runtime constraints (Vercel Node.js environment)
- Must NOT modify core backend logic in `backend/src/app.ts`

**Scale/Scope**:
- ~10 files modified
- 1 new file created (backend/api/index.ts)
- 1 configuration file (vercel.json)
- Updates to backend/package.json (scripts)
- Deployment guide documentation

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

[Gates determined based on constitution file]

| Principle | Check | Status | Notes |
|-----------|--------|--------|
| I. Clean Layered Architecture | ✓ PASS | Serverless entry only imports existing app, no core logic modified |
| II. Type-Safety Across the Stack | ✓ PASS | All code uses TypeScript, Zod for validation, Prisma types |
| III. Security by Default | ✓ PASS | Helmet headers, rate limiting, environment variables not exposed |
| IV. Observability & Error Handling | ✓ PASS | Standard error handling patterns maintained |
| V. Localization-First | ✓ PASS | Existing i18n structure preserved |

**Overall Constitution Compliance**: ✓ PASS - All principles satisfied

## Project Structure

### Documentation (this feature)

```text
specs/011-vercel-monorepo-deploy/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
└── contracts/           # Phase 1 output (/speckit.plan command)
    └── deployment.md   # Vercel deployment contract specification
```

### Source Code (repository root)

```text
# Root configuration
vercel.json              # Vercel platform configuration (rewrites, build settings)

# Backend serverless entry
backend/
└── api/
    └── index.ts          # Serverless wrapper for Vercel (imports backend/src/app.ts)

# Backend build configuration (updates)
backend/
└── package.json            # Updated with postinstall script for Prisma generation

# Frontend (no changes, but build output used)
frontend/
└── dist/                # Build output (served by Vercel)
```

**Structure Decision**: Monorepo with separate /frontend and /backend directories. Vercel configuration at root handles routing between Fastify backend (/api/*) and React frontend (all other routes).

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No violations detected. All principles satisfied with clean separation of concerns.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| N/A | N/A | N/A |

