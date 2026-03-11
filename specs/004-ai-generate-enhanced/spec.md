# Feature Specification: AI Image Generation Enhanced UI

**Feature Branch**: `004-ai-generate-enhanced`
**Created**: 2026-03-08
**Status**: Draft
**Continues from**: SPEC 003 (AI Image Generation — core backend + basic UI complete)

---

## Overview

Upgrade the AI image generation page from a basic form into a professional wallpaper creation studio. The enhanced UI gives content creators precise control over every generation parameter while providing real-time feedback, smart defaults, and a polished workflow — matching the design reference provided.

---

## Clarifications

### Session 2026-03-08

- Q: Do quality tiers consume different amounts of daily quota? -> A: Display-only. 1 generation = 1 quota regardless of quality tier. No backend quota changes needed.
- Q: When batch count exceeds remaining quota, should the system refuse or generate partial? -> A: Pre-check and refuse. Show "Insufficient credits" if remaining quota < batch count.
- Q: How should the Reference Image influence AI generation? -> A: Send the reference image to Gemini multimodal to auto-describe its style/colors/composition, then merge that description into the generation prompt.
- Q: Should the 37 styles be displayed as a flat list or grouped by category? -> A: Grouped by 6 categories with collapsible section headers.
- Q: Where should the reference image be processed? -> A: Client uploads file to a backend endpoint; backend stores temporarily and processes with Gemini multimodal during generation.

---

## User Scenarios & Testing

### User Story 1 — Describe & Generate a Wallpaper (Priority: P1)

A content creator opens the AI Generate page, writes a detailed prompt, selects a visual style, picks an aspect ratio, and clicks Generate. A full-screen loading animation plays, and the resulting image appears in the preview panel.

**Why this priority**: Core generation flow is the primary value. All other features build on this.

**Independent Test**: Write a prompt, select Cinematic style, keep default 9:16 ratio, click Generate — image loads in preview within 30 seconds.

**Acceptance Scenarios**:

1. **Given** the page loads, **When** the user types a prompt of 20+ characters, **Then** the prompt readiness checklist marks "Prompt written" green.
2. **Given** a style is selected and prompt is valid, **When** the user clicks Generate, **Then** a full-screen modal appears with animated progress steps.
3. **Given** generation completes, **When** the modal closes, **Then** the generated image appears in the preview area with download and add-to-app actions.
4. **Given** the user clicks "AI Enhance", **When** the prompt has any content, **Then** professional wallpaper suffixes are appended to the prompt text.

---

### User Story 2 — Batch Generation (Priority: P2)

A creator wants 4 variations of the same prompt. They select batch count 4, click Generate, and the system calls the API 4 times sequentially showing "Generating 2/4..." progress. All results are shown in the preview area and saved to history.

**Why this priority**: Batch generation multiplies productivity and is a key differentiator.

**Independent Test**: Select batch=4, generate — 4 images are produced sequentially, modal shows correct progress count.

**Acceptance Scenarios**:

1. **Given** batch is set to 4, **When** Generate is clicked, **Then** the modal shows "Generating 1/4", then "2/4", etc. as each completes.
2. **Given** batch completes, **When** all images are done, **Then** the most recent image shows in the main preview and all 4 are saved to generation history.
3. **Given** one image in a batch fails, **When** the batch continues, **Then** the failure is noted but remaining images still generate.

---

### User Story 3 — Advanced Prompt Customisation (Priority: P2)

A creator wants to control the dominant colors, add a quote overlay, and lock a seed for reproducibility. They use the Advanced Options section to set these parameters before generating.

**Why this priority**: Power users expect fine-grained control; these options directly improve output quality.

**Independent Test**: Enable Text in Image toggle, enter "Stay Curious", select Bottom position, set seed to 42 — these values are reflected in the prompt sent to the API.

**Acceptance Scenarios**:

1. **Given** the Text in Image toggle is OFF, **When** the user toggles it ON, **Then** text input, position selector, and style selector appear.
2. **Given** 2 colors are selected in Color Palette Lock, **When** the request is made, **Then** the prompt includes "dominant colors: #xxxxxx, #xxxxxx".
3. **Given** a seed is entered and the Lock button is clicked, **When** the user clicks Regenerate, **Then** the same seed is reused.
4. **Given** Advanced Options section, **When** user clicks the section header, **Then** it collapses/expands smoothly.

