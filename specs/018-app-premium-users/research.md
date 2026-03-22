# Research: App Premium Users

**Feature**: 018-app-premium-users
**Date**: 2026-03-22

## R1: Token Generation & Storage Strategy

**Decision**: Use `crypto.randomBytes(32).toString('hex')` to generate a 64-character opaque token. Store as SHA-256 hash in the `app_users.token_hash` column. Return the raw token to the client only once (at registration / re-registration).

**Rationale**: Opaque tokens are simpler than JWTs for this use case — no expiration management, no signing keys, no payload decoding. SHA-256 hashing prevents token theft if the database is compromised. The raw token is never stored server-side.

**Alternatives considered**:
- **JWT**: Overhead of signing/verification, expiry management, and payload size. Not needed since we always look up the user in DB anyway (to get current type).
- **UUID v4**: Shorter (36 chars) but lower entropy than 32 random bytes. Also works but offers less security margin.
- **Session-based**: Requires Redis session store and adds complexity. Tokens are stateless-ish (hash lookup in DB is sufficient).

## R2: Token Resolution Middleware Pattern

**Decision**: Create a Fastify `onRequest` hook (`resolveUserToken`) that reads `X-User-Token` header, hashes it with SHA-256, looks up `app_users` by `token_hash`, and attaches `request.appUser` (or `null`) to the request. Register this hook only on mobile routes.

**Rationale**: A shared hook avoids duplicating token resolution logic in every controller. Using `onRequest` (not `preHandler`) ensures the user is resolved before any handler runs. The hook is non-blocking — if no token or invalid token, `request.appUser` remains `null` and the request proceeds as guest.

**Alternatives considered**:
- **Per-controller resolution**: Duplicates code across every mobile handler.
- **Fastify decorator + plugin**: More formal but heavier. A simple hook is sufficient for this scope.

## R3: Unique Constraint Strategy for AppUser

**Decision**: Composite unique constraint on `(appId, deviceId)` — one device ID per app. Email is optional and NOT part of the uniqueness constraint.

**Rationale**: Device ID is the deduplication key (per clarification). Email is optional metadata that the admin can fill in later. Enforcing unique email per app would complicate registration since mobile users may not provide email.

**Alternatives considered**:
- **Unique on (appId, email)**: Would require email at registration time, adding friction.
- **Unique on deviceId globally**: Would prevent the same device from being a user in multiple apps.

## R4: Cascade Delete Behavior

**Decision**: Add `onDelete: Cascade` on the `AppUser.app` relation. When an App is deleted, all its AppUsers are automatically removed by PostgreSQL.

**Rationale**: Matches the spec requirement (FR-007) and is the simplest approach. No orphan cleanup needed.

**Alternatives considered**:
- **Soft delete**: Adds complexity (isDeleted flag, filtered queries). Not needed for this feature.
- **Application-level cascade**: Error-prone compared to DB-level cascade.

## R5: Admin-Created Users and Tokens

**Decision**: Admin-created users do NOT receive a token. They exist in the dashboard for management purposes. A token is only issued when the user registers from a mobile device (via device ID). If an admin creates a premium user with email "alice@example.com" and Alice later registers from mobile with her device ID, these are separate records (unless the admin manually assigns the device ID).

**Rationale**: Keeps the registration flow simple and device-centric. Admin users are for tracking/management; mobile tokens are for device identification. Merging the two would add significant complexity with account linking.

**Alternatives considered**:
- **Admin can generate token**: Adds a "Generate Token" button to the dashboard. Over-engineers the flow for this phase.
- **Auto-merge by email**: Complex account linking logic with edge cases (what if emails don't match?).

## R6: Frontend Users Tab Integration

**Decision**: Add a "Users" tab to the existing `AppsManagementPage`. When an app is selected and the Users tab is active, render a `UserList` component below the category list area. The tab system uses simple state (`activeTab: 'categories' | 'users'`).

**Rationale**: The current page uses a two-column layout (apps left, detail right). Adding a tab switcher in the right panel keeps the UX consistent and doesn't require a new page or route.

**Alternatives considered**:
- **Separate page/route**: Would break the existing inline management pattern.
- **Accordion/expandable section**: Gets cluttered with two large lists (categories + users) both visible.

## R7: Mobile Response Augmentation Pattern

**Decision**: When `request.appUser` is present (resolved via token), add a `user` object to the response envelope: `{ success, data: { ...existingData, user: { id, name, type } }, message }`. When null, omit the `user` field entirely (not `null`, just absent).

**Rationale**: Adding a `user` field is backward-compatible — existing mobile clients that don't send tokens will not see any change. New clients check for the presence of `user.type` to determine premium status.

**Alternatives considered**:
- **Separate `userType` field at root**: Less structured, harder to extend later.
- **Always include user as null**: Adds noise to every response for clients that don't use tokens.
