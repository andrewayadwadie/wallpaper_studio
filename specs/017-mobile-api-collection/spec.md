# Feature Specification: Mobile API Collection & Documentation

**Feature Branch**: `017-mobile-api-collection`
**Created**: 2026-03-18
**Status**: Draft
**Input**: User description: "Create Postman collection for everything in project as API and documentation of those APIs to can use this collection to create mobile application for Android and iOS. Create API for get all data about the app and make specific base URL for every app and mention all categories in app and its type and id of each category. Create API to get data for every category (type, images or videos in this type, is top rated flag, and if type is classification give me classification name, id, thumbnails URL and its date in this classification). Create pagination for all APIs. Test collection then export collection as JSON file."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Public App Data Endpoint (Priority: P1)

A mobile developer needs a single endpoint to retrieve all data about a specific app — its metadata and all its categories — so that the mobile app can render the home screen listing all available categories with their types.

**Why this priority**: This is the foundational endpoint. Without knowing what categories exist in an app and their types, the mobile app cannot navigate to any content.

**Independent Test**: Call the endpoint with a valid app ID and verify that the response includes app metadata (name, description, platform, share links) and a list of all categories with their id, name, type (IMAGES/VIDEOS/IMAGE_CLASSIFICATION), and display order.

**Acceptance Scenarios**:

1. **Given** a published app with 5 categories, **When** the mobile client requests the app data endpoint, **Then** the response includes the app metadata and all 5 categories with their id, name, type, and display order.
2. **Given** an app ID that does not exist, **When** the mobile client requests the app data, **Then** the system returns a 404 error with a clear message.
3. **Given** an app with zero categories, **When** the mobile client requests the app data, **Then** the response includes the app metadata with an empty categories list.

---

### User Story 2 - Public Category Content Endpoint with Pagination (Priority: P1)

A mobile developer needs a paginated endpoint to retrieve all content within a category — images, videos, or classification-organized content — so the mobile app can display category content screens with infinite scrolling.

**Why this priority**: After discovering categories (US1), the mobile app needs to load content for each category. This is the core content-delivery endpoint.

**Independent Test**: Call the category content endpoint with a valid app ID and category ID, verify that the response includes paginated items with the correct fields based on category type (image URL, video URL, top-rated flag, classification metadata when applicable).

**Acceptance Scenarios**:

1. **Given** a category of type IMAGES with 30 images, **When** the mobile client requests page 1 with limit 20, **Then** the response includes 20 image items with storageUrl, thumbUrl, isTopRated flag, and pagination metadata showing total=30, totalPages=2.
2. **Given** a category of type VIDEOS with 10 videos, **When** the mobile client requests the content, **Then** each item includes storageUrl, thumbUrl, and a mediaType field indicating VIDEO.
3. **Given** a category of type IMAGE_CLASSIFICATION, **When** the mobile client requests the content, **Then** each item includes the classification name, classification id, classification thumbnail URL, and the date the item was added to that classification.
4. **Given** a category with zero items, **When** the mobile client requests the content, **Then** the response includes an empty items array with pagination metadata showing total=0.
5. **Given** an invalid category ID, **When** the mobile client requests the content, **Then** the system returns a 404 error.

---

### User Story 3 - Postman Collection Export (Priority: P1)

A mobile developer needs a comprehensive, documented Postman collection (JSON file) covering all public mobile endpoints and existing admin endpoints, so they can explore, test, and integrate the APIs into mobile applications.

**Why this priority**: The Postman collection is the primary deliverable that enables mobile developers to understand and use all available APIs without needing to read source code.

**Independent Test**: Import the exported JSON collection into Postman, run each request against a running backend, and verify all requests return successful responses with documented response shapes.

**Acceptance Scenarios**:

1. **Given** the exported Postman collection JSON file, **When** a developer imports it into Postman, **Then** all endpoints are organized in logical folders (Auth, Apps, Categories, Content, AI, Unsplash, Mobile/Public).
2. **Given** a running backend server, **When** the developer runs each request in the collection, **Then** every request returns a valid response matching the documented examples.
3. **Given** the collection, **When** the developer reviews an endpoint, **Then** each endpoint includes a description, request parameters/body documentation, and example response.

---

### User Story 4 - Public Classifications List Endpoint (Priority: P2)

