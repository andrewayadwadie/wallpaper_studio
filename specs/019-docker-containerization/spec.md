# Feature Specification: Docker Containerization for Bunny Magic Containers

**Feature Branch**: `019-docker-containerization`
**Created**: 2026-07-14
**Status**: Draft
**Input**: User description: "containerize whole project in docker file to upload it to bunny magic container plan"

## Clarifications

### Session 2026-07-14

- Q: Container topology — single image serving both UI and API, two separate images/apps, or two images behind a proxy? → A: Single image. The API process serves the built dashboard assets at `/` and the API at `/api/v1` from one exposed port; the dashboard calls the API on the same origin via a relative path, so there is no cross-origin traffic between UI and API and only one hostname to deploy.
- Q: Who applies database schema migrations, and when? → A: The container itself, on every boot. Its startup sequence applies the committed migration history against the target database and only then binds the HTTP port. Concurrent replicas are serialized by the migration tool's database-level lock, so exactly one applies changes and the rest wait and proceed. No external migration job or operator step is part of a normal deploy.
- Q: Where is the published image hosted? → A: GitHub Container Registry (`ghcr.io`), private repository, with pull credentials supplied to the deployment platform. Each image is tagged with its source commit identifier, plus a moving tag for the current release.
- Q: Which CPU architecture does the published image target? → A: 64-bit x86 (`linux/amd64`) only, matching the host platform's fleet. No multi-architecture manifest is produced.
- Q: How is the first admin account created against the hosted database? → A: The operator runs the same published image as a one-off container whose entrypoint is the existing admin-creation script, pointed at the hosted database. No shell access into a running replica, no admin password in the platform's environment variables, no host toolchain, and no new startup code path. This means the admin-creation script must be runnable from the production image without any development-only dependency.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Build one deployable image of the whole product (Priority: P1)

An operator runs a single documented build command at the repository root and receives one self-contained container image that includes both the management dashboard UI and the API. Running that image locally, with only external service credentials supplied as environment variables, produces a working product: the operator opens the container's URL in a browser, logs in as an admin, and uses the dashboard exactly as they do today in local development.

**Why this priority**: Without a single buildable, runnable image there is nothing to upload anywhere. This story alone delivers a portable artifact that can be handed to any container host, which is the entire point of the request.

**Independent Test**: On a clean machine with only a container runtime installed (no Node.js, no source-level setup), build the image from the repository and run it with the required environment variables pointing at reachable database, cache, and object-storage services. Then confirm the dashboard loads, admin login succeeds, and a wallpaper list request returns data.

**Acceptance Scenarios**:

1. **Given** a clean checkout of the repository on a machine with only a container runtime, **When** the operator runs the documented build command, **Then** the build completes without requiring any host-installed language runtime or manual dependency installation, and produces a tagged image.
2. **Given** the built image and a set of valid environment variables for the database, cache, and object storage, **When** the operator starts the container, **Then** the container reports itself healthy and serves both the dashboard UI and the API from its exposed port.
3. **Given** a running container, **When** an admin opens the container URL, logs in, and browses wallpapers, categories, and apps, **Then** every dashboard screen behaves the same as in local development, including image thumbnails loading from object storage.
4. **Given** the container is started without one of the mandatory environment variables, **When** it boots, **Then** it fails fast with a clear log message naming the missing variable, rather than starting in a broken state.

---

### User Story 2 - Deploy the image to Bunny Magic Containers (Priority: P2)

An operator publishes the built image to a container registry, creates a Magic Containers application on Bunny, points it at the published image, supplies the required environment variables and secrets, and the application comes online at a Bunny-provided public hostname serving real traffic.

**Why this priority**: This is the stated destination for the artifact. It depends on Story 1 but adds the host-specific constraints (stateless filesystem, single exposed HTTP port, externally hosted database and cache, platform health checks, autoscaling to multiple replicas) that the image must satisfy to run there at all.

**Independent Test**: Push the image to the registry, create the Magic Containers application from the documented settings, and confirm the public hostname serves the dashboard, admin login works, and an image upload persists and remains retrievable after the platform restarts or rescales the container.

**Acceptance Scenarios**:

