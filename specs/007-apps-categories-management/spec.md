# Feature Specification: Apps and Categories Management

**Feature Branch**: `007-apps-categories-management`
**Created**: 2026-03-09
**Status**: Draft
**Input**: User description: "Add an Apps and Categories management page to the existing dashboard (frontend + backend)."

## Clarifications

### Session 2026-03-09

- Q: App name uniqueness — hard block or soft warning? → A: Hard block — submission fails with an inline error if the name already exists; the form stays open for correction. No duplicate app names permitted.
- Q: Audit logging for destructive actions — all, partial, or none? → A: Log all destructive actions (delete app, delete category, delete image) with actor ID, resource ID, action type, and timestamp.
- Q: Category name uniqueness — unique within app or unrestricted? → A: Unique within the same app; duplicate category names in the same app rejected with inline error; same name in different apps is allowed.
- Q: App list ordering — alphabetical, newest first, or manual? → A: Most recently created first.
- Q: Concurrent edit conflict resolution — last write wins or stale-data detection? → A: Last write wins; no conflict detection required for this low-concurrency admin tool.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Manage Apps (Priority: P1)

An admin user needs to see all registered mobile apps in one place, create new apps with a name, description, and platform type, edit existing app details, and delete apps they no longer need.

**Why this priority**: Apps are the top-level container for everything else. Without apps, there are no categories or images to manage. This story delivers a working app registry as an independent MVP.

**Independent Test**: Can be fully tested by navigating to the Manage page, creating a new app, verifying it appears in the list, editing its name, and deleting it — all without categories or images present.

**Acceptance Scenarios**:

1. **Given** the admin is on the Manage page, **When** they click "Add New App", **Then** a modal appears with name, description, and platform fields.
2. **Given** the admin fills in valid app details and submits, **When** the form is submitted, **Then** the new app card appears immediately in the left panel without a page reload.
3. **Given** an app card is visible, **When** the admin clicks edit, **Then** the same modal pre-filled with current values allows changes to be saved.
4. **Given** an app card is visible, **When** the admin clicks delete, **Then** a confirmation dialog warns that all categories and images will also be deleted.
5. **Given** the admin confirms deletion, **When** confirmed, **Then** the app card disappears immediately from the list.
6. **Given** the app list is loading, **When** the page first opens, **Then** skeleton placeholder cards are shown until data arrives.

---

### User Story 2 - Manage Categories Per App (Priority: P2)

After selecting an app, an admin user can view its categories in the right panel, create new categories with a name and display order, edit category names and ordering, and delete categories.

**Why this priority**: Categories organize images within an app. They depend on apps existing (P1) but are a prerequisite for image management (P3). This delivers a structured browsing experience once apps exist.

**Independent Test**: Can be fully tested by selecting an existing app, adding a new category with a display order, verifying it appears under the app, editing it, and deleting it — without images present.

**Acceptance Scenarios**:

1. **Given** an app is selected, **When** the right panel loads, **Then** all categories for that app are shown ordered by display order, with a loading skeleton during fetch.
2. **Given** the admin clicks "Add Category", **When** the modal opens, **Then** name and display order fields are available.
3. **Given** a valid category name and display order are submitted, **When** saved, **Then** the category card appears immediately in the right panel in correct order.
4. **Given** a category card is visible, **When** the admin clicks edit, **Then** name and display order can be updated and saved.
5. **Given** a category card is visible, **When** the admin clicks delete, **Then** a confirmation dialog shows how many images will be permanently deleted along with the category.
6. **Given** the admin confirms category deletion, **When** confirmed, **Then** the category and its image count disappear immediately from the panel.

---

### User Story 3 - View and Edit Images Within a Category (Priority: P3)

An admin user can expand a category to see its images, toggle any image as "Top Rated", and move an image to a different category within the same app.

**Why this priority**: Image editing is the most granular management action and builds on categories (P2). Read + edit without deletion is useful independently and lower risk than destructive operations.

**Independent Test**: Can be fully tested by expanding a category that already has assigned images, toggling "Top Rated" on one, and moving it to another category — without deleting anything.

**Acceptance Scenarios**:

1. **Given** a category card is visible, **When** the admin clicks to expand it, **Then** a paginated grid of image thumbnails loads with photographer attribution and a "Top Rated" badge where applicable.
2. **Given** an image is shown, **When** the admin clicks the edit button, **Then** a dialog allows toggling "Top Rated" and selecting a different category within the same app.
3. **Given** the admin saves an edit, **When** confirmed, **Then** the image reflects the updated badge or disappears from the current category if moved, immediately without a full reload.
4. **Given** more images exist than fit on the first page, **When** the admin scrolls or clicks "Load More", **Then** additional images are appended to the grid.

---

### User Story 4 - Delete Images (Priority: P4)

An admin user can permanently delete an image from a category, which also removes it from any external storage.

**Why this priority**: Deletion is irreversible and separated from editing (P3) to apply appropriate caution. It completes the full CRUD lifecycle for images.

**Independent Test**: Can be fully tested by clicking the delete button on an existing image, confirming the dialog, and verifying the image no longer appears in the category grid.

**Acceptance Scenarios**:

1. **Given** an image is visible in the expanded category grid, **When** the admin clicks the delete button, **Then** a confirmation dialog identifies the image and warns the action is permanent.
2. **Given** the admin confirms deletion, **When** confirmed, **Then** the image is removed immediately from the grid.
3. **Given** the admin cancels the dialog, **When** cancelled, **Then** the image remains unchanged in the grid.

