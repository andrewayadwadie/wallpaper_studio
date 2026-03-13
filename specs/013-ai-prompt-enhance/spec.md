# Feature Specification: AI Generation — Unlimited Prompt & Wallpaper System Prompt

**Feature Branch**: `013-ai-prompt-enhance`
**Created**: 2026-03-13
**Status**: Draft
**Based on**: SPEC 004 — AI Generate Enhanced (extends the AI generation page)

## Overview

Two focused improvements to the AI image generation page: (1) the prompt text field currently enforces a character limit — this limit is removed entirely so creators can write as long and detailed a prompt as needed. (2) The "AI Enhance" button currently appends generic style suffixes — it is updated to prepend a fixed, comprehensive wallpaper specialist system prompt that instructs the AI to produce portrait-oriented, 4K-quality, edge-to-edge wallpapers with no device frames, borders, or watermarks.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Write an Unlimited-Length Prompt (Priority: P1)

A content creator wants to write a highly detailed prompt describing scene, mood, color palette, lighting, subject, and composition. They type freely into the prompt field — the input continues accepting characters with no limit enforced. No error or truncation warning appears regardless of how much text is entered.

**Why this priority**: The character limit is actively blocking power users from writing detailed prompts. Removing it is a direct productivity unlock.

**Independent Test**: Paste a prompt of 2,000+ characters into the prompt field. Confirm no error message, no character counter turning red, no disabled Generate button due to length, and the full text is sent to the generation service.

**Acceptance Scenarios**:

1. **Given** the prompt field is visible, **When** the user types or pastes more than the previous limit (e.g., 500+ characters), **Then** the field continues accepting input with no truncation, no error badge, and no warning message.
2. **Given** a very long prompt (2,000+ characters) is entered, **When** the user clicks Generate, **Then** the full prompt text is used for generation — none of it is cut off.
3. **Given** a very long prompt, **When** the prompt field is visible, **Then** the field scrolls or expands to show the content rather than clipping it.
4. **Given** the prompt field has a very long entry, **When** the user clicks "AI Enhance", **Then** the system prompt is prepended to the full existing text without truncating any of it.

---

### User Story 2 — AI Enhance Produces Wallpaper-Optimised Output (Priority: P1)

A creator clicks the "AI Enhance" button with any prompt in the field. The button prepends the complete wallpaper specialist system prompt to the existing prompt text before sending to the AI service. The resulting enhanced prompt enforces portrait 9:16 orientation, 4K quality, edge-to-edge fill, and prohibits device frames, watermarks, borders, and UI elements.

**Why this priority**: The current AI Enhance appends generic suffixes that do not guarantee wallpaper-specific output. The new system prompt is the core quality improvement.

**Independent Test**: Enter "sunset over mountains" in the prompt field. Click "AI Enhance". Confirm the prompt field now contains the full wallpaper specialist system prompt text followed by "sunset over mountains". Generate — confirm the produced image is portrait orientation, fills the entire canvas, and has no device frame or border.

**Acceptance Scenarios**:

1. **Given** any text in the prompt field, **When** the user clicks "AI Enhance", **Then** the wallpaper specialist system prompt is prepended to the existing text, separated by a newline.
2. **Given** an empty prompt field, **When** the user clicks "AI Enhance", **Then** the wallpaper system prompt is inserted as the prompt text on its own.
3. **Given** the system prompt has been prepended, **When** the user reads the prompt field, **Then** the full system prompt text is visible at the top and the original user prompt text is preserved below it.
4. **Given** the user clicks "AI Enhance" a second time on already-enhanced text, **Then** the system prompt is NOT duplicated — if the text already starts with the system prompt, the button is a no-op or replaces it without doubling.

---

### Edge Cases

- What if the prompt field already contains the system prompt (user clicked AI Enhance twice)? → Detect the prefix and skip adding it again; the prompt is not duplicated.
- What if the user has no text and clicks AI Enhance, then types their own prompt? → The system prompt remains at the top; the user's additions go below it.
- What if a very long prompt + system prompt combined exceeds the AI service's input limit? → The service returns an error; the existing error handling displays a user-friendly message. No client-side truncation is added.
- What happens to the "AI Enhance" button visual state while enhancement is processing? → If AI Enhance is instant (client-side text injection), no loading state is needed. If it calls a backend service, a loading spinner appears on the button.

---

## Requirements *(mandatory)*

### Functional Requirements

**Unlimited Prompt Field**

