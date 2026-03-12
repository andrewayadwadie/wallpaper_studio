# Feature Specification: Professional Postman Collections

**Feature Branch**: `009-postman-collections`
**Created**: 2026-03-11
**Status**: Draft
**Input**: User description: "Create professional Postman collections for the backend: (1) Mobile app collection covering app data, categories, top-rated images; (2) Admin user management collection covering login, register, edit credentials, and delete user."

---

## Clarifications

### Session 2026-03-11

- Q: Should environment variables be pre-populated with default example values or require manual configuration by the developer? → A: Hard-code example values in environment file with instructions to override if needed
- Q: What password complexity requirements should be enforced for admin account creation? → A: Minimum 12 characters with uppercase, lowercase, number, and special character
- Q: How should the collection handle test data requirements for mobile app endpoints? → A: Include test data seeding scripts to populate sample apps, categories, and images
- Q: How should the API handle invalid pagination parameters (e.g., negative page, limit too high)? → A: Return 400 Bad Request with validation error message
- Q: Should the login test script capture both access and refresh tokens? → A: Capture both access and refresh tokens; include a separate refresh request example

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Mobile App Developer Browses the API (Priority: P1)

A mobile developer needs to integrate with the Wallpaper Studio backend to display wallpaper content in a mobile application. They open the Postman collection, run the pre-built requests in order, and can immediately fetch the list of apps, drill into categories, retrieve paginated images, and filter by top-rated — all with descriptive examples and response documentation.

**Why this priority**: This is the primary consumer of the API. Without clear documentation, mobile integration requires reverse-engineering the backend, slowing development.

**Independent Test**: Import the Mobile App collection into Postman. Run "Get All Apps" → pick an app ID → run "Get App Categories" → pick a category ID → run "Get Category Images" → run "Get Top Rated Images". All requests return 200 with documented response shapes.

**Acceptance Scenarios**:

1. **Given** the collection is imported, **When** the developer runs "Get All Apps", **Then** they receive a list of apps with id, name, platform, and category count.
2. **Given** an app ID is set in collection variables, **When** the developer runs "Get App Categories", **Then** they receive categories with image counts in display-order.
3. **Given** a category ID is set, **When** the developer runs "Get Category Images", **Then** they receive paginated images with thumb URLs, top-rated flags, and source labels.
4. **Given** the collection is run in sequence, **When** each request completes, **Then** a Postman test script automatically captures the returned ID into the next variable (e.g., `appId`, `categoryId`) so no manual copy-paste is needed.

---

### User Story 2 — Admin Manages System Users (Priority: P1)

A system administrator needs to manage admin user accounts: create new admin accounts, update login credentials, remove users, and refresh tokens. They use the Admin User Management Postman collection to perform these operations — each request is self-documenting with required headers, body shapes, and expected responses.

**Why this priority**: Admin user lifecycle management is a critical operational capability. Without it, the only way to add/remove admins is via direct database access.

**Independent Test**: Import the Admin User Management collection. Run "Admin Login" → capture token → run "Register New Admin" (with token) → run "Edit Admin Credentials" (with token) → run "Delete Admin" (with token) → run "Token Refresh" → run "Logout". All operations succeed and are reflected in the system.

**Acceptance Scenarios**:

1. **Given** the collection is imported, **When** the developer runs "Admin Login" with valid credentials, **Then** they receive an access token and refresh token, and the collection's `accessToken` and `refreshToken` variables are set automatically.
2. **Given** the access token is set, **When** they run "Register New Admin", **Then** a new admin account is created and the new user's ID is returned.
3. **Given** the access token is set, **When** they run "Edit Admin Credentials" with a new email or password, **Then** the admin's credentials are updated.
4. **Given** the access token is set, **When** they run "Delete Admin", **Then** the specified admin account is permanently removed.
5. **Given** no token is provided, **When** any protected request is made, **Then** the server returns 401 Unauthorized with a clear error message.
6. **Given** the access token is set, **When** they run "Token Refresh" with a valid refresh token, **Then** they receive a new access token and the `accessToken` variable is updated.
7. **Given** the access token is set, **When** they run "Logout", **Then** the refresh token is revoked and they receive a successful logout response.

---

### Edge Cases

- What if the developer uses an expired token? → The server returns 401; the collection documentation describes how to refresh the token.
- What if the admin tries to delete their own account? → The server returns 409 with "Cannot delete your own account".
- What if registration is attempted with an already-used email? → The server returns 409 with "Email already in use".
- What if page/limit query params are omitted from image requests? → Defaults apply (page=1, limit=20).
- What if an invalid UUID is passed as a path parameter? → The server returns 400 with a validation error message.
- What if invalid pagination values are provided (e.g., negative page, limit exceeds maximum)? → The server returns 400 with a validation error message indicating the valid ranges.

---

## Requirements *(mandatory)*

### Functional Requirements

**Mobile App Postman Collection**