---

### User Story 4 — Target Audience & Quality Selection (Priority: P3)

A creator targeting teens selects the Teens audience chip and High quality. The system appends the audience tag to the prompt and uses the quality-mapped prompt suffix.

**Why this priority**: Audience and quality metadata improve output relevance; lower priority as defaults cover most use cases.

**Independent Test**: Select "Gaming" audience and "Ultra HD" quality, generate — confirm prompt contains "target audience: gaming" and the Ultra HD suffix.

**Acceptance Scenarios**:

1. **Given** an audience chip is selected, **When** the request is sent, **Then** "target audience: [audience]" is appended to the prompt.
2. **Given** Ultra HD quality is selected, **When** generating, **Then** prompt includes "photorealistic, ultra-detailed, 16K resolution, award-winning photography".
3. **Given** High quality (default), **When** generating, **Then** prompt includes "ultra-detailed, 8K resolution".

---

### User Story 5 — Stats & Quota Feedback (Priority: P3)

A creator opens the page and immediately sees their daily stats (total generated, credits used, quality score, avg. time) and the quota bar with countdown to midnight reset.

**Why this priority**: Feedback and transparency improve the experience but do not block generation.

**Independent Test**: Open the page — stats row shows 4 cards populated from API data, quota bar reflects today's usage.

**Acceptance Scenarios**:

1. **Given** the page loads, **When** quota data is fetched, **Then** the progress bar fills proportionally and the countdown shows "Resets in Xh Ym".
2. **Given** the stats row renders, **When** data is available, **Then** all 4 cards show current values.

---

### User Story 6 — Reference Image Influence (Priority: P3)

A creator uploads a reference image (or pastes a URL) to guide the AI generation. The system sends the image to Gemini multimodal to extract a description of its style, colors, and composition, then merges that description into the generation prompt.

**Why this priority**: Reference-based generation adds creative control but is an enhancement over text-only prompting.

**Independent Test**: Upload a sunset photo, select "Color Palette" influence type, generate — confirm the prompt includes color/style descriptors extracted from the reference image.

**Acceptance Scenarios**:

1. **Given** the Reference Image section shows three tabs (Upload File, Paste URL, None), **When** the user selects "Upload File", **Then** a file picker or drag-and-drop zone appears.
2. **Given** the user uploads an image file, **When** the file is accepted, **Then** a thumbnail preview is shown with a remove button.
3. **Given** the user selects "Paste URL" and enters a valid image URL, **When** the URL is validated, **Then** a thumbnail preview loads from the URL.
4. **Given** a reference image is set and influence type is selected, **When** Generate is clicked, **Then** the system sends the reference image to Gemini multimodal, extracts relevant descriptors, and merges them into the generation prompt.
5. **Given** the user selects an influence type (Color Palette / Composition / Style / All), **When** the AI description is generated, **Then** only the relevant aspects are included in the prompt.

---

### Edge Cases

- What happens when the prompt reaches 500 characters? The counter turns red and the textarea stops accepting input.
- What happens when quota is 0? The Generate button is disabled and a quota-exceeded message is shown.
- What happens when batch count exceeds remaining quota? The Generate button is disabled with "Insufficient credits" — the batch is refused entirely (no partial generation).
- What happens if generation fails mid-batch? The failed item is skipped (logged), the batch count reflects actual completions.
- What happens when the device preset is selected? The aspect ratio card updates to match the nearest supported ratio.
- What happens when the user selects "Custom" ratio? Width and height pixel inputs appear inline.
- What happens if AI Enhance is clicked on an empty prompt? The button does nothing (or shows a brief inline hint).
- What happens if the reference image upload fails or the URL is invalid? An error message is shown inline and the reference is cleared; generation can proceed without it.
- What happens if the reference image exceeds the size limit? The upload is rejected with a message indicating the maximum allowed file size.

---

## Requirements

### Functional Requirements

**Prompt & Description**
- **FR-001**: The prompt textarea MUST enforce a 500-character maximum with a live character counter showing "X / 500".
- **FR-002**: The character counter MUST change color: neutral (0-399), yellow warning (400-479), red danger (480-500).
- **FR-003**: The "AI Enhance" button MUST append a hardcoded professional suffix to the existing prompt text when clicked (only if prompt is non-empty).
- **FR-004**: The prompt checklist MUST auto-update in real-time based on prompt content (length >= 20 chars, keywords indicating subject and mood).
- **FR-005**: The system MUST always inject these into the Gemini request without user input: negative keywords ("faces, text, watermark, logo, UI elements, blurry, low quality, distorted, cropped") and quality suffix ("no text, no UI elements, full bleed image, suitable for mobile wallpaper, high quality").

