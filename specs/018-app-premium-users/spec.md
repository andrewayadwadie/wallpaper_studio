# Feature Specification: App Premium Users

**Feature Branch**: `018-app-premium-users`
**Created**: 2026-03-22
**Status**: Draft
**Input**: User description: "Add premium user management for apps — full CRUD from dashboard, two user types (guest & premium), per-app users, mobile APIs in Postman collection. Token-based user identification: endpoint to check premium status by token, all mobile endpoints accept token to determine user type."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Admin Creates a Premium User for an App (Priority: P1)

An admin navigates to a specific app in the dashboard, opens the "Users" tab, and creates a new premium user by entering their name, email, and optional metadata. The user is saved and appears in the users list for that app.

**Why this priority**: Core CRUD — creating premium users is the foundational action everything else depends on.

**Independent Test**: Can be fully tested by creating a premium user for an existing app and verifying it appears in the list.

**Acceptance Scenarios**:

1. **Given** an admin is on the app detail page, **When** they click "Add User" and fill in name and email, **Then** a premium user is created and appears in the users list for that app.
2. **Given** an admin tries to add a user with a duplicate email within the same app, **Then** the system shows a validation error.
3. **Given** an admin leaves required fields empty, **Then** the form shows inline validation errors and prevents submission.

---

### User Story 2 - Admin Views and Searches App Users (Priority: P1)

An admin opens the users list for an app and sees all users (both premium and guest) with their type clearly indicated. They can search by name or email and filter by user type.

**Why this priority**: Viewing users is essential for any management workflow and must work before edit/delete are meaningful.

**Independent Test**: Can be tested by viewing the users list for an app that has both guest and premium users and verifying correct display and filtering.

**Acceptance Scenarios**:

1. **Given** an app has users of both types, **When** the admin views the users list, **Then** each user shows their name, email, type (guest/premium), and creation date.
2. **Given** the admin filters by "premium", **Then** only premium users are shown.
3. **Given** the admin searches by email, **Then** matching users are returned regardless of type.

---

### User Story 3 - Admin Edits and Deletes App Users (Priority: P2)

An admin can edit a user's details (name, email, type) or delete a user from the app. Changing a guest to premium (upgrade) or premium to guest (downgrade) is supported.

**Why this priority**: Editing and deleting complete the CRUD lifecycle but depend on create and list being functional.

**Independent Test**: Can be tested by editing a user's name and type, then deleting a different user, and verifying changes persist.

**Acceptance Scenarios**:

1. **Given** a premium user exists, **When** the admin edits their name and saves, **Then** the updated name is reflected in the list.
2. **Given** a guest user exists, **When** the admin changes their type to premium, **Then** the user appears as premium in the list.
3. **Given** a user exists, **When** the admin deletes them and confirms, **Then** the user is removed from the list.

---

### User Story 4 - Mobile App Checks User Premium Status via Token (Priority: P1)

A mobile app sends the user's token to a dedicated "check status" endpoint. The system validates the token, identifies the user, and returns their full profile including whether they are a guest or premium user. This is the primary mechanism for the mobile app to know the user's type and personalize the experience.

**Why this priority**: Token-based user identification is the foundation for all mobile functionality — the app needs to know if the user is premium before making any content decisions.

**Independent Test**: Can be tested by registering a user, obtaining a token, calling the status check endpoint, and verifying the response contains the correct user type.

**Acceptance Scenarios**:

1. **Given** a registered user with a valid token, **When** the mobile app calls the status check endpoint with the token, **Then** the system returns the user's full profile including name, email, type (guest/premium), and app ID.
2. **Given** an invalid or expired token, **When** the mobile app calls the status check endpoint, **Then** the system returns an error indicating the token is invalid.
3. **Given** a guest user whose type was upgraded to premium by an admin, **When** the mobile app calls the status check endpoint, **Then** the updated premium type is returned.

---

### User Story 5 - All Mobile Endpoints Accept User Token (Priority: P2)

All existing and new mobile API endpoints accept an optional user token. When a token is provided, the system identifies the user and includes a `userType` field (guest/premium) in the response. The mobile app uses this field to handle UI differences client-side (e.g., showing ads to guests, unlocking features for premium). No server-side content filtering occurs. When no token is provided, the request is treated as an anonymous/guest request.

**Why this priority**: Token propagation across all endpoints enables personalized content delivery, but depends on the token system being in place first.

**Independent Test**: Can be tested by calling any mobile endpoint (e.g., get app content) with and without a token, and verifying the response differs based on user type.

**Acceptance Scenarios**:

1. **Given** a premium user's token is sent with a content request, **When** the mobile app fetches category content, **Then** the response includes the same content plus a `userType: "PREMIUM"` field.
2. **Given** no token is sent with a content request, **When** the mobile app fetches category content, **Then** the response treats the request as a guest and returns standard data.
3. **Given** an expired token is sent, **Then** the system returns standard guest-level data (graceful degradation, not an error).

---

### User Story 6 - Mobile App Registers a New Guest User and Receives Token (Priority: P2)

---

A mobile app registers a new user as a guest by default. The registration endpoint accepts device ID (required) and optional name/email, and creates a guest user tied to the app. Upon registration, the system returns a **token** that the mobile app stores and uses for all subsequent requests. If the device is already registered, the existing user and a fresh token are returned. Admin can later upgrade the user to premium via the dashboard.

**Why this priority**: Registration is the entry point for mobile users to get a token, but depends on the token system design being in place.

**Independent Test**: Can be tested by calling the registration endpoint from a mobile client, receiving a token, and verifying the user appears as a guest in the dashboard.

**Acceptance Scenarios**:

