# Feature Specification: Dashboard Foundation

**Feature Branch**: `001-dashboard-foundation`
**Created**: 2026-03-05
**Status**: Draft
**Input**: User description: "Build the foundation for a full-stack wallpaper content management dashboard with backend server, authentication, bilingual UI shell, and project structure."

## Clarifications

### Session 2026-03-05

- Q: Should the home dashboard page show real data statistics or a static welcome screen? → A: Static welcome screen — app title, brief description, and navigation shortcuts to the 5 feature pages. No real data queries required in this foundation spec.
- Q: Should the login endpoint enforce account-level lockout after repeated failed attempts? → A: Temporary lockout — account locked for 15 minutes after 5 consecutive failed login attempts.
- Q: On mobile screens, how should the sidebar behave when the hamburger icon is tapped? → A: Overlay drawer — sidebar slides in from the start edge as a full-height overlay on top of content, with a dimmed backdrop that closes it when tapped.
- Q: What is the minimum set of events the backend MUST log? → A: Auth + errors + slow requests — every login attempt (success/fail/lockout), all 4xx/5xx responses, and any request exceeding 2 seconds.
- Q: How should a new admin account be created in practice? → A: CLI script (`npm run create-admin`) as primary method, plus a SQL seed file for quick dev/test setup.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Admin Logs In (Priority: P1)

An admin opens the dashboard in a web browser and is presented with a login screen. They enter their email and password. Upon successful authentication, they are redirected to the main dashboard view. Their session persists across page refreshes until the session expires, at which point they are automatically logged out and returned to the login screen.

**Why this priority**: Authentication is the gateway to all dashboard functionality. Nothing else can be built or tested without a working login flow.

**Independent Test**: Can be fully tested by navigating to the dashboard URL, entering valid credentials, verifying access to the shell, refreshing the page (session persists), and verifying that invalid credentials are rejected with a clear error message.

**Acceptance Scenarios**:

1. **Given** the admin is not authenticated, **When** they navigate to any dashboard page, **Then** they are redirected to the login screen.
2. **Given** the admin is on the login screen, **When** they enter valid email and password and submit, **Then** they are redirected to the main dashboard view within 2 seconds.
3. **Given** the admin is on the login screen, **When** they enter invalid credentials, **Then** they see a clear error message (e.g., "Invalid email or password") and the form remains usable.
4. **Given** the admin is authenticated, **When** they refresh the page, **Then** their session persists and they remain on the dashboard (no re-login required).
5. **Given** the admin's session has expired, **When** they perform any action, **Then** they are automatically redirected to the login screen.
6. **Given** the admin is authenticated, **When** they click the logout button, **Then** their session is terminated and they are redirected to the login screen.

---

### User Story 2 - Admin Views Dashboard Shell (Priority: P1)

After logging in, the admin sees the main dashboard layout: a fixed sidebar on the left with navigation items, a top bar with the application title, and a main content area. The sidebar contains placeholder navigation links for future features (AI Image Generation, Unsplash Browser, Device Upload, Apps & Categories Management, Push Notifications). The content area displays a static welcome home page showing the application title, a brief description, and shortcut cards linking to each of the 5 feature sections. No live data or charts are displayed on this page. The design follows a dark-purple themed style with cyan/turquoise accents, rounded dark cards, and gradient visual elements (as specified in the reference design image).

**Why this priority**: The shell is the container for all future feature pages. Without the shell layout, no feature page can be displayed.

**Independent Test**: After logging in, verify the sidebar is visible with all placeholder navigation items, the top bar is visible with application title and user controls, the main content area renders the static welcome view with 5 shortcut cards, and the layout is responsive.

**Acceptance Scenarios**:

1. **Given** the admin is authenticated, **When** the dashboard loads, **Then** the sidebar displays navigation items: Dashboard (active), AI Generation, Unsplash, Upload, Manage Apps, Notifications.
2. **Given** the admin is on the dashboard, **When** they view the top bar, **Then** they see the application title, a language toggle button, and a logout button.
3. **Given** the admin clicks a sidebar navigation item, **When** the page loads, **Then** the corresponding page placeholder is displayed in the main content area and the active sidebar item is highlighted.
4. **Given** the admin is on the home page, **When** the page finishes loading, **Then** 5 shortcut cards are displayed (one per feature section) with icon, title, and a brief description — no live data or API calls are made.
5. **Given** the admin resizes the browser window below 768px width, **When** the layout adjusts, **Then** the sidebar is hidden and a hamburger icon appears in the top bar. When the admin taps the hamburger icon, the sidebar slides in as a full-height overlay from the start edge with a dimmed backdrop behind it. Tapping the backdrop closes the drawer.

---

### User Story 3 - Admin Switches Language (Priority: P2)

