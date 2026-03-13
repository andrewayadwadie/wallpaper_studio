# Implementation Plan: AI Generation — Unlimited Prompt & Wallpaper System Prompt

**Branch**: `013-ai-prompt-enhance` | **Date**: 2026-03-13 | **Spec**: [spec.md](./spec.md)

## Summary

Two surgical, frontend-only changes to the AI Generate page: (1) Remove the 500-character limit from the prompt textarea — the `maxLength` prop default, the `onChange` slice guard, and the character counter are all removed. (2) Replace the `appendAIEnhance` utility's generic suffix logic with a new `prependWallpaperSystemPrompt` function that inserts the fixed wallpaper specialist system prompt at the start of the prompt field, with duplicate-detection to prevent double-insertion. No backend changes, no DB migrations, no new API endpoints.

---

## Technical Context

**Language/Version**: TypeScript 5.4+ (frontend only)
**Primary Dependencies**: React 18, react-i18next, Tailwind CSS 3
**Storage**: N/A
**Testing**: Vitest + React Testing Library (tests not requested)
**Target Platform**: Web browser (dashboard)
**Project Type**: Web application — single component + utility modification
**Performance Goals**: AI Enhance click responds in <500ms (client-side string operation, no network)
**Constraints**: Must not break the existing `buildEnrichedPrompt` flow; `appendAIEnhance` is called only from `PromptInput.tsx`
**Scale/Scope**: 2 files modified, 1 constant added

---

## Constitution Check

| Principle | Status | Notes |
|---|---|---|
| I. Clean Layered Architecture | ✅ Pass | Utility function in `utils/`, component in `components/` — no cross-layer violation |
| II. Type-Safety | ✅ Pass | No new types needed; `maxLength` prop removal is a simple default change |
| III. Security by Default | ✅ Pass | No auth/security surface changes |
| IV. Observability & Error Handling | ✅ Pass | No error paths added; existing Gemini error handling unchanged |
| V. Localization-First | ✅ Pass | System prompt is a generation instruction (not UI text); no i18n key needed. AI Enhance button label already i18n'd. |

No violations. Complexity Tracking not required.

---

## Project Structure

### Documentation (this feature)

```text
specs/013-ai-prompt-enhance/
├── plan.md              ← this file
├── research.md          ← Phase 0
├── data-model.md        ← Phase 1
├── quickstart.md        ← Phase 1
└── tasks.md             ← /speckit.tasks (not yet created)
```

### Source Code (changes only)

```text
frontend/src/features/ai-generate/
├── utils/
│   └── buildEnrichedPrompt.ts    (modified — replace appendAIEnhance with prependWallpaperSystemPrompt)
└── components/
    └── PromptInput.tsx            (modified — remove maxLength cap, remove char counter, update AI Enhance call)
```

No new files. No contracts (no external API changes). No data-model changes.

**Structure Decision**: Minimal — 2 file edits only, following existing feature-folder pattern.

---

## Complexity Tracking

> No violations — table not required.
