# Research: AI Generation — Unlimited Prompt & Wallpaper System Prompt

**Feature**: 013-ai-prompt-enhance | **Date**: 2026-03-13

---

## 1. Removing the Character Limit

**Decision**: Remove `maxLength` prop default (500) from `PromptInput`, remove the `onChange` `.slice(0, maxLength)` guard, remove the character counter UI (`{charCount}/{maxLength}`), and remove the counter color logic. The AI Enhance button's `disabled` condition `charCount >= maxLength` is also removed (only `charCount === 0` remains as a disable condition — but even that should be reconsidered per FR-007 which allows AI Enhance on empty field; disable condition becomes always-enabled).

**Rationale**: The limit was enforced entirely client-side. The backend has no awareness of prompt length limits. Gemini's actual input limit is far larger than 500 characters. Removing the slice guard in `onChange` is the critical change — without it the textarea is truly unlimited.

**Alternatives considered**:
- Keep a soft limit with a warning (but no enforcement) — adds complexity for no benefit; spec says no counter at all.
- Move limit to backend — unnecessary; no prompt storage in DB.

---

## 2. Replacing `appendAIEnhance` with `prependWallpaperSystemPrompt`

**Decision**: In `buildEnrichedPrompt.ts`, replace the `appendAIEnhance` function with `prependWallpaperSystemPrompt`. The new function:
1. Defines `WALLPAPER_SYSTEM_PROMPT` as a module-level constant (the full text from the spec)
2. Checks if `prompt.trimStart().startsWith(WALLPAPER_SYSTEM_PROMPT_PREFIX)` where `WALLPAPER_SYSTEM_PROMPT_PREFIX` is the first ~50 characters of the system prompt — if already present, returns prompt unchanged
3. Otherwise: returns `WALLPAPER_SYSTEM_PROMPT + '\n\n' + prompt` (with two newlines separating system prompt from user text)
4. Special case: if prompt is empty/whitespace, returns `WALLPAPER_SYSTEM_PROMPT` alone

**Rationale**: Prepend (not append) is required per FR-006. The system prompt needs to be at the top of the context. Two newlines provide clear visual separation in the textarea. Prefix-check deduplication (FR-008) is the simplest correct approach — no hashing needed.

**Alternatives considered**:
- Store system prompt in a separate field, merge only on submission — more robust but requires API contract change; spec says client-side only.
- Append instead of prepend — rejected by FR-006.
- Hash-based dedup — overkill; prefix check is sufficient and deterministic.

---

## 3. AI Enhance Button Disable Condition

**Decision**: The button was previously disabled when `charCount === 0 || charCount >= maxLength`. With the limit removed, the new condition is: button is **always enabled** (never disabled). Per FR-007, clicking AI Enhance on an empty field inserts the system prompt as the sole content — so `charCount === 0` is a valid use case, not a reason to disable.

**Rationale**: Aligns with FR-007. An always-enabled button is simpler and matches user expectation that they can "start" their prompt by clicking AI Enhance.

**Alternatives considered**:
- Keep disabled when empty — conflicts with FR-007 which explicitly requires empty-field behaviour.

---

## 4. Wallpaper System Prompt Constant Storage

**Decision**: Store `WALLPAPER_SYSTEM_PROMPT` as a module-level `const` in `buildEnrichedPrompt.ts`. Export it so `PromptInput` (or any future consumer) can reference it for prefix-check logic if needed.

**Rationale**: Co-locating the constant with the function that uses it follows the existing pattern (quality suffixes are already defined in the same file). No separate constants file needed for a single string.

---

## 5. Impact on `buildEnrichedPrompt`

**Decision**: `buildEnrichedPrompt` is **unchanged**. It operates on `formState.prompt` (the textarea value) after the user has optionally clicked AI Enhance. Since AI Enhance now prepends to the textarea value, the combined text (system prompt + user prompt) flows naturally into `buildEnrichedPrompt` as the `prompt` field. No special handling needed in the build function.

**Rationale**: The system prompt is already part of the textarea value when the user submits — `buildEnrichedPrompt` simply appends quality/audience/color/text overlays to whatever is in `prompt`. This is correct behaviour.
