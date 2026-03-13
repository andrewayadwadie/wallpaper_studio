# Feature Specification: Unsplash Topic Browser

**Feature Branch**: `006-unsplash-topic-browser`
**Created**: 2026-03-09
**Status**: Draft
**Input**: User description: "Add an Unsplash image browser page with category tabs, search, infinite scroll, and assign-to-app modal. Admin users browse by topic/category chips or keyword search, then assign images to a mobile app+category or download locally."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse Images by Category (Priority: P1)

A logged-in admin visits the Unsplash Browser page and sees horizontally scrollable category/topic chips at the top of the page (e.g., Nature, Architecture, Travel, Food). They click a category and an image grid loads below showing photos from that topic. Selecting a different chip filters to that category. The page uses "Load More" or infinite scroll to fetch additional results without navigating away.

**Why this priority**: Category-based browsing is the primary discovery mode — it requires the backend proxy, the image grid, skeleton loaders, and infinite pagination, which all other stories build upon.

**Independent Test**: Load the page; verify category chips appear and are horizontally scrollable; click "Nature"; verify a grid of nature photos appears with skeleton loading states; scroll to bottom or click "Load More"; verify next page of photos appends to the grid.

**Acceptance Scenarios**:

1. **Given** the user navigates to the Unsplash Browser page, **When** the page loads, **Then** a row of category chips is displayed near the top of the page, with the first category pre-selected and its images shown in the grid.
2. **Given** category chips are displayed, **When** the user clicks a different chip, **Then** the image grid clears and reloads with photos from the selected category; the previously selected chip is deselected.
3. **Given** an image grid is loaded, **When** the user scrolls to the bottom or clicks "Load More", **Then** the next page of photos is appended below the existing ones without clearing the grid or navigating away.
4. **Given** a category has many photos, **When** the user loads more pages, **Then** photos accumulate in the grid and the "Load More" button is hidden only when there are no further results.
5. **Given** the page is loading photos, **When** images are being fetched, **Then** skeleton placeholder cards are displayed in the grid until real photos arrive.

---

### User Story 2 - Search Images by Keyword (Priority: P2)

A logged-in admin types a keyword into the search bar. As they type (with a 300ms debounce), the image grid updates to show matching Unsplash photos, and any active category chip is deselected. Clearing the search bar restores the previously selected category view.

**Why this priority**: Search complements category browsing for users who have specific intent and know the exact type of image they want.

**Independent Test**: Type "sunset" into the search bar; verify (after 300ms debounce) the image grid updates with matching photos and the active category chip is deselected; clear the search bar; verify the category view is restored.

**Acceptance Scenarios**:

1. **Given** the user is on the Unsplash Browser page, **When** they type a keyword in the search bar, **Then** after 300ms the image grid is replaced with search results matching the keyword, and no category chip remains selected.
2. **Given** search results are displayed, **When** the user scrolls to the bottom or clicks "Load More", **Then** additional matching results are appended.
3. **Given** the user clears the search bar, **When** the input is empty, **Then** the category view is restored with the last active category (or the first category by default).
4. **Given** a search query returns no results, **When** the grid renders, **Then** an empty state message is displayed with a suggestion to try different keywords.

---

### User Story 3 - View Image Details (Priority: P3)

A logged-in admin clicks any photo in the grid to open a detail modal. The modal shows a full-size photo preview, the photographer's name and profile link (required by Unsplash guidelines), download count, and two action buttons: "Add to App" and "Download to Device".

**Why this priority**: The detail modal is the gateway to both core actions (assign and download). It is independent of which view (category or search) triggered it.

**Independent Test**: Click any image card; verify the detail modal opens with full-size image, photographer name (linked to their profile in a new tab), download count, and both action buttons visible.

**Acceptance Scenarios**:

1. **Given** the user clicks an image card, **When** the detail modal opens, **Then** the full-size image is displayed, along with the photographer's name as a clickable link to their profile, and the photo's download count.
2. **Given** the detail modal is open, **When** the user clicks the close button or presses Escape, **Then** the modal closes and the image grid remains unchanged.
3. **Given** the detail modal is open, **When** the image is still loading, **Then** a loading spinner or skeleton is shown until the full image is ready.

---

### User Story 4 - Assign Image to App (Priority: P4)