**Visual Style**
- **FR-006**: The style selector MUST display 37 styles grouped by 6 collapsible category sections (Original, Cultural & Historical, Artistic & Historical, Scientific & Technical, Specialized Nature, Modern & Innovative) with emoji + label chips inside each section.
- **FR-007**: Only one style MUST be selectable at a time; selected chip is visually highlighted.
- **FR-008**: The `ai.config.ts` styles list MUST include all 37 styles with id, label, and emoji fields.

**Aspect Ratio & Device Presets**
- **FR-009**: The aspect ratio picker MUST show 4 visual cards: 9:16 (default), 1:1, 16:9, Custom.
- **FR-010**: Selecting "Custom" MUST reveal width and height pixel inputs.
- **FR-011**: The device preset dropdown MUST list 8 devices across iPhone, Samsung, and Google; selecting one MUST auto-set the nearest aspect ratio.

**Batch Generation**
- **FR-012**: The batch selector MUST offer 1 / 2 / 4 / 8 counts and display the total credit cost (display-only; actual quota cost is 1 per image regardless of quality tier).
- **FR-013**: Batch generation MUST call the generate API sequentially (not in parallel) and show "Generating X/N..." progress in the modal.
- **FR-035**: The system MUST pre-check remaining quota before starting a batch; if remaining quota < batch count, the Generate button MUST be disabled and an "Insufficient credits" message MUST be shown.

**Output Quality**
- **FR-014**: Three quality tiers MUST be selectable: Standard, High (default), Ultra HD.
- **FR-015**: Each quality tier MUST append its corresponding suffix to the Gemini prompt: Standard (none), High ("ultra-detailed, 8K resolution"), Ultra HD ("photorealistic, ultra-detailed, 16K resolution, award-winning photography").

**Advanced Options**
- **FR-016**: The Advanced Options section MUST be collapsible via a toggle/click on the section header.
- **FR-017**: Text in Image toggle MUST reveal text input, position selector (Top/Center/Bottom), and text style selector (Minimal/Bold/Elegant/Neon) when enabled.
- **FR-018**: Enabled text overlay MUST be appended to the prompt in the format: "include text '[text]' positioned at [position] in [style] style".
- **FR-019**: Seed control MUST include a number input, a random-seed button (fills with 0-999999 random), and a lock button (preserves seed across regenerations).
- **FR-020**: Color Palette Lock MUST allow up to 4 colors via native color picker swatches; selected colors MUST be appended to the prompt as "dominant colors: #hex, #hex".

**Reference Image**
- **FR-021**: The Reference Image section MUST show three tabs: Upload File, Paste URL, None (default).
- **FR-036**: Upload File tab MUST accept image files (JPEG, PNG, WebP) up to 5 MB via file picker or drag-and-drop. The file MUST be uploaded to a dedicated backend endpoint that stores it temporarily.
- **FR-037**: Paste URL tab MUST accept a valid image URL and display a thumbnail preview upon validation. The URL MUST be sent to the backend for processing.
- **FR-038**: When a reference image is provided, the backend MUST send it to Gemini multimodal to auto-describe its visual characteristics (style, colors, composition, mood) and merge relevant descriptors into the generation prompt.
- **FR-039**: The user MUST be able to select an influence type (Color Palette, Composition, Style, All) to filter which aspects of the AI-extracted description are merged into the generation prompt.
- **FR-040**: A strength slider (Low / Medium / High) MUST control how prominently the reference description is weighted in the final prompt.
- **FR-041**: A thumbnail preview of the selected/uploaded reference image MUST be shown with a remove/clear button.

**Target Audience**
- **FR-022**: The audience selector MUST show 9 chips (General, Kids, Teens, Professional, Premium, Gaming, Nature, Art, Abstract) with single selection.
- **FR-023**: The selected audience MUST be appended to the prompt as "target audience: [audience]".