The admin can switch the dashboard language between English and Arabic at any time using the language toggle in the top bar. Switching to Arabic changes the entire interface direction to right-to-left (RTL), translates all labels and navigation items, and persists the preference for the next session. Switching to English reverts to left-to-right (LTR).

**Why this priority**: Bilingual support (Arabic/English) is a core requirement that affects every UI element. Establishing it in the foundation prevents costly retrofitting later.

**Independent Test**: Toggle the language from English to Arabic, verify all visible text is translated, the layout direction switches to RTL, sidebar and content re-flow correctly, and refreshing the page retains the chosen language.

**Acceptance Scenarios**:

1. **Given** the admin is on the dashboard in English, **When** they click the language toggle, **Then** all interface text switches to Arabic and the page direction changes to RTL within 1 second.
2. **Given** the admin is on the dashboard in Arabic (RTL), **When** they click the language toggle, **Then** the interface switches to English (LTR) within 1 second.
3. **Given** the admin has selected Arabic, **When** they close and reopen the browser, **Then** the dashboard loads in Arabic (RTL) without requiring re-selection.
4. **Given** the admin is in Arabic mode, **When** they view the sidebar, top bar, and any placeholder content, **Then** all text is translated and the layout direction is consistent (no mixed LTR/RTL elements).

---

### User Story 4 - Backend Health & API Foundation (Priority: P1)

The backend server runs and responds to a health check endpoint. All API responses follow a consistent envelope format. The server is configured with security headers, request rate limiting, and structured logging. An API documentation collection file exists that documents all available endpoints.

**Why this priority**: The backend is the foundation for all future feature APIs. Establishing the response format, security posture, and logging from the start prevents inconsistencies.

**Independent Test**: Start the backend, send a GET request to the health endpoint, verify a 200 response in the standard envelope format. Send requests exceeding the rate limit and verify throttling. Verify security headers are present in every response.

**Acceptance Scenarios**:

1. **Given** the backend server is running, **When** a GET request is sent to the health endpoint, **Then** the response returns a 200 status with the standard envelope: `{ success: true, data: {...}, message: "..." }`.
2. **Given** the backend is running, **When** more than 100 requests are sent from the same IP within 1 minute, **Then** subsequent requests receive a 429 "Too Many Requests" response.
3. **Given** any API response, **When** the response headers are inspected, **Then** standard security headers are present (content-type options, frame options, XSS protection, strict transport security).
4. **Given** any API error occurs, **When** the error is returned to the client, **Then** the response follows the standard envelope format with `{ success: false, data: null, message: "..." }` and does not expose internal server details.
5. **Given** the project repository, **When** a developer checks the API documentation collection, **Then** all implemented endpoints are documented with their request/response shapes.

---

### User Story 5 - Loading States (Priority: P2)

While any page or data is loading, the admin sees skeleton loading placeholders (animated placeholder shapes) instead of blank screens or spinners. These skeleton loaders match the layout of the content being loaded, giving a polished and professional impression.

**Why this priority**: Skeleton loaders are a shared UI component used across all future pages. Building them in the foundation ensures consistency.

**Independent Test**: Navigate to any page, observe that skeleton loaders appear during the loading phase, and that they visually approximate the layout of the loaded content.

**Acceptance Scenarios**:

1. **Given** the admin navigates to a page, **When** data is still loading, **Then** skeleton placeholders are displayed in place of the content.
2. **Given** skeleton loaders are displayed, **When** the data finishes loading, **Then** the skeletons are replaced by the actual content with a smooth transition.
3. **Given** the admin is on a slow network, **When** a page takes longer than 1 second to load, **Then** skeleton loaders remain visible and animate to indicate ongoing loading.

---

### Edge Cases