1. **Given** a published image and a documented list of required environment variables, **When** the operator follows the deployment runbook, **Then** the Magic Containers application reaches a running state without manual edits inside the container.
2. **Given** the deployed application, **When** the platform probes its health endpoint, **Then** the endpoint reports healthy only once the API is actually able to reach the database and cache.
3. **Given** the platform scales the application to more than one replica, **When** a user logs in against one replica and their next request is served by a different replica, **Then** the session remains valid and the user is not signed out.
4. **Given** a replica is destroyed and replaced by the platform, **When** the operator revisits previously uploaded images, **Then** those images are still served correctly, because no user content depends on the container's own filesystem.
5. **Given** the deployed application, **When** the dashboard in the browser calls the API, **Then** the calls succeed with correct cross-origin and secure-cookie behavior over HTTPS on the Bunny hostname.

---

### User Story 3 - Reproduce the full stack locally with one command (Priority: P3)

A developer joining the project runs a single command at the repository root and gets the entire stack — application, database, and cache — running locally, with the database schema applied and an admin account seeded, without hand-installing PostgreSQL or Redis or juggling port conflicts.

**Why this priority**: Valuable for onboarding and for validating the image before deploying, but the product can ship to Bunny without it. It is also the natural way to prove Story 1's image behaves correctly against real dependencies.

**Independent Test**: On a machine with no PostgreSQL or Redis installed, run the documented single command and confirm the dashboard is reachable, the schema exists, and the seeded admin can log in.

**Acceptance Scenarios**:

1. **Given** a clean checkout and a container runtime, **When** the developer runs the documented local stack command, **Then** application, database, and cache all start and the application waits for its dependencies to be ready before serving traffic.
2. **Given** the local stack is running for the first time, **When** it finishes starting, **Then** the database schema is applied and an admin account exists, so the developer can log in immediately.
3. **Given** the developer stops and restarts the local stack, **When** it comes back up, **Then** previously created data is still present.

---

### Edge Cases

- **Missing or malformed configuration**: Container starts with an absent, empty, or invalid required setting (database URL, cache URL, signing secrets, allowed origins). It must refuse to serve traffic and log precisely which setting is at fault.
- **Dependencies not yet reachable at boot**: Database or cache is briefly unreachable when the container starts (common during platform rollouts). The container must not crash-loop indefinitely without explanation; it must retry for a bounded period and report unhealthy so the platform can act.
- **Schema behind the code**: A newly deployed image expects a schema version newer than the one in the database. Deployment must reconcile the schema before serving traffic, and must not silently serve requests against an outdated schema.
- **Concurrent replicas starting at once**: Several replicas boot simultaneously and each attempts to reconcile the schema. Exactly one must apply changes; the others must not corrupt the database or fail their startup because of the race.
- **Rollback after a schema change**: An image is rolled back to the previous version after its migrations already ran. Migrations are forward-only, so the older image runs against a newer schema. The runbook must state that schema changes have to stay backward-compatible with the immediately previous image for a rollback to be safe, and must say what to do when they are not.
- **Failed migration on boot**: The migration step errors (bad migration, insufficient database privileges). The container must fail the rollout loudly rather than serve traffic against a half-migrated or stale schema.
- **Ephemeral filesystem**: The platform destroys the container's local disk on every restart. Any user-uploaded content written to the container's own disk would be silently lost — uploads must never depend on it.
- **Rate limiting and lockout across replicas**: Login throttling and account lockout counters must behave consistently regardless of which replica serves each attempt.
- **Cold start**: The platform starts a brand-new replica under load; it must become healthy quickly enough that requests are not dropped for an extended window.
- **Image size and build cost**: Development-only dependencies, source files, secrets, and local environment files must not be present in the published image.
- **Environment-specific API address**: The dashboard bundle must reach the correct API address on Bunny without producing a different image per environment.

## Requirements *(mandatory)*

### Functional Requirements

#### Image and build