A logged-in admin, from the image detail modal, clicks "Add to App". A nested selection panel appears with: an app selector dropdown, a category selector dropdown (filtered by the selected app), and a "Top Rated" checkbox. On confirm, the image is assigned to the selected app category via the content API and a success confirmation is shown.

**Why this priority**: This is the primary business value action — converting a discovered image into app content. It depends on the detail modal (US3) existing.

**Independent Test**: Open the detail modal for any image; click "Add to App"; select an app and category; toggle the "Top Rated" checkbox; confirm; verify a success message is shown and the assignment is created via the content API.

**Acceptance Scenarios**:

1. **Given** the user clicks "Add to App" in the detail modal, **When** the assign panel opens, **Then** a list of available apps is shown in a dropdown.
2. **Given** the user selects an app, **When** the app is chosen, **Then** a category dropdown populates with that app's available categories.
3. **Given** the user selects an app and category, **When** they toggle the "Top Rated" checkbox and confirm, **Then** the image is assigned to the selected app/category with the top-rated flag, and a success toast or confirmation message is displayed.
4. **Given** no apps exist in the system, **When** the assign panel opens, **Then** an instructional message is shown: "No apps available — create an app first."
5. **Given** the assignment fails due to a server error, **When** the confirm action is attempted, **Then** an error message is shown and the panel remains open for retry.
6. **Given** the selected image already exists in the selected category, **When** the user confirms the assignment, **Then** the system blocks the assignment and displays "Already added to this category" — no duplicate record is created.

---

### User Story 5 - Download Image to Device (Priority: P5)

A logged-in admin, from the image detail modal, clicks "Download to Device". The system records the download with the Unsplash API (required by their terms of service) and immediately initiates a browser download of the full-resolution image file.

**Why this priority**: Download is a secondary action — simpler than assign-to-app, but still requires Unsplash ToS compliance. Depends on the detail modal (US3).

**Independent Test**: Open the detail modal; click "Download to Device"; verify a browser file download begins for the full-resolution image; verify the backend registered the download with Unsplash.

**Acceptance Scenarios**:

1. **Given** the user clicks "Download to Device", **When** the action completes, **Then** the browser begins downloading the full-resolution image with the original file name.
2. **Given** the download is initiated, **When** the backend registers the download, **Then** the registration happens silently without any visible interruption to the user.
3. **Given** the Unsplash registration fails, **When** the download is attempted, **Then** the browser download still proceeds — the registration failure is logged server-side but does not block the user.

---

### Edge Cases

- What happens when the Unsplash API rate limit is reached? → Display a user-friendly banner: "Image service temporarily unavailable — please try again shortly." No raw error codes shown.
- What happens when a category has zero images? → Show an empty state within the grid with a message prompting the user to try another category.
- What happens if the image fails to load in the detail modal? → Show a broken-image placeholder with a retry option.
- What happens when the "Load More" request fails mid-scroll? → Show an inline error message below the existing grid with a retry button; do not clear the already-loaded photos.
- What happens if the user selects an app but its category list is empty? → Show an empty state in the category dropdown: "No categories — add a category to this app first."
- What happens in RTL (Arabic) layout? → All UI elements must mirror correctly: category chips scroll right-to-left, modal layout flips, text aligns right.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST display a horizontally scrollable row of image category chips at the top of the Unsplash Browser page, loaded from the backend.
- **FR-002**: Selecting a category chip MUST load a paginated grid of photos from that category, replacing any previously displayed grid.
- **FR-003**: The system MUST provide a debounced search bar (300ms delay) that, when typed in, fetches matching images and deselects any active category chip.
- **FR-004**: Clearing the search bar MUST restore the category view with the last selected category (or the first available category by default).
- **FR-005**: The image grid MUST support "Load More" or infinite scroll to append additional pages of results without reloading the page.
- **FR-006**: Skeleton loading cards MUST be displayed in the grid during any fetch operation (initial load, category switch, search, load more).
- **FR-007**: Each image card in the grid MUST display: photo thumbnail, photographer name, and download count.
- **FR-008**: Clicking any image card MUST open a detail modal showing: full-size photo preview, photographer name (linked to their Unsplash profile in a new tab), download count, and "Add to App" and "Download to Device" action buttons.
- **FR-009**: The "Add to App" flow MUST allow the user to select an app, then a category within that app, and optionally mark the image as "Top Rated", before confirming the assignment.
- **FR-010**: On confirming "Add to App", the system MUST create the image assignment by calling `POST /api/v1/content/images` (a new endpoint built as part of this feature) with the image URL, photographer credit, app ID, category ID, and top-rated flag, then show a success confirmation.
- **FR-010a**: The system MUST prevent duplicate assignments — if the same Unsplash photo (identified by its unique ID) already exists in the selected category, the backend MUST reject the request with a clear error and the UI MUST display "Already added to this category".
- **FR-011**: Clicking "Download to Device" MUST silently register the download with the external image provider (ToS compliance) and then initiate a browser file download of the full-resolution image.
- **FR-012**: If the download registration fails, the file download MUST still proceed; the failure is logged server-side only.
- **FR-013**: The photographer credit (name + profile link) MUST be visible on every image detail view as required by the external image provider's terms.
- **FR-014**: All Unsplash API credentials MUST be stored on the server only; no keys are exposed to the browser.
- **FR-015**: All image browsing, search, and assign actions MUST be accessible to authenticated users only.
- **FR-016**: The empty state MUST be displayed when a category or search query returns zero results, with a helpful message.
- **FR-017**: All UI text MUST be available in English and Arabic; the layout MUST render correctly in both LTR and RTL directions.

