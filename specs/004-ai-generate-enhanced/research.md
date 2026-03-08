# Research: AI Image Generation Enhanced UI

**Feature**: 004-ai-generate-enhanced
**Date**: 2026-03-08
**Status**: Complete

---

## R1: Prompt Enrichment Strategy (Backend)

**Decision**: Inject negative keywords and quality/wallpaper suffixes at the provider level (`gemini.provider.ts`), not in the service layer.

**Rationale**: The enrichment is provider-specific (Gemini doesn't have a native negative prompt parameter — everything goes into the text prompt). Keeping it in the provider isolates the logic and makes it easy to implement differently for Nano Banana when that provider is activated.

**Alternatives Considered**:
- Service-layer enrichment: Rejected because different providers may need different enrichment formats.
- Controller-layer enrichment: Rejected — violates Clean Layered Architecture (controllers should not contain business logic).

**Implementation**:
- Negative keywords appended: `"Avoid: faces, text, watermark, logo, UI elements, blurry, low quality, distorted, cropped."`
- Wallpaper suffix appended: `"no text, no UI elements, full bleed image, suitable for mobile wallpaper, high quality"`
- Quality tier suffix appended based on `qualitySuffix` param: Standard (none), High (`"ultra-detailed, 8K resolution"`), Ultra HD (`"photorealistic, ultra-detailed, 16K resolution, award-winning photography"`)
- Text overlay, audience, and color palette are appended to the user prompt before it reaches the provider.

---

## R2: Batch Generation Architecture (Frontend)

**Decision**: Sequential API calls managed by a custom hook with progress state, using a `for` loop with `await` inside.

**Rationale**: The spec explicitly requires sequential generation (FR-013). Parallel calls would overwhelm the API quota and make progress tracking impossible. The generation modal needs to show "Generating X/N..." which requires knowing when each call completes.

**Alternatives Considered**:
- Backend batch endpoint: Rejected — would require new API route, SSE/WebSocket for progress, and complicates error handling. The frontend loop approach reuses the existing single-image endpoint.
- `Promise.all`: Rejected — spec requires sequential, and parallel would consume quota atomically without progress feedback.

**Implementation**:
- New `useBatchGenerate` hook (or extend `useGenerateImage`) that:
  1. Pre-checks quota via `GET /quota` (FR-035)
  2. Opens the generation modal with total count
  3. Loops `batchCount` times, calling `POST /generate` sequentially
  4. Updates modal progress after each call
  5. Collects results (successes + failures)
  6. On failure: logs error, increments failure count, continues to next image
  7. On completion: closes modal, shows results in preview + recent outputs

---

## R3: Form State Management Strategy

**Decision**: Extend the existing React Hook Form setup in `AiGeneratePage.tsx` with new fields. All new fields are frontend-only form state — they modify the prompt string before submission.

**Rationale**: React Hook Form is already in use and handles validation + state. Adding fields to the same form instance keeps everything synchronized. The "prompt enrichment" fields (audience, quality, text overlay, colors, seed) are composed into the final prompt string at submission time — not sent as separate API fields.

**Alternatives Considered**:
- Separate Zustand store for advanced options: Rejected — would split form state across two systems, making validation and submission harder.
- Sending all fields as separate API params: Rejected — would require backend schema changes for fields that are ultimately just prompt text. The spec says these modify the prompt.

**Implementation**:
- New form fields registered with React Hook Form: `audience`, `quality`, `batchCount`, `textOverlay.enabled`, `textOverlay.text`, `textOverlay.position`, `textOverlay.style`, `seed.value`, `seed.locked`, `colorPalette[]`, `customWidth`, `customHeight`, `devicePreset`
- `buildEnrichedPrompt()` utility function composes the final prompt from base prompt + all modifier fields
- The existing `GenerateRequest` API interface stays the same (prompt, style, size, provider) — enrichment happens client-side before the API call

---

## R4: Style Configuration Update

**Decision**: Update `ai.config.ts` to include all 12 styles with lowercase slug IDs. Update the Zod schema enum to match.

**Rationale**: The spec (FR-006, FR-008, A-008) explicitly requires 12 styles with specific IDs.

**Implementation**:
- Current 6 styles: minimalist, abstract, nature, dark, neon, vintage
- New 12 styles: cinematic, anime, abstract, nature, cosmic, dark, neon, watercolor, urban, minimal, pastel, cyberpunk
- Note: `minimalist` → `minimal`, `vintage` removed, 8 new styles added
- Backend Zod enum updated to match
- Frontend StyleSelector updated with emoji + label chips
- **Migration concern**: Existing generated images in DB have old style values (minimalist, vintage). These are historical records — no migration needed. The style field is just metadata.

---

## R5: Aspect Ratio & Device Preset Mapping

**Decision**: Replace the current 4-option size selector with a 4-option aspect ratio picker (9:16, 1:1, 16:9, Custom) plus a device preset dropdown that auto-selects the nearest ratio.

**Rationale**: The spec (FR-009, FR-010, FR-011) redefines the size selection UX. Users think in ratios and devices, not pixels.

**Implementation**:
- Aspect ratio cards map to existing size values: 9:16 → "1080x1920", 1:1 → "1080x1080", 16:9 → "1920x1080"
- Custom ratio: shows width/height inputs, constructs a `{width}x{height}` size string
- Device presets map to nearest ratio:
  - iPhone 16 Pro Max (1320×2868) → 9:16
  - iPhone 15 (1179×2556) → 9:16
  - iPhone 14 (1170×2532) → 9:16
  - iPhone SE (750×1334) → 9:16
  - Samsung S24 Ultra (1440×3120) → 9:16
  - Samsung S24 (1080×2340) → 9:16
  - Samsung A54 (1080×2340) → 9:16
  - Google Pixel 9 Pro (1280×2856) → 9:16
  - Google Pixel 8 (1080×2400) → 9:16
- The `size` field sent to API remains one of the existing values (no backend change needed for sizes)

---

## R6: Generation Animation Modal

**Decision**: Full-screen overlay modal with CSS animation, managed by local React state in the page component.

**Rationale**: The modal (FR-027, FR-028) needs to show animated progress steps and close automatically. It's tightly coupled to the generation flow and doesn't need global state.

**Alternatives Considered**:
- Shadcn Dialog: Could work but the full-screen animated design is custom enough to warrant a dedicated component.
- Portal-based modal: Unnecessary complexity — a fixed-position div with z-index is sufficient.

**Implementation**:
- `GenerateModal.tsx` component with props: `isOpen`, `currentStep`, `totalSteps`, `batchIndex`, `batchTotal`
- 5 progress steps: "Analyzing prompt..." → "Sending to Gemini API..." → "Generating image..." → "Uploading to Cloudinary..." → "Done!"
- CSS transitions for step progression
- Auto-close after 1s on "Done!" step
- For batch: shows "Generating X/N..." alongside step text

---

## R7: Quota Pre-check for Batch (FR-035)

**Decision**: Frontend pre-checks `GET /quota` before starting batch. If `remaining < batchCount`, disable Generate button with "Insufficient credits" message.

**Rationale**: The spec clarification (Session 2026-03-08) specifies refuse-entire-batch, not partial generation.

**Implementation**:
- The readiness checklist already watches quota (FR-026 "sufficient credits")
- Add comparison: `quota.remaining >= batchCount` → credits sufficient
- Generate button disabled state includes this check
- Tooltip/message: "Insufficient credits — need {batchCount}, have {remaining}"

---

## R8: i18n Key Strategy

**Decision**: Add all new keys under the existing `aiGenerate` namespace in both `en/common.json` and `ar/common.json`. Group keys by component section.

**Rationale**: Constitution V (Localization-First) requires all UI strings externalized. The existing namespace structure is well-organized.

**Implementation**:
- New key groups: `stats.*`, `quotaBar.*`, `prompt.*`, `aspectRatio.*`, `batch.*`, `quality.*`, `advanced.*`, `textOverlay.*`, `seed.*`, `colorPalette.*`, `reference.*`, `audience.*`, `readiness.*`, `generateModal.*`, `recentOutputs.*`, `tips.*`
- Arabic translations provided for all keys
- Approximately 80 new keys total