- **FR-001**: The repository MUST provide a container build definition that produces a single image containing both the dashboard UI and the API, buildable from a clean checkout with no host toolchain beyond a container runtime.
- **FR-002**: The published image MUST exclude development-only dependencies, source and build tooling not needed at runtime, test artifacts, local environment files, and any credential material.
- **FR-003**: The image MUST run the application as a non-root user.
- **FR-004**: The build MUST be reproducible from a pinned base image and pinned dependency lockfiles, so that rebuilding the same commit yields a functionally identical image.
- **FR-005**: The image MUST target 64-bit x86 (`linux/amd64`), the architecture the host platform runs. No other architecture is published. The runbook MUST state this, and MUST tell operators on ARM workstations how to produce an x86 image so they do not publish an image the host cannot run.
- **FR-006**: Files not needed by the build MUST be excluded from the build context so build times and image size stay bounded.

#### Runtime behavior

- **FR-007**: The container MUST expose exactly one HTTP port for all inbound traffic, serving the dashboard UI and the API from that single port.
- **FR-008**: The container MUST read the port it listens on from configuration supplied by the host, defaulting to the project's standard port when unset.
- **FR-009**: The container MUST take every environment-varying setting (database address, cache address, signing secrets, allowed origins, object-storage credentials, third-party API keys, password-hashing cost) from environment variables at start time, with no environment-specific value baked into the image.
- **FR-010**: The container MUST validate all mandatory settings at startup and exit with a non-zero status and a clear message naming any missing or invalid setting.
- **FR-011**: The dashboard UI served by the container MUST reach the API on the same origin it was loaded from, using a relative path, so that one image works in every environment with no environment-specific API address baked in and no cross-origin request between the UI and the API.
- **FR-012**: The container MUST expose a health endpoint that reports healthy only when the API can reach both the database and the cache, and MUST expose a separate readiness signal the platform can probe during startup.
- **FR-013**: The container MUST tolerate its dependencies being briefly unavailable at boot by retrying for a bounded period before failing, rather than exiting instantly.
- **FR-014**: The container MUST shut down gracefully on the platform's stop signal, finishing in-flight requests within a bounded grace period and closing database and cache connections.
- **FR-015**: The container MUST write structured logs to standard output/standard error only, never to files inside the container.

#### Statelessness and scaling

- **FR-016**: The application MUST hold no user-visible state on the container filesystem. All uploaded media MUST be stored in external object storage and all sessions, refresh-token records, rate-limit counters, and lockout counters MUST live in the shared database or shared cache.
- **FR-017**: Any number of replicas of the image MUST be able to run concurrently against the same database and cache, with a user's session, rate limits, and lockout state behaving identically regardless of which replica serves a request.
- **FR-018**: The deployment MUST reject or disable the local-filesystem storage mode in the hosted environment, since that mode would silently lose user uploads.

#### Schema and data

- **FR-019**: The container's own startup sequence MUST bring the database schema up to the version the image expects, using the pre-generated migration history, and MUST complete that step before the container accepts any HTTP traffic. It MUST NOT use any interactive or schema-inferring path, and a normal deploy MUST NOT require the operator to run a separate migration step.
- **FR-020**: Startup schema reconciliation MUST be safe when multiple replicas boot at the same time: the replicas MUST be serialized by a database-level lock so that exactly one applies pending changes while the others wait and then proceed, with no error, no duplicate application, and no corruption.
- **FR-020a**: If schema reconciliation fails at startup, the container MUST NOT begin serving traffic; it MUST exit non-zero with the failure logged, so the platform surfaces a failed rollout instead of running an image against a schema it does not expect.
- **FR-021**: An operator MUST be able to create the first admin account against a hosted database by running the published image as a one-off container with the admin-creation script as its entrypoint, supplying the database address as an environment variable. This MUST require no shell access into a running replica, no admin credentials held in the platform's environment configuration, and no language toolchain on the operator's machine. The runbook MUST give the exact command.
- **FR-021a**: The admin-creation script MUST be executable from the production image using only the runtime dependencies that image already ships (see FR-002), rather than requiring a development-only execution toolchain.

#### Deployment to the host

