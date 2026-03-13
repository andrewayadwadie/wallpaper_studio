# Tasks: AI Generation — Unlimited Prompt & Wallpaper System Prompt

**Input**: Design documents from `/specs/013-ai-prompt-enhance/`
**Branch**: `013-ai-prompt-enhance`
**Prerequisites**: plan.md ✅ spec.md ✅ research.md ✅ data-model.md ✅ quickstart.md ✅

**Scope**: 2 files modified. No new files. Frontend-only. No tests requested.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no peer dependencies)
- **[Story]**: User story this task belongs to
- All paths relative to `frontend/src/`

---

## Phase 1: Setup

**Purpose**: No project setup needed — modifying 2 existing files in an established feature folder.

- [x] T001 Verify current state of `features/ai-generate/utils/buildEnrichedPrompt.ts` and `features/ai-generate/components/PromptInput.tsx` compile cleanly before making changes (`cd frontend && npx tsc --noEmit`)

**Checkpoint**: Both files compile. Baseline confirmed.

---

## Phase 2: Foundational

**Purpose**: The utility change (T002) must land before the component change (T003) since `PromptInput` imports from `buildEnrichedPrompt`.

- [x] T002 Update `features/ai-generate/utils/buildEnrichedPrompt.ts`: (a) Add `WALLPAPER_SYSTEM_PROMPT` constant — the full multi-paragraph wallpaper specialist system prompt text from spec FR-005 and data-model.md. (b) Add `WALLPAPER_SYSTEM_PROMPT_PREFIX` constant set to `'You are a mobile wallpaper image generation specialist.'` (first sentence, used for dedup detection). (c) Add exported function `prependWallpaperSystemPrompt(prompt: string): string` — if `prompt.trimStart().startsWith(WALLPAPER_SYSTEM_PROMPT_PREFIX)` return `prompt` unchanged; if `prompt.trim()` is empty return `WALLPAPER_SYSTEM_PROMPT`; otherwise return `WALLPAPER_SYSTEM_PROMPT + '\n\n' + prompt`. (d) Delete the old `appendAIEnhance` function entirely.

**Checkpoint**: `buildEnrichedPrompt.ts` compiles. `appendAIEnhance` no longer exported.

---

## Phase 3: User Story 1 — Unlimited Prompt Field (Priority: P1) 🎯 MVP

**Goal**: The prompt textarea accepts any length of text — no truncation, no counter, no error.

**Independent Test**: Paste 2,000+ characters into the prompt field → all text accepted, no counter shown, no error, Generate button not disabled due to length.

- [x] T003 [US1] Update `features/ai-generate/components/PromptInput.tsx`: (a) Remove `maxLength` from the props interface entirely (delete the `maxLength?: number` line). (b) Remove `maxLength = 500` from the destructured props. (c) In `onChange` handler, change `onChange(e.target.value.slice(0, maxLength))` to `onChange(e.target.value)` — no slicing. (d) Remove `charCount` variable and all `counterColor` logic. (e) Remove the character counter `<span>` (`{charCount}/{maxLength}`). (f) Update `handleAIEnhance` to call `prependWallpaperSystemPrompt(value)` instead of `appendAIEnhance(value)` — update the import accordingly. (g) Remove the `disabled={charCount === 0 || charCount >= maxLength}` condition from the AI Enhance button — button should always be enabled (no `disabled` prop). (h) Keep `hasSubjectMood` check (`charCount >= 20`) for the prompt checklist indicator — but since `charCount` is removed, recompute as `const hasSubjectMood = value.length >= 20`.

**Checkpoint**: Prompt field accepts unlimited text. AI Enhance button always enabled. No character counter visible.

---

## Phase 4: User Story 2 — AI Enhance Prepends Wallpaper System Prompt (Priority: P1)

**Goal**: Clicking "AI Enhance" prepends the full wallpaper specialist system prompt to the existing text; clicking it a second time does not duplicate the prompt.

**Independent Test**: Type "sunset over mountains" → click AI Enhance → field starts with "You are a mobile wallpaper image generation specialist..." → original text preserved below → click AI Enhance again → text unchanged (no duplication).

- [x] T004 [US2] Verify the wiring from T003 is correct: in `features/ai-generate/components/PromptInput.tsx`, confirm `handleAIEnhance` calls `prependWallpaperSystemPrompt(value)` and `onChange` receives the result. Confirm `prependWallpaperSystemPrompt` is imported from `../utils/buildEnrichedPrompt`. Confirm `appendAIEnhance` import is removed. Run a final TypeScript check: `cd frontend && npx tsc --noEmit`.

**Checkpoint**: TypeScript compiles clean. Both user stories verifiable via quickstart.md test flows 1–4.

---

## Phase 5: Polish

**Purpose**: Final validation across all 5 quickstart test flows.

- [ ] T005 Run all 5 test flows from `quickstart.md` manually: (1) unlimited prompt field — paste 2000+ chars, (2) AI Enhance prepends system prompt, (3) AI Enhance on empty field, (4) AI Enhance no duplication on second click, (5) AI Enhance + Generate produces portrait wallpaper. Confirm all pass.

**Checkpoint**: All flows pass. Feature complete.

---

## Dependencies & Execution Order

- **T001** → baseline verification (start here)
- **T002** → utility update (must complete before T003)
- **T003** → component update (depends on T002 for new import)
- **T004** → wiring verification (depends on T003)
- **T005** → final validation (depends on T004)

All tasks are sequential — no parallel opportunities (T002 and T003 touch different files but T003 imports T002's new export, so T002 must land first).

---

## Implementation Strategy

### MVP (complete all phases — feature is tiny)

1. T001 — confirm baseline
2. T002 — update utility (add constant + new function + delete old function)
3. T003 — update component (remove limit + rewire AI Enhance)
4. T004 — verify wiring + TypeScript
5. T005 — manual test

Total: 5 tasks across 2 files.

---

## Summary

| Metric | Value |
|---|---|
| Total tasks | 5 |
| Phase 1 (Setup) | 1 |
| Phase 2 (Foundational) | 1 |
| Phase 3 (US1 — P1) | 1 |
| Phase 4 (US2 — P1) | 1 |
| Phase 5 (Polish) | 1 |
| Parallelizable tasks [P] | 0 |
| Files modified | 2 |
| Files created | 0 |
| Backend tasks | 0 |
