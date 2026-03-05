<!--
SYNC IMPACT REPORT
==================
Version change: [TEMPLATE] → 1.0.0
Bump type: MINOR (initial population — all principles and sections defined for the first time)

Modified principles:
  [PRINCIPLE_1_NAME] → I. Clean Layered Architecture (new)
  [PRINCIPLE_2_NAME] → II. Type-Safety Across the Stack (new)
  [PRINCIPLE_3_NAME] → III. Security by Default (new)
  [PRINCIPLE_4_NAME] → IV. Observability & Error Handling (new)
  [PRINCIPLE_5_NAME] → V. Localization-First (new)

Added sections:
  - Tech Stack Constraints (replaces [SECTION_2_NAME])
  - Development Workflow (replaces [SECTION_3_NAME])
  - Governance (populated)

Removed sections: none

Templates checked:
  .specify/templates/plan-template.md          ✅ Compatible — "Constitution Check" gate aligns with all 5 principles
  .specify/templates/spec-template.md          ✅ Compatible — mandatory sections (User Stories, Requirements, Success Criteria) align with principle II & V
  .specify/templates/tasks-template.md         ✅ Compatible — phase structure supports principle I (layer-based tasks) and IV (error handling tasks)
  .specify/templates/checklist-template.md     ✅ Compatible — category-based structure supports all principles
  .specify/templates/agent-file-template.md    ✅ Compatible — no conflicts

Deferred TODOs: none
-->

# Wallpaper Studio Constitution

## Core Principles

### I. Clean Layered Architecture

Every module in this project MUST follow strict layer separation:
**Routes → Controllers → Services → Repositories → Database**.

- Controllers MUST NOT contain business logic; they handle only request/response mapping.
- Services MUST NOT import from routes or controllers.
- Repositories MUST be the sole layer that communicates with the database (via Prisma).
- Cross-layer imports (e.g., a Service importing a Controller) are FORBIDDEN.
- Each backend module (e.g., `users/`, `media/`, `auth/`) MUST be self-contained:
  its routes, controller, service, repository, schema, and types live together under
  `src/modules/<name>/`.
- Frontend features follow the same discipline under `src/features/<name>/` with
  `components/`, `hooks/`, `api/`, and `store/` sub-folders.

**Rationale**: Enforces testability, replaceability, and onboarding clarity. Violating
layer boundaries creates implicit coupling that becomes unmanageable at enterprise scale.

### II. Type-Safety Across the Stack

TypeScript MUST be used for all source files on both the backend and the frontend.
The `any` type is FORBIDDEN in production code; use `unknown` with type guards instead.

- All API request/response shapes MUST be validated at runtime with **Zod** schemas.
- Zod schemas MUST be the single source of truth for TypeScript types (use `z.infer<>`).
- The same Zod schema package MUST be shared or mirrored between backend and frontend
  to prevent drift between what the API sends and what the UI expects.
- ORM models (Prisma) MUST be the authoritative definition for database entity types;
  do not redefine entity fields manually elsewhere.

**Rationale**: Runtime type guarantees prevent entire classes of production bugs.
Type sharing between layers eliminates the most common source of frontend/backend
contract mismatch.

### III. Security by Default

Security MUST be designed in at every layer — never retrofitted.

**Backend MUST**:
- Apply `helmet` middleware for secure HTTP headers on every server instance.
- Enforce rate-limiting on all public endpoints via `express-rate-limit` backed by Redis.
- Store passwords exclusively as bcrypt hashes (cost factor >= 12 in production).
- Issue short-lived Access Tokens (<=15 minutes) and long-lived Refresh Tokens (<=7 days)
  stored exclusively in `httpOnly; Secure; SameSite=Strict` cookies.
- Rotate Refresh Tokens on every use (token rotation MUST be enabled).
- Restrict CORS to an explicit allowlist; wildcard `*` origins are FORBIDDEN in production.
- Implement Role-Based Access Control (RBAC): every endpoint MUST declare its required
  role/permission; unauthenticated or unauthorized requests MUST receive 401/403.
- Sanitize all user-supplied input before persistence; SQL injection via raw queries
  is FORBIDDEN — use Prisma parameterized queries exclusively.

**Frontend MUST**:
- Never store Access Tokens in `localStorage` or `sessionStorage`.
- Sanitize any HTML rendered via `dangerouslySetInnerHTML` with DOMPurify.
- Implement route guards that verify authentication and role before rendering any
  protected page.
- Automatically log out users when Refresh Token expiry is detected.

**Rationale**: Enterprise dashboards handle sensitive organizational data. Security
failures in this domain carry regulatory and reputational consequences that cannot
be patched after the fact.

### IV. Observability & Error Handling

Every error MUST be handled, logged with context, and surfaced appropriately.

**Backend MUST**:
- Use a centralized `errorHandler` Express/Fastify middleware as the last middleware
  registered; no module catches errors silently.
- Define a typed `AppError` class (with `statusCode`, `code`, `isOperational`) for
  all domain errors; unhandled rejections and uncaught exceptions MUST be logged and
  cause a graceful shutdown.
- Use structured logging (Pino or Winston) with `level`, `timestamp`, `requestId`,
  `userId` (when authenticated), and `module` fields on every log entry.