- **FR-022**: The repository MUST include a runbook covering: building the image, publishing it to the private GitHub Container Registry repository, granting the host pull access to that private image, creating the Magic Containers application, and configuring it — including the full list of required and optional environment variables with descriptions and example values, and which ones are secrets.
- **FR-022a**: Every published image MUST carry an immutable tag identifying the exact source commit it was built from, alongside any moving tag used to mark the current release, so that any deployed version can be traced back to source and redeployed unchanged.
- **FR-023**: The runbook MUST identify the external services the operator must provision separately (managed PostgreSQL, managed Redis, object storage) because the host does not provide them, and MUST state the network reachability each requires.
- **FR-024**: The deployed application MUST work over HTTPS on the platform-provided hostname, with cookie attributes set so that browser login and silent session refresh both succeed on that hostname. Because the dashboard and the API share an origin, cross-origin configuration is required only for external API clients (such as the mobile app), not for the dashboard itself.
- **FR-025**: The runbook MUST describe how to roll out a new version and how to roll back to the previous image.

#### Local development stack

- **FR-026**: The repository MUST provide a single command that starts the application, a database, and a cache locally, applies the schema, seeds an admin account, and leaves the dashboard reachable in a browser.
- **FR-027**: The local stack MUST persist database data across restarts and MUST let the operator choose non-conflicting host ports without editing tracked files.

### Key Entities *(include if feature involves data)*

- **Container image**: The single published artifact holding the dashboard UI, the API, and their runtime dependencies. Identified by a registry name and an immutable version tag tied to a source commit.
- **Runtime configuration**: The set of environment variables the host injects at start time. Split into mandatory (database address, cache address, two signing secrets, allowed origins, storage provider and its credentials) and optional (third-party API keys, password-hashing cost, port). Secrets are never stored in the image or in tracked files.
- **External dependencies**: The database, the cache, and the object storage bucket. All live outside the container, are provisioned separately by the operator, and are shared by every replica.
- **Deployment runbook**: The written procedure and variable reference an operator follows to publish the image and bring the hosted application online.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An operator with only a container runtime installed can go from a clean checkout to a running, usable dashboard in under 15 minutes by following the runbook, with no manual editing of files inside the container.
- **SC-002**: 100% of dashboard functionality available in local development (login, wallpapers, categories, apps, AI generation, uploads, premium users) works identically in the deployed container.
- **SC-003**: A newly started container becomes ready to serve requests within 30 seconds of launch.
- **SC-004**: Running two or more replicas causes zero user-visible session losses, spurious logouts, or lost uploads over a full test pass of the dashboard.
- **SC-005**: Destroying and recreating the running container loses no user data: every previously uploaded image and every record remains present and retrievable.
- **SC-006**: The published image contains no credentials, no local environment files, and no development-only dependencies, verified by inspecting the image contents.
- **SC-007**: Starting the container with any single mandatory setting missing produces a failure whose message names that setting, in 100% of cases.
- **SC-008**: Deploying a new version and rolling back to the previous one each complete without data loss and without manual database intervention.

## Assumptions

- **A-001**: "Bunny magic container plan" refers to Bunny.net Magic Containers. The image is assumed to be pulled from a container registry, given environment variables and secrets by the platform, run as one or more stateless replicas with an ephemeral filesystem, exposed on a single HTTP port behind a platform-provided HTTPS hostname, and probed by platform health checks. If any of these platform assumptions is wrong, the affected requirements need revisiting.
- **A-002**: Bunny Magic Containers does not provide a managed PostgreSQL, Redis, or object-storage service. The operator provisions these separately and supplies their addresses and credentials as environment variables. Existing Cloudflare R2 support satisfies the object-storage need.
- **A-003**: Object storage is the storage provider in every hosted environment. The local-filesystem storage mode remains only for local development.
- **A-004**: Schema changes are applied using the migration history already committed to the repository, never by inferring the schema from the model definitions at runtime.
- **A-005**: The first admin account is created by running the published image as a one-off container with the existing admin-creation script as its entrypoint (see FR-021). The fixed-password SQL seed remains a local-development convenience only and is not used against hosted databases.
- **A-006**: No CDN, custom domain, or DNS setup is in scope. The platform-provided hostname is sufficient for acceptance.
- **A-007**: End-to-end and unit test suites continue to run outside the container in CI; containerizing the test suites is out of scope.

## Out of Scope

- Migrating away from, or removing, the existing Vercel deployment configuration.
- Custom domains, CDN configuration, or DNS changes.
- Provisioning or managing the external PostgreSQL, Redis, or object-storage services themselves.
- Any change to product features, API surface, or dashboard behavior beyond what statelessness and runtime configuration require.
- Automated CI/CD pipelines that build and publish the image on every commit.