1. **Given** a new user opens the mobile app, **When** the app sends a registration request with device ID, **Then** a guest user is created and a token is returned.
2. **Given** a device ID already exists for that app, **Then** the existing user and a fresh token are returned (no duplicate user created).
3. **Given** a registered user loses their token, **When** they re-register with the same device ID, **Then** they receive a new token for their existing account.

---

### Edge Cases

- What happens when an admin deletes an app that has users? Users should be cascade-deleted.
- What happens when a user's email is changed to one that already exists in the same app? Validation error is returned.
- What happens when the mobile API is called with an invalid app ID? A 404 error with a descriptive message is returned.
- What happens when a guest user is upgraded to premium while the mobile app is active? The mobile app should reflect the new type on next status check (token remains valid, type is resolved at request time).
- How are users scoped? Each app has its own independent user list — the same email/device can exist as a user in multiple apps.
- What happens when a token is sent to a mobile endpoint but the user has been deleted by an admin? The system treats the request as anonymous/guest.
- What happens when the same device registers across multiple apps? Each app gets its own independent user record and token.
- What if a mobile request includes a malformed token? The system ignores it and treats the request as guest (no error, graceful degradation).
- What happens when a user re-registers and gets a new token? The old token is invalidated immediately; any request using the old token is treated as guest.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST support two user types per app: **guest** and **premium**.
- **FR-002**: System MUST allow admins to create a user (premium or guest) for a specific app with name and email.
- **FR-003**: System MUST allow admins to view a paginated list of users for an app, with search (name/email) and filter (user type).
- **FR-004**: System MUST allow admins to edit a user's name, email, and type (including upgrading guest→premium or downgrading premium→guest).
- **FR-005**: System MUST allow admins to delete a user from an app with confirmation.
- **FR-006**: System MUST enforce unique email per user within the same app (same email can exist across different apps).
- **FR-007**: System MUST cascade-delete all users when their parent app is deleted.
- **FR-008**: System MUST expose a mobile API endpoint to register a guest user for an app. Device ID is required; email and name are optional. A **token** is returned upon successful registration.
- **FR-009**: System MUST prevent duplicate registrations — if a device ID already exists for that app, return the existing user and a fresh token. The previous token is invalidated. Device ID is the deduplication key.
- **FR-010**: System MUST expose a mobile API endpoint to **check user status** by token — returning the full user profile including type (guest/premium).
- **FR-011**: System MUST accept an **optional user token** on all mobile API endpoints to identify the requesting user and their type.
- **FR-012**: When a valid token is provided on any mobile endpoint, the response MUST include the user's type (guest/premium) in the response.
- **FR-013**: When no token or an invalid/expired token is provided on mobile endpoints, the system MUST treat the request as anonymous/guest (graceful degradation — no error).
- **FR-014**: Tokens MUST be long-lived (no expiration or very long expiry) since mobile app users should not need to re-authenticate frequently.
- **FR-015**: The dashboard users list MUST visually distinguish premium users from guest users (e.g., badge or icon).
- **FR-016**: System MUST add all user CRUD, token, and mobile API endpoints to the Postman collection.

### Key Entities

- **AppUser**: Represents a user belonging to a specific app. Key attributes: name (optional), email (optional), device ID (required, deduplication key per app), user type (guest/premium), token (unique identifier for mobile access), associated app, timestamps.
- **UserType**: An enumeration with two values — GUEST and PREMIUM.
- **UserToken**: A secure, opaque string issued to a mobile user upon registration. Used to identify the user on subsequent requests. Stored as a hashed value associated with the AppUser.

## Clarifications

### Session 2026-03-22

- Q: Does the backend filter or differentiate content for premium vs guest users? → A: No. The backend only adds a `userType` field to responses when a valid token is provided. The mobile app handles all UI differences client-side.
- Q: What is the primary identifier for mobile registration deduplication? → A: Device ID is required and is the deduplication key; email is optional.
- Q: When a user re-registers and receives a fresh token, is the old token invalidated? → A: Yes. Old token is invalidated; only the latest token works per user.
- Q: Where should the users management UI live in the dashboard? → A: New "Users" tab inside the existing app detail page (alongside categories/content).

## Assumptions

- Users are scoped per app — there is no global user directory. The same person can be a user in multiple apps.
- Device ID is an opaque string provided by the mobile app (e.g., Android device ID, iOS identifierForVendor).
- Mobile user registration is public (no admin auth required). The registration endpoint returns a token.
- The token is sent as a header (e.g., `X-User-Token`) on all subsequent mobile requests.
- Tokens are long-lived — they do not expire quickly. Mobile users should not need to re-register.
- When a token is missing or invalid on mobile endpoints, the request proceeds as anonymous/guest — no error is raised.
- The "check status" endpoint requires a valid token — an invalid token returns an error on this endpoint specifically (since its purpose is to verify identity).
- Guest is the default user type when registering from mobile.
- Admin authentication is required for all dashboard CRUD operations (existing admin auth system).
- The users tab will be added to the existing app detail page in the dashboard.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Admin can create, read, update, and delete app users in under 5 seconds per operation.
- **SC-002**: Users list loads within 2 seconds for apps with up to 10,000 users.
- **SC-003**: Mobile app can register and receive a token in a single request.
- **SC-004**: Mobile app can check premium status via token and receive user profile in a single request.
- **SC-005**: 100% of mobile API responses include the user type when a valid token is provided.
- **SC-006**: Mobile endpoints work without a token (anonymous/guest mode) with no errors.
- **SC-007**: Duplicate device registration returns the existing user without creating a new record.
- **SC-008**: All endpoints are documented in the Postman collection and callable without modification.
