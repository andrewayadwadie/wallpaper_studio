# Data Model: AI Generation — Unlimited Prompt & Wallpaper System Prompt

**Feature**: 013-ai-prompt-enhance | **Date**: 2026-03-13

> No database schema changes. No new client-side state. This document covers only the new constant and the modified utility function signature.

---

## WALLPAPER_SYSTEM_PROMPT (new constant)

A module-level string constant in `buildEnrichedPrompt.ts`. Never persisted.

```ts
// frontend/src/features/ai-generate/utils/buildEnrichedPrompt.ts

export const WALLPAPER_SYSTEM_PROMPT = `You are a mobile wallpaper image generation specialist. Your sole purpose is to generate stunning, ultra-high quality wallpapers optimized for smartphone displays.

STRICT TECHNICAL REQUIREMENTS — NEVER VIOLATE THESE:

Dimensions & Format: Generate images in PORTRAIT orientation only (9:16 aspect ratio). Resolution: 1080x1920 minimum, target 4K quality (2160x3840). Fill the ENTIRE canvas edge-to-edge with visual content. NO borders, NO frames, NO device mockups, NO phone frame overlays. NO white space, NO padding, NO margins on any edge. The image must bleed completely to all four corners.

Quality Standards: Ultra-sharp 4K clarity throughout the entire image. Rich, vibrant colors with deep contrast. Photorealistic or hyper-detailed artistic rendering. No blur except intentional artistic depth-of-field effects. No compression artifacts, no pixelation.

Absolute Prohibitions: NO phone/device frame or mockup. NO watermarks of any kind. NO text overlays or UI elements. NO white or colored borders. NO letterboxing or pillarboxing. NO rounded corners suggesting a device screen. NO shadows suggesting the image is placed on a surface.

OUTPUT BEHAVIOR: Treat every image request as a direct wallpaper canvas. The image IS the wallpaper — not a preview, not a mockup.`

// Prefix used for duplicate detection (first line of the system prompt)
export const WALLPAPER_SYSTEM_PROMPT_PREFIX = 'You are a mobile wallpaper image generation specialist.'
```

---

## Modified Function: `prependWallpaperSystemPrompt`

Replaces `appendAIEnhance` in `buildEnrichedPrompt.ts`.

```ts
/**
 * Prepend the wallpaper specialist system prompt to the user's prompt.
 * - If prompt already starts with the system prompt, returns unchanged (no duplication).
 * - If prompt is empty, returns system prompt alone.
 * - Otherwise, prepends system prompt + double newline + user prompt.
 */
export function prependWallpaperSystemPrompt(prompt: string): string {
  const trimmed = prompt.trimStart()
  if (trimmed.startsWith(WALLPAPER_SYSTEM_PROMPT_PREFIX)) {
    return prompt // Already enhanced — no-op
  }
  if (!trimmed) {
    return WALLPAPER_SYSTEM_PROMPT
  }
  return WALLPAPER_SYSTEM_PROMPT + '\n\n' + prompt
}
```

---

## Removed: `appendAIEnhance`

The old function is deleted entirely. Its 500-character cap logic is no longer relevant.

---

## Modified Props: `PromptInput`

```ts
// Before
interface PromptInputProps {
  value: string
  onChange: (value: string) => void
  maxLength?: number   // ← REMOVED
}

// After
interface PromptInputProps {
  value: string
  onChange: (value: string) => void
}
```

The `maxLength` prop and all derived logic (`charCount`, `counterColor`, `hasSubjectMood` threshold unchanged, slice guard in `onChange`) are removed.