**Stats & Quota**
- **FR-024**: A stats row MUST show 4 cards: Total Generated (from history API), Credits Used (from quota API), Avg. Quality Score (static 94%), Avg. Generation Time (tracked locally in session).
- **FR-025**: A quota bar card MUST show a progress bar (used/limit) and a countdown timer to midnight reset.

**Generate Animation**
- **FR-027**: Clicking Generate MUST display a full-screen modal with an animated progress bar cycling through steps: "Analyzing prompt..." -> "Sending to Gemini API..." -> "Generating image..." -> "Uploading to Cloudinary..." -> "Done!".
- **FR-028**: The modal MUST close automatically after the final step completes.

**Wallpaper Tips Panel**
- **FR-032**: A static tips card MUST appear in the sidebar with 5 professional wallpaper creation tips (read-only).

**Exclusions**
- **FR-033**: The Safe Zone Preview (phone frame with icon grid) MUST NOT be implemented.
- **FR-034**: The negative prompt input field MUST NOT be exposed to users.

### Key Entities

- **GenerationRequest**: prompt (enhanced), style (one of 37), size (from ratio), quality suffix, audience tag, text overlay, seed, color palette, batchCount, referenceImage (optional)
- **GenerationSession**: tracks batch progress, per-session avg generation time
- **QuotaState**: used, limit, remaining, resetsAt (drives stats row + quota bar)
- **HistoryItem**: existing entity from SPEC 003, used for total count
- **ReferenceImage**: source (file | url), data (File object or URL string), influenceType (colorPalette | composition | style | all), strength (low | medium | high)

---

## Success Criteria

### Measurable Outcomes

- **SC-001**: Content creators can configure and submit a generation request (including style, ratio, quality, and audience) in under 60 seconds from page load.
- **SC-002**: Batch generation of 4 images completes with correct sequential progress display and all 4 results saved to history.
- **SC-003**: The character counter and AI Enhance button work correctly across all prompt lengths (0 to 500 chars).
- **SC-004**: All 37 styles appear in the selector grouped by category, and the correct style value is sent with every generation request.
- **SC-005**: The generate animation modal appears within 100ms of clicking Generate and closes within 1 second of the API response arriving.
- **SC-006**: Advanced options (text overlay, seed, color palette, reference image) correctly modify the final prompt sent to the AI provider — verifiable by inspecting network requests.
- **SC-007**: The stats row and quota bar populate from real API data on every page load; the countdown timer updates every minute.
- **SC-008**: Reference image upload/URL flow works end-to-end: image is sent to Gemini multimodal, description is extracted, and relevant aspects are merged into the generation prompt based on selected influence type.

---

## Assumptions

- **A-001**: The existing SPEC 003 backend (generate endpoint, quota endpoint, history endpoint, styles config) is fully functional — this spec extends the frontend and adds reference image processing on the backend.
- **A-002**: "Average Quality Score" is displayed as a static 94% placeholder; no quality scoring API exists yet.
- **A-003**: "Average Generation Time" is computed from durations measured in the current browser session only — not persisted.
- **A-004**: The color picker uses the native browser `<input type="color">` — no third-party color picker library is introduced.
- **A-005**: Seed control is cosmetic in Gemini (Gemini 2.5 Flash does not support deterministic seed) — the seed value is noted in the prompt metadata only.
- **A-006**: Reference Image is uploaded to a backend endpoint (or URL is sent). The backend uses Gemini multimodal (text + image input) to generate a description, which is then filtered by influence type and merged into the image generation prompt. The reference image is NOT passed directly to Imagen.
- **A-007**: All new i18n keys are added to both `en/common.json` and `ar/common.json` under the existing `aiGenerate` namespace.
- **A-008**: The 37 backend style IDs use lowercase slugs organized in 6 categories: Original (12), Cultural & Historical (5), Artistic & Historical (5), Scientific & Technical (5), Specialized Nature (4), Modern & Innovative (5).
- **A-009**: Reference image file uploads are limited to 5 MB and accepted formats are JPEG, PNG, and WebP.

---

## Out of Scope

- Safe Zone Preview (phone frame overlay)
- Persistent favorite color palettes (saved across sessions)
- Real quality tier differentiation at the API level (all map to same Gemini model)
- Push notifications or email when batch generation completes
- Readiness Check sidebar section (removed per user request)
- Recent Outputs mini gallery sidebar section (removed per user request)