### Key Entities

- **UnsplashCategory**: A topic or collection from the external image library — includes a unique ID, display name, and cover image.
- **UnsplashPhoto**: A photo from the external library — includes unique ID, thumbnail URL, full-resolution URL, photographer name, photographer profile link, download count, and dimensions.
- **ImageAssignment**: The act of assigning an external photo to an app category — links to an App, a Category, the external photo URL, photographer credit, and an optional "Top Rated" flag.
- **App**: An existing entity in the system representing a mobile wallpaper application.
- **Category**: An existing entity in the system representing a grouping of images within an App.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Category chips load and display within 2 seconds of the page opening.
- **SC-002**: Switching between category chips displays the new category's photos within 2 seconds.
- **SC-003**: Search results begin appearing within 1 second after the 300ms debounce period ends (total: ~1.3 seconds from the last keystroke).
- **SC-004**: "Load More" appends the next page of photos within 1.5 seconds of the trigger.
- **SC-005**: Users can complete the full "find image → assign to app" workflow in under 90 seconds.
- **SC-006**: 100% of image detail views display the photographer credit with a working profile link.
- **SC-007**: All error states (rate limit, network failure, empty results, assign failure) display a human-readable message with no raw error codes.
- **SC-008**: The page renders and functions correctly in both LTR (English) and RTL (Arabic) layouts, verified across all views.

## Clarifications

### Session 2026-03-09

- Q: Does `POST /api/v1/content/images` already exist in the backend, or does it need to be built? → A: Build it as part of this feature — new minimal endpoint accepting image URL, photographer credit, app ID, category ID, and top-rated flag.
- Q: Should the system allow the same image to be assigned to the same app/category more than once? → A: Prevent duplicates — block assignment and show "Already added to this category" if the same Unsplash image ID already exists in the target category.

## Assumptions

- The content management API (`POST /api/v1/content/images`) will be built as part of this feature — a new minimal endpoint accepting: source image URL, photographer name, photographer profile URL, app ID, category ID, and a top-rated boolean flag.
- "Categories" in the Unsplash context refers to Unsplash Topics (curated topic collections available via the Unsplash API); these are not the same as the App Categories in the Wallpaper Studio system.
- The first available Unsplash category is pre-selected on page load so the grid is never empty by default.
- Download count refers to the total number of times the photo has been downloaded on Unsplash (a field available in the Unsplash API photo object).
- App and Category data for the "Add to App" panel are fetched from the existing Wallpaper Studio backend.
- "Top Rated" is a boolean flag stored on the image assignment record indicating the image is featured or highlighted within the category.
- Infinite scroll vs. "Load More" button: the implementation defaults to a "Load More" button for reliability and accessibility; infinite scroll is an optional enhancement.
- Pagination uses cursor-based or page-number loading as supported by the external API (page-number, 20 per page default).