---

### Edge Cases

- What happens when an app name already exists? The system rejects the submission with an inline error; the modal stays open so the admin can correct the name. No duplicate app names are permitted.
- What happens when a category name already exists within the same app? The system rejects with an inline error; the same name in a different app is permitted.
- What happens when a category display order conflicts with an existing category? The system should accept it and sort by submission order as a tiebreaker.
- What happens when the admin tries to delete the last category of an app? The deletion proceeds normally — an app may have zero categories.
- What happens when an image move targets a category in a different app? The move option only shows categories belonging to the same app — cross-app moves are not permitted.
- What happens if the network fails during an optimistic update? The UI rolls back the change immediately and shows an inline error message; no data is lost.
- What happens when a category grid has no images? An empty state message is shown within the expanded section.
- What happens when deleting an app that has no categories? The confirmation dialog omits the category/image count warning and just confirms app deletion.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Admins MUST be able to create a new app by providing a name (required, must be unique across all apps), description (optional), and platform type (android, ios, or both). Submitting a duplicate name MUST fail with an inline error; the form stays open for correction.
- **FR-002**: Admins MUST be able to view a list of all apps in the system, ordered by most recently created first.
- **FR-003**: Admins MUST be able to update an existing app's name, description, and platform.
- **FR-004**: Admins MUST be able to delete an app; deletion MUST cascade and permanently remove all associated categories and their images.
- **FR-005**: Admins MUST be able to create a category within a selected app by providing a name (required, must be unique within that app) and a numeric display order. Submitting a duplicate name within the same app MUST fail with an inline error.
- **FR-006**: Admins MUST be able to view all categories for a selected app, ordered by display order.
- **FR-007**: Admins MUST be able to update a category's name and display order.
- **FR-008**: Admins MUST be able to delete a category; deletion MUST cascade and permanently remove all images assigned to that category.
- **FR-009**: The category deletion confirmation MUST display the count of images that will be removed.
- **FR-010**: Admins MUST be able to view a paginated list of images assigned to a specific category, including thumbnail, photographer name, and Top Rated status.
- **FR-011**: Admins MUST be able to toggle an image's "Top Rated" status.
- **FR-012**: Admins MUST be able to move an image to a different category within the same app.
- **FR-013**: Admins MUST be able to permanently delete a single image; deletion MUST also remove the image from external storage.
- **FR-014**: All data-changing actions MUST apply optimistic UI updates that visually reflect changes immediately, with automatic rollback if the server reports an error.
- **FR-015**: All list and grid views MUST display skeleton placeholders while data is loading.
- **FR-016**: All UI text MUST be available in both English (LTR) and Arabic (RTL); direction MUST adapt automatically based on the active language.
- **FR-017**: All management actions MUST be accessible only to authenticated admin-role users.
- **FR-018**: Delete actions for apps, categories, and images MUST require an explicit confirmation before executing.
- **FR-019**: All destructive actions (delete app, delete category, delete image) MUST be recorded in an audit log capturing: the actor's user ID, the type of action, the ID of the deleted resource, and the timestamp.

### Key Entities

- **App**: A registered mobile application. Has a name, optional description, and platform type (android, ios, both). Contains zero or more categories.
- **Category**: An organizational grouping of images within a single app. Has a name and a numeric display order. Belongs to exactly one app. Contains zero or more image assignments.
- **Image Assignment**: A record linking an Unsplash photo to a category. Stores thumbnail URL, full image URL, photographer attribution, and a "Top Rated" boolean flag. Belongs to exactly one category. Associated with the external storage copy of the image.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Admins can complete creating a new app in under 60 seconds from clicking "Add New App" to seeing the new card in the list.
- **SC-002**: Optimistic UI updates reflect mutations (create, edit, delete) within 100 milliseconds of user confirmation, before server response.
- **SC-003**: All destructive actions (delete app, delete category, delete image) require a confirmation step — 0 accidental deletions from single click.
- **SC-004**: Category deletion confirmation correctly displays the image count 100% of the time — admins are never surprised by data loss scope.
- **SC-005**: The page and all its panels render skeleton loading states within 200 milliseconds of navigation — no blank or flash-of-content moments.
- **SC-006**: All UI labels, buttons, confirmations, and error messages appear in the correct language and text direction when the user switches between Arabic and English.
- **SC-007**: Failed mutations (due to network or server errors) roll back optimistic updates within 500 milliseconds of error receipt, with an inline error message visible.
- **SC-008**: An image moved to another category no longer appears in its original category and is immediately visible in the target category list.

## Assumptions

- Image deletion includes removal from external storage (e.g., Cloudinary). If external deletion fails, the system still removes the database record and treats the operation as successful for the user.
- Display order for categories is a positive integer managed by the admin; there is no automatic drag-to-reorder in the MVP (optional enhancement noted in the spec).
- The image pagination page size is fixed at 20 images per page.
- Only users with an explicit "admin" role can access this page; other authenticated roles see a 403 or are redirected.
- App names are globally unique and enforced as a hard constraint; duplicate submissions are rejected with an inline error.
- Images in a category grid are sorted by most recently assigned first.
- Moving an image cross-app is explicitly out of scope; the target category selector is filtered to the current app only.
- Apps in the left panel are ordered by most recently created first.
- Concurrent edits follow last-write-wins semantics; no version locking or conflict detection is implemented.