- What happens when the user's session expires mid-action? The system MUST redirect to login without losing the URL context, so the admin can log back in and return to the same page.
- What happens when the backend is unreachable? The frontend MUST display a clear "Unable to connect to server" message with a retry option.
- What happens when the admin opens the dashboard in two browser tabs and logs out in one? The other tab MUST detect the logout and redirect to the login screen on the next interaction.
- What happens when the language toggle is clicked rapidly multiple times? The system MUST debounce the action and apply only the final state.
- What happens when an admin account is locked due to failed attempts? The system MUST display a message stating the account is temporarily locked and show the remaining wait time (e.g., "Account locked. Try again in 14 minutes."). No further login attempts are processed until the lockout expires.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST provide a login screen that accepts email and password credentials.
- **FR-002**: The system MUST validate credentials against stored admin accounts and reject invalid attempts with a descriptive error.
- **FR-002a**: The system MUST lock an admin account for 15 minutes after 5 consecutive failed login attempts. During lockout, login attempts MUST be rejected with a message indicating the lockout duration. The failed attempt counter MUST reset after a successful login or after the lockout period expires.
- **FR-003**: The system MUST issue a short-lived session (15 minutes) that auto-renews transparently in the background while the admin is active.
- **FR-004**: The system MUST issue a long-lived refresh credential (7 days) stored securely (not accessible to browser scripts) to enable session renewal.
- **FR-005**: The system MUST automatically log out the admin when the refresh credential expires, redirecting to the login screen.
- **FR-006**: The system MUST provide a logout action that terminates the session immediately.
- **FR-007**: The system MUST display a fixed sidebar with navigation items: Dashboard, AI Generation, Unsplash, Upload, Manage Apps, Notifications.
- **FR-008**: The system MUST display a top bar with the application title, a language toggle (Arabic/English), and a logout button.
- **FR-009**: The system MUST render a static welcome home page displaying the application title, a brief description, and 5 shortcut cards (one per feature section). No live data queries are made on this page.
- **FR-010**: The system MUST support full Arabic and English localization for all visible UI text, including sidebar labels, buttons, messages, and form labels.
- **FR-011**: The system MUST switch the interface direction between RTL (Arabic) and LTR (English) when the language is toggled.
- **FR-012**: The system MUST persist the admin's language preference across sessions.
- **FR-013**: The system MUST respond to a health check endpoint with system status information.
- **FR-014**: All API responses MUST follow a consistent envelope format: `{ success, data, message }`.
- **FR-015**: The system MUST enforce rate limiting on all public-facing endpoints (maximum 100 requests per minute per IP).
- **FR-016**: The system MUST include standard security headers in every HTTP response.
- **FR-017**: The system MUST display skeleton loading placeholders while pages or data are loading.
- **FR-018**: The system MUST protect all dashboard pages so that unauthenticated users are redirected to login.
- **FR-019**: Admin user accounts MUST be created via two provided tools (no self-registration): (1) a `npm run create-admin` CLI script that prompts for email and password, hashes the password securely, and inserts the record — for production use; (2) a `seed.sql` file with example INSERT statements for quick development and test setup.
- **FR-020**: The system MUST maintain an API documentation collection file that documents all endpoints.
- **FR-022**: The backend MUST produce structured log entries for: every login attempt (with outcome: success / failed / locked), every 4xx and 5xx response (with request path, method, and status code), and every request whose processing time exceeds 2 seconds. Each log entry MUST include a timestamp, log level, and request identifier.
- **FR-021**: The dashboard design MUST follow a dark-purple theme with cyan/turquoise accents, matching the provided reference design: dark navy/purple backgrounds, gradient elements (purple-to-cyan), rounded cards, fixed left sidebar with icon navigation, and a top bar with search input.

### Key Entities

- **User**: Represents an admin who can log in to the dashboard. Attributes: unique identifier, email address (unique), hashed password, role (e.g., admin), creation timestamp.
- **Session**: Represents an active authentication session. Attributes: access credential, refresh credential, expiration times, associated user.

### Assumptions

- Only one user role ("admin") is needed for the foundation. Role-based access control for multiple roles will be added in future specs if required.
- The dashboard will be accessed via modern web browsers (Chrome, Firefox, Edge, Safari - latest 2 versions). No IE11 support.
- Admin accounts are few in number (under 50) and are managed manually. There is no need for self-registration, password reset, or invitation flows in this foundation spec.
- The reference design image (dark-purple theme with cyan accents) serves as a style guide. Exact pixel-matching is not required, but the color palette, card styles, and layout structure MUST be followed.
- The backend serves only this dashboard for now; Flutter mobile app API consumption will be addressed in future specs.
- The home page is a static welcome screen only. Real analytics and statistics will be scoped in a future dedicated spec.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Admins can log in and reach the dashboard within 3 seconds of submitting valid credentials.
- **SC-002**: Invalid login attempts display an error message within 2 seconds.
- **SC-003**: Session renewal happens transparently - admins do not experience interruptions during a continuous 4-hour work session.
- **SC-004**: Language switching between Arabic and English completes within 1 second, with full RTL/LTR layout adjustment.
- **SC-005**: Language preference persists across browser restarts - 100% of the time the dashboard loads in the previously selected language.
- **SC-006**: All navigation items, labels, and messages are translated in both Arabic and English - zero untranslated strings in either language.
- **SC-007**: Skeleton loaders appear within 200ms of page navigation and persist until content is ready.
- **SC-008**: The backend health endpoint responds within 500ms under normal load.
- **SC-009**: Rate limiting activates after 100 requests per minute from a single source - 100% enforcement.
- **SC-010**: Security headers are present in 100% of API responses.
- **SC-011**: All API responses conform to the standard envelope format - zero non-conforming responses.
- **SC-012**: The dashboard is usable on screens from 375px (mobile) to 2560px (ultra-wide) - all critical elements remain accessible.
- **SC-014**: On screens below 768px, the overlay drawer opens and closes within 300ms with a smooth slide animation.
- **SC-013**: The home page renders with zero API calls to the backend - fully static content only.