- Log at `warn` or `error` level for all 4xx and 5xx responses respectively.
- Never expose internal stack traces or raw database errors to API consumers in
  production; return a sanitized `{ status, code, message }` envelope only.

**Frontend MUST**:
- Wrap the application root in a React `ErrorBoundary` component.
- Configure TanStack Query's `defaultOptions.queries.onError` and
  `defaultOptions.mutations.onError` to display user-facing toast notifications.
- Surface validation errors inline (per-field) rather than in generic alerts.

**Rationale**: Silent failures are more dangerous than loud ones. Consistent error
envelopes allow frontend code to handle errors generically without special-casing.

### V. Localization-First

Arabic and English MUST be first-class citizens from day one — not an afterthought.

- All user-visible strings MUST be externalized into locale files under
  `src/shared/i18n/locales/{ar,en}/<namespace>.json`; hardcoded UI strings are FORBIDDEN.
- `react-i18next` with `i18next-http-backend` is the ONLY approved i18n library.
- RTL layout MUST be applied dynamically: switching to Arabic MUST set
  `document.documentElement.dir = 'rtl'` and the corresponding Tailwind `dir` attribute.
- The language preference MUST be persisted (localStorage or user profile) and
  restored on next session.
- Date, number, and currency formatting MUST use the `Intl` browser API with the
  active locale rather than manual formatting.
- Any new UI component MUST be verified in both LTR (English) and RTL (Arabic) layouts
  before being marked complete.

**Rationale**: The primary user base includes Arabic-speaking users. Retrofitting RTL
after the fact requires rewriting layout logic across the entire application — prohibitively
expensive at scale.

## Tech Stack Constraints

The following technologies are APPROVED for this project. Introducing alternatives
requires a constitution amendment.

| Layer | Approved Choice | Notes |
|---|---|---|
| Language | TypeScript 5+ | Both backend and frontend |
| Backend Runtime | Node.js 20 LTS | |
| Backend Framework | Fastify or NestJS | Fastify preferred for performance |
| ORM | Prisma | No raw SQL outside migrations |
| Validation | Zod | Shared schemas across layers |
| Primary Database | PostgreSQL 15+ | ACID, JSON support |
| Cache / Queue | Redis 7+ | Sessions, rate-limit, BullMQ queues |
| Frontend Framework | React 18 | Concurrent features enabled |
| Build Tool | Vite | No Create React App |
| UI Library | Shadcn/ui + Tailwind CSS | Radix UI primitives underneath |
| Server State | TanStack Query v5 | All API data fetching |
| Client State | Zustand | UI-only state (sidebar, theme) |
| Routing | TanStack Router | Type-safe routing |
| Forms | React Hook Form + Zod resolver | |
| HTTP Client | Axios (single instance with interceptors) | |
| i18n | react-i18next | Arabic + English |
| Auth | JWT (Access + Refresh) + Passport.js | |
| Security | Helmet, express-rate-limit, bcrypt | |
| Logging | Pino (backend) | |
| Testing (backend) | Jest + Supertest | |
| Testing (frontend) | Vitest + React Testing Library | |

Unlisted technologies MUST NOT be introduced without amending this section and
incrementing the constitution version.

## Development Workflow

**Branching**: All features MUST be developed on branches named `###-feature-name`
where `###` is the feature/issue number.

**Pull Requests**:
- Every PR MUST include passing tests for any changed service or hook.
- Every PR MUST pass ESLint and TypeScript compilation with zero errors.
- At least one peer review is REQUIRED before merging to `main`.

**Quality Gates** (enforced via Husky pre-commit hooks):
- `eslint --max-warnings 0` — no warnings allowed
- `tsc --noEmit` — type checking MUST pass
- `prettier --check` — formatting MUST conform

**Environment Configuration**: All secrets and environment-specific values MUST
be provided via environment variables (`.env` files). Secrets MUST NEVER be
committed to the repository.

**CI/CD**: GitHub Actions pipelines MUST run lint, type-check, and tests on every
PR before merge is permitted.

## Governance

This constitution supersedes all other practices, README guidelines, and verbal
agreements. When a conflict arises between this document and any other artifact,
this constitution takes precedence.

**Amendment Procedure**:
1. Open a PR proposing changes to this file.
2. State the version bump type (MAJOR / MINOR / PATCH) and rationale.
3. Update `LAST_AMENDED_DATE` and `CONSTITUTION_VERSION`.
4. Propagate changes to all affected templates (see Sync Impact Report format above).
5. Require at least one peer approval before merging.

**Versioning Policy**:
- MAJOR: Backward-incompatible change — principle removed, redefined, or governance
  restructured in a way that invalidates prior compliance.
- MINOR: New principle or section added, or materially expanded guidance.
- PATCH: Clarifications, wording, typo fixes, non-semantic refinements.

**Compliance Review**: At the start of every new feature (`/speckit.plan`), the
"Constitution Check" gate in `plan.md` MUST be completed before Phase 0 research
proceeds. Any violation MUST be justified in the Complexity Tracking table of the plan.

**Version**: 1.0.0 | **Ratified**: 2026-03-05 | **Last Amended**: 2026-03-05
