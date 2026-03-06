# Feature Specification: AI Image Generation

**Feature Branch**: `003-ai-image-gen`
**Created**: 2026-03-06
**Status**: Draft
**Input**: User description: "Add an AI Image Generation page to the existing dashboard"

## Clarifications

### Session 2026-03-06

- Q: When an admin saves a generated image to an app, does the backend download and permanently host the image file, or only store the URL reference pointing to the AI provider's servers? → A: Upload to Cloudinary and store the permanent Cloudinary URL (no dependency on AI provider URL lifetime).
- Q: Should the system keep a browsable history of previous AI generation requests? → A: Yes — every generation is stored in the database (Cloudinary URL + metadata); admin can browse and reuse past generated images.
- Q: Should the system enforce a limit on how many images can be generated within a time window? → A: Yes — soft daily limit of 50 images; show a warning when approaching the limit, block generation when exceeded.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Generate AI Wallpaper Image (Priority: P1)

An admin opens the AI Generation page, fills in a text description of the desired wallpaper, selects a visual style, output size, and an AI provider, then clicks Generate. The system produces an image and uploads it to the image hosting service. The admin sees a preview of the result.

**Why this priority**: Core value of the feature — without the ability to generate an image, nothing else works.

**Independent Test**: Can be fully tested by navigating to the generation page, submitting the form, and verifying an image is returned and displayed.

**Acceptance Scenarios**:

1. **Given** the admin is logged in and on the AI Generation page, **When** they enter a prompt, select a style, size, and provider, and click Generate, **Then** a loading state is shown and the generated image appears within an acceptable wait time.
2. **Given** the admin submits a form missing the required prompt field, **When** they click Generate, **Then** a validation error is displayed and no generation request is made.
3. **Given** the admin submitted a form with the same inputs within the last 5 minutes, **When** they click Generate again, **Then** the previously generated image is returned instantly without calling the external AI service again.
4. **Given** the AI provider returns an error, **When** generation fails, **Then** an error message is displayed and the admin can retry.

---

### User Story 2 - Save Generated Image to an App (Priority: P2)

After generating an image, the admin assigns it to a specific mobile application and category. They can also mark it as "Top Rated" so it appears prominently to mobile users. The image URL (hosted on the image hosting service) is saved to the content library upon confirmation.

**Why this priority**: Without a way to save and assign the image, the generated content has no path to reach end users. This is the primary content-management action after generation.

**Independent Test**: Can be tested end-to-end by generating an image, opening the "Add to App" modal, selecting an app and category, and confirming — then verifying the image appears in the content library with a permanent URL.

**Acceptance Scenarios**:

1. **Given** an image has been generated, **When** the admin clicks "Add to App", **Then** a modal opens showing a list of available apps and a category selector.
2. **Given** the modal is open, **When** the admin selects an app, a category, optionally checks "Top Rated", and confirms, **Then** the image is saved with its permanent hosted URL and a success message is shown.
3. **Given** the modal is open with no app selected, **When** the admin clicks Confirm, **Then** a validation error is displayed and the image is not saved.

---

### User Story 3 - Download Generated Image (Priority: P3)

The admin downloads the generated image directly to their local device for offline use or external workflows.

**Why this priority**: Useful but secondary — the admin can still work productively (assigning images to apps) without this capability.

**Independent Test**: Can be tested by generating an image and clicking Download, verifying the image file is saved to the device.

**Acceptance Scenarios**:

1. **Given** an image has been generated, **When** the admin clicks "Download", **Then** the image file is saved to the device's download location.

---

### User Story 4 - Browse and Reuse Past Generations (Priority: P4)

The admin opens a generation history panel showing all previously generated images (with their prompts, styles, and sizes). They can select a past image to preview it again or reuse it — either assigning it to an app or downloading it — without regenerating.

**Why this priority**: Avoids wasted AI calls for recurring content needs; gives the admin a record of what has been produced. Lower priority than generation itself.

**Independent Test**: Can be tested by generating at least two images across separate sessions, then opening the history panel and verifying both appear with correct metadata.

**Acceptance Scenarios**:

1. **Given** the admin has previously generated one or more images, **When** they open the history view, **Then** all past generated images are displayed with their prompt, style, size, provider, and creation date.
2. **Given** the history is showing, **When** the admin selects a past image, **Then** they can "Add to App" or "Download" it using the same actions available for a freshly generated image.
3. **Given** no images have been generated yet, **When** the admin opens the history view, **Then** an empty state message is shown.

---

### Edge Cases