- **FR-001**: The prompt text field MUST accept input of any length — no maximum character count is enforced.
- **FR-002**: The prompt field MUST NOT display a character counter, character limit warning, or error state based on text length alone.
- **FR-003**: The prompt field MUST scroll or auto-expand vertically to accommodate long input without clipping visible text.
- **FR-004**: The full prompt text (regardless of length) MUST be transmitted to the generation service without truncation.

**AI Enhance — Wallpaper System Prompt**

- **FR-005**: When the user clicks "AI Enhance", the following fixed system prompt MUST be prepended to the current prompt field content:

  > You are a mobile wallpaper image generation specialist. Your sole purpose is to generate stunning, ultra-high quality wallpapers optimized for smartphone displays.
  >
  > STRICT TECHNICAL REQUIREMENTS — NEVER VIOLATE THESE:
  >
  > Dimensions & Format: Generate images in PORTRAIT orientation only (9:16 aspect ratio). Resolution: 1080x1920 minimum, target 4K quality (2160x3840). Fill the ENTIRE canvas edge-to-edge with visual content. NO borders, NO frames, NO device mockups, NO phone frame overlays. NO white space, NO padding, NO margins on any edge. The image must bleed completely to all four corners.
  >
  > Quality Standards: Ultra-sharp 4K clarity throughout the entire image. Rich, vibrant colors with deep contrast. Photorealistic or hyper-detailed artistic rendering. No blur except intentional artistic depth-of-field effects. No compression artifacts, no pixelation.
  >
  > Absolute Prohibitions: NO phone/device frame or mockup. NO watermarks of any kind. NO text overlays or UI elements. NO white or colored borders. NO letterboxing or pillarboxing. NO rounded corners suggesting a device screen. NO shadows suggesting the image is placed on a surface.
  >
  > OUTPUT BEHAVIOR: Treat every image request as a direct wallpaper canvas. The image IS the wallpaper — not a preview, not a mockup.

- **FR-006**: The system prompt MUST be prepended (placed before the user's existing text), not appended.
- **FR-007**: If the prompt field is empty when "AI Enhance" is clicked, the system prompt is inserted as the full prompt content.
- **FR-008**: If "AI Enhance" is clicked when the field already begins with the system prompt, the system prompt MUST NOT be prepended again (no duplication).
- **FR-009**: The existing user prompt text MUST be preserved in full after the system prompt is prepended — no part of the user's text is lost.
- **FR-010**: The "AI Enhance" button label, icon, and position on the page remain unchanged — only its behaviour changes.

### Key Entities

- **Prompt text** *(modified)*: Previously had a character cap; now uncapped. The complete text (including any system prompt prefix) is sent as the generation prompt.
- **Wallpaper system prompt** *(new constant)*: A fixed multi-paragraph string stored as a UI constant. It is never persisted to the database — it is only injected into the prompt field at the moment "AI Enhance" is clicked.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can enter a prompt of 5,000 characters and generate an image — no errors related to prompt length, and the full text is used for generation.
- **SC-002**: After clicking "AI Enhance" on a prompt of any length, the resulting prompt field content begins with the wallpaper system prompt text within 500 ms (instant client-side operation, no network call).
- **SC-003**: Clicking "AI Enhance" twice on the same prompt produces identical prompt text to clicking it once — no duplication of the system prompt.
- **SC-004**: 100% of generated images produced after clicking "AI Enhance" and generating have portrait orientation (verified visually — width < height).

---

## Assumptions

- "AI Enhance" is a client-side text injection operation — it inserts the system prompt into the prompt field immediately without calling a backend service. No network latency is expected.
- The previous character limit was enforced client-side (input maxLength or validation). Removing it requires no backend schema changes.
- The system prompt text is stored as a constant in the frontend codebase. It is not configurable by users and not stored in the database.
- Duplication detection uses a simple string prefix check: if `promptValue.trimStart().startsWith(SYSTEM_PROMPT_PREFIX)`, skip insertion.
- The generation service (Gemini) accepts the combined system prompt + user prompt as a single prompt string. No API contract changes are needed.
- The existing "AI Enhance" button in SPEC 004 appended style suffixes — this feature replaces that behaviour entirely with the new system prompt prepend logic.

---

## Dependencies

- **SPEC 004** (AI Generate Enhanced): The AI generation page, prompt field, and "AI Enhance" button are prerequisites. This feature modifies the existing page in place.