A mobile developer needs an endpoint to list all classifications within an IMAGE_CLASSIFICATION category, so the mobile app can show classification groups (with thumbnails) before drilling into individual items.

**Why this priority**: Enhances the mobile UX for classification-type categories by allowing a two-level navigation (classifications list → items within classification).

**Independent Test**: Call the classifications list endpoint for a category of type IMAGE_CLASSIFICATION, verify it returns all classifications with id, name, thumbnailUrl, and item count.

**Acceptance Scenarios**:

1. **Given** an IMAGE_CLASSIFICATION category with 3 classifications, **When** the mobile client requests the classifications list, **Then** the response includes 3 classification objects with id, name, thumbnailUrl, and itemCount.
2. **Given** a category that is NOT of type IMAGE_CLASSIFICATION, **When** the mobile client requests classifications, **Then** the system returns a 400 error indicating classifications are not applicable for this category type.

---

### Edge Cases

- What happens when pagination parameters are missing? System uses defaults (page=1, limit=20).
- What happens when page number exceeds total pages? System returns an empty items array with correct pagination metadata.
- What happens when the mobile client sends an invalid app or category ID format? System returns a 400 validation error.
- How does the system handle concurrent requests from many mobile devices? Each request is stateless; no session required for public endpoints.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a public endpoint (no authentication required) to retrieve app data with all its categories.
- **FR-002**: System MUST provide a public endpoint to retrieve paginated content within a category, returning different fields based on category type (IMAGES, VIDEOS, IMAGE_CLASSIFICATION).
- **FR-003**: System MUST provide a public endpoint to list all classifications within an IMAGE_CLASSIFICATION category, including id, name, thumbnail URL, and item count.
- **FR-004**: All public list endpoints MUST support pagination with `page` and `limit` query parameters, defaulting to page=1 and limit=20.
- **FR-005**: All public endpoints MUST follow the existing response envelope format: `{ success, data, message }`.
- **FR-006**: Public endpoints MUST be accessible without authentication so that mobile apps can fetch content without user login.
- **FR-007**: System MUST include a Postman collection JSON file documenting all endpoints (both existing admin and new public mobile endpoints) with descriptions, parameters, and example responses.
- **FR-008**: The Postman collection MUST be tested against a running backend to verify all requests work correctly before export.
- **FR-009**: For IMAGE_CLASSIFICATION categories, the content endpoint MUST include classification name, classification id, classification thumbnail URL, and the item's creation date within that classification.
- **FR-010**: For VIDEOS categories, each item MUST include a mediaType field so the mobile app can distinguish between images and videos for rendering.
- **FR-011**: The public app data endpoint MUST include app-level metadata: name, description, platform, about, privacy policy, terms of use, share links, and contact email.

### Key Entities

- **App**: Represents a mobile application — contains metadata (name, platform, share links) and a collection of categories.
- **Category**: A content grouping within an app — has a type (IMAGES, VIDEOS, IMAGE_CLASSIFICATION), display order, and contains content items.
- **Content Item**: An image or video within a category — has storage URL, thumbnail URL, top-rated flag, dimensions, and source information.
- **Classification**: A sub-grouping within an IMAGE_CLASSIFICATION category — has a name, thumbnail image, and contains content items.

## Assumptions

- Public endpoints use a `/api/v1/mobile/` prefix to clearly separate them from admin endpoints.
- No authentication is required for public mobile endpoints, as the content is intended for public consumption in the mobile apps.
- The existing database schema and models already contain all data needed — no schema changes required.
- Rate limiting will apply to public endpoints using the existing global rate limit configuration.
- The Postman collection will be exported to `backend/postman/wallpaper-studio.json`, replacing the existing collection with a comprehensive version.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Mobile developer can retrieve all app data and categories in a single request, with response delivered in under 1 second for apps with up to 50 categories.
- **SC-002**: Mobile developer can paginate through category content, loading 20 items per page with correct total count and page metadata.
- **SC-003**: 100% of endpoints in the Postman collection return successful responses when run against a live backend.
- **SC-004**: Mobile developer can distinguish content types (image vs video) and render appropriately using the mediaType field in the response.
- **SC-005**: A developer unfamiliar with the project can import the Postman collection and successfully call every endpoint within 10 minutes.