- What happens when the external AI service is unavailable or times out?
- How does the system handle extremely long prompts (over the 500-character limit)?
- What if the selected category or app is deleted between page load and form submission?
- What if the admin navigates away mid-generation — is the request cancelled or completed in the background?
- What if no categories or apps exist yet — how does the form degrade gracefully?
- What happens if the image hosting upload fails after the AI provider successfully returns an image?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a dedicated page for AI-powered wallpaper image generation, accessible from the sidebar navigation.
- **FR-002**: The generation form MUST require a text description (prompt) of up to 500 characters before submission.
- **FR-003**: Admin MUST be able to select a visual style from a predefined set (e.g., Minimalist, Abstract, Nature, Dark, Neon, Vintage).
- **FR-004**: Admin MUST be able to select an output size (Portrait 1080×1920, Square 1080×1080, Landscape 1920×1080, 4K 2160×3840).
- **FR-005**: Admin MUST be able to choose between two AI generation providers (Gemini Pro and Nano Banana 2) for each generation request.
- **FR-006**: Admin MUST be able to load available categories from the content library to use as a tag when saving images.
- **FR-007**: System MUST display a loading indicator during image generation.
- **FR-008**: System MUST display the generated image in a large preview with a zoom/fullscreen option.
- **FR-009**: System MUST return a cached result for duplicate requests (same prompt, style, and size) submitted within 5 minutes.
- **FR-010**: System MUST allow the admin to regenerate an image using the same form values without re-entering them.
- **FR-011**: System MUST allow the admin to assign a generated image to a selected mobile app and category via a modal dialog.
- **FR-012**: The "Add to App" modal MUST include an option to mark the image as "Top Rated".
- **FR-013**: System MUST allow the admin to download the generated image to their local device.
- **FR-014**: System MUST display an error notification when image generation fails.
- **FR-015**: All page labels, form fields, buttons, and messages MUST be fully localized in English and Arabic, with correct RTL layout in Arabic mode.
- **FR-016**: The available styles and sizes MUST be retrievable from the backend to allow future updates without frontend changes.
- **FR-017**: The generation endpoint MUST be accessible only to authenticated admin users.
- **FR-018**: After successful AI generation, the system MUST upload the image to the image hosting service (Cloudinary) and return the permanent hosted URL to the frontend.
- **FR-019**: The permanent hosted URL MUST be the URL stored in the content library when the admin saves the image to an app — not the AI provider's original URL.
- **FR-020**: Every completed generation MUST be persisted in the database with its Cloudinary URL, prompt, style, size, provider, and creation timestamp.
- **FR-021**: The admin MUST be able to view a browsable history of all past generated images, including their metadata.
- **FR-022**: From the history view, the admin MUST be able to perform the same "Add to App" and "Download" actions as on a freshly generated image.
- **FR-023**: The history view MUST display an empty state message when no generations have been made yet.
- **FR-024**: The system MUST enforce a daily generation limit of 50 images; generation MUST be blocked once this limit is reached for the day.
- **FR-025**: When the admin has used 80% or more of the daily generation limit, the system MUST display a visible warning indicating the remaining count.
- **FR-026**: The daily generation counter MUST reset at midnight (start of a new calendar day).

### Key Entities

- **GenerationRequest**: Represents a single AI image generation job — contains the prompt, style, size, chosen provider, and resulting hosted image URL. Persisted to the database upon successful completion.
- **Style**: A named visual style option (e.g., Minimalist, Abstract) that can be applied to a generation request.
- **Size**: A supported output resolution (width × height) for wallpaper images.
- **GeneratedImage**: The output of a generation request — includes the permanent Cloudinary-hosted URL and metadata (provider, timestamp, prompt used). Stored in the database and browsable from the history view.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Admin can go from an empty form to viewing a generated image in a single uninterrupted flow with no page reloads.
- **SC-002**: Repeated identical requests within 5 minutes return a result visibly faster than the original generation (indicating cache use).
- **SC-003**: 100% of required form fields (prompt, style, size) show validation errors when submitted empty.
- **SC-004**: Admin can successfully assign a generated image to an app and have it appear in the content library in the same session, with a permanent URL that remains accessible after the session ends.
- **SC-005**: All UI text renders correctly in both English (left-to-right) and Arabic (right-to-left) layouts with no truncation or overlap.
- **SC-006**: Generation error states are shown with a descriptive message within 3 seconds of the failure occurring.
- **SC-007**: When the daily limit is reached, the Generate button is disabled and a clear blocking message is shown. When 40–49 images have been generated that day, a warning with the remaining count is visible.

## Assumptions

- The platform already has a concept of "apps" and "categories" accessible via existing backend endpoints.
- The "content library" (POST /api/v1/content/images) endpoint exists or will be created as part of this feature's backend work.
- Only authenticated admins can access the generation page; unauthenticated users are redirected to login.
- Style and size lists are relatively static and cached on the frontend after first load; no real-time updates are needed.
- "Nano Banana 2" is a valid AI image generation service with an accessible API; integration details will be resolved in the planning phase.
- The image hosting service (Cloudinary) credentials are configured as backend environment variables and are never exposed to the frontend or stored in source control.
- The 500-character prompt limit is a hard constraint enforced at both the UI and API levels.
- The upload to the image hosting service happens on the backend, not directly from the frontend.