- **FR-001**: The collection MUST contain a dedicated folder named "Mobile App" with sub-folders: "Apps", "Categories", "Images".
- **FR-002**: The "Apps" folder MUST include: GET list all apps (with platform filter query param example), GET single app by ID.
- **FR-003**: The "Categories" folder MUST include: GET list categories for an app (ordered by display order), GET category detail.
- **FR-004**: The "Images" folder MUST include: GET paginated images for a category (with page/limit params), GET filtered top-rated images for a category.
- **FR-005**: Every request MUST include a description field explaining the purpose, required path/query parameters, and the response shape.
- **FR-006**: The collection MUST define environment variables with pre-populated example values: `baseUrl` (default `http://localhost:3001`), `appId` (example UUID), `categoryId` (example UUID), `accessToken` (placeholder token).
- **FR-007**: Requests that return an ID MUST include a Postman test script that captures the first result's ID into the corresponding collection variable (e.g., captures `apps[0].id` into `appId`).
- **FR-008**: All requests that require authentication MUST use the `{{accessToken}}` variable in the Authorization header.
- **FR-009**: Example responses MUST be attached to each request showing the full response envelope shape.
- **FR-010**: A test data seeding script MUST be provided (e.g., `backend/postman/seed-test-data.sql` or equivalent) that populates the database with sample apps, categories, and images needed to run the Mobile App collection successfully.

**Admin User Management Postman Collection**

- **FR-011**: The collection MUST contain a dedicated folder named "Admin User Management" with sub-folders: "Auth", "User CRUD".
- **FR-012**: The "Auth" sub-folder MUST include: POST admin login (returns accessToken and refreshToken), POST token refresh, POST logout.
- **FR-013**: The "User CRUD" sub-folder MUST include: POST register new admin (requires admin token), PATCH edit admin credentials — email and/or password (requires token), DELETE admin by ID (requires admin token).
- **FR-014**: The login request MUST include a Postman test script that automatically saves the returned `accessToken` and `refreshToken` to the collection variables.
- **FR-015**: All CRUD operations MUST use `{{accessToken}}` Bearer token authentication.
- **FR-016**: Every request MUST include a description explaining: purpose, required headers, body schema with field types and constraints, and all possible response codes with meanings.
- **FR-017**: The collection MUST define environment variables with pre-populated example values: `baseUrl` (default `http://localhost:3001`), `accessToken` (placeholder token), `refreshToken` (placeholder token), `targetUserId` (example UUID).

**New Backend Endpoints Required**

- **FR-018**: A new `POST /api/v1/auth/register` endpoint MUST be implemented — requires admin authentication, accepts `name`, `email`, `password`; returns the created user record.
- **FR-019**: A new `PATCH /api/v1/auth/me` endpoint MUST be implemented — requires authentication, accepts optional `email` and/or `password`; updates the authenticated admin's own credentials.
- **FR-020**: A new `DELETE /api/v1/auth/users/:userId` endpoint MUST be implemented — requires admin authentication, prevents self-deletion (returns 409), permanently removes the user.
- **FR-021**: All new endpoints MUST follow the existing API envelope: `{ success, data, message }`.
- **FR-022**: All new endpoints MUST be protected by `verifyToken` middleware; register and delete MUST additionally require `verifyAdmin`.
- **FR-023**: The register endpoint MUST validate password complexity: minimum 12 characters, at least one uppercase letter, one lowercase letter, one number, and one special character; returns 400 with validation error if requirements not met.

### Key Entities

- **Postman Collection**: A structured JSON file importable into the Postman API client. Contains folders, requests, variables, test scripts, and example responses.
- **Collection Variable**: A named placeholder (`{{variableName}}`) used across requests in the collection to avoid hard-coding IDs or tokens.
- **Admin User**: A system account with admin role. Attributes: id, name, email, role, createdAt. Passwords are never returned in responses.

## Assumptions

- The mobile app collection documents existing READ-ONLY endpoints only — no mutation operations are exposed to the mobile client directly.
- Top-rated image filtering is a query parameter (`?isTopRated=true`) on the existing category images endpoint, not a separate endpoint.
- The "register" endpoint creates admin accounts only (not public user registration) — it requires an existing admin token.
- "Edit credentials" applies to the authenticated user's own account (`PATCH /auth/me`), not arbitrary users.
- The existing `verifyAdmin` middleware is reused for the register and delete endpoints.
- Both collections are delivered as a single JSON file each, importable into Postman v2.1 format.
- The Postman collection files are stored in `backend/postman/` alongside the existing collection.
- Password complexity for admin registration requires: minimum 12 characters, at least one uppercase letter, one lowercase letter, one number, and one special character.
- Token refresh returns both accessToken and refreshToken; refresh tokens are rotated on each use.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A developer with no prior knowledge of the API can import the Mobile App collection and successfully execute all requests against a running backend in under 10 minutes.
- **SC-002**: Postman test scripts auto-populate `appId`, `categoryId`, and `accessToken` variables — zero manual copy-paste required for the happy-path flow.
- **SC-003**: All new admin user management endpoints return correct responses (200/201/204) for valid inputs and appropriate error codes (400/401/403/404/409) for invalid inputs.
- **SC-004**: Every request in both collections has a non-empty description with at minimum: purpose, parameters, and expected response shape.
- **SC-005**: The collections validate correctly against Postman's schema — no import errors or warnings.
- **SC-006**: The register, edit credentials, and delete user endpoints reject unauthenticated requests with 401 and requests from non-admin roles with 403.
