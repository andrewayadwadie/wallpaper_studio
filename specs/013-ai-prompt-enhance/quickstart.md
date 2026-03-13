# Quickstart: AI Prompt Enhance (SPEC 013)

**Branch**: `013-ai-prompt-enhance` | **Date**: 2026-03-13

> Frontend-only. No backend changes, no env vars, no migrations.

---

## Running Locally

```bash
docker start wallpaper-postgres wallpaper-redis
cd backend && npm run dev      # http://localhost:3001
cd frontend && npm run dev     # http://localhost:5173
```

Login: `admin@example.com` / `Admin1234!` → Navigate to **AI Generate** in the sidebar.

---

## Testing the Changes

### 1. Unlimited prompt field
1. Click in the prompt textarea
2. Paste a block of text longer than 500 characters (e.g. a paragraph × 3)
3. **Confirm**: all text is accepted — no truncation, no red character counter, no error
4. The textarea should scroll or expand to show the full content

### 2. AI Enhance — prepends system prompt
1. Type "sunset over mountains" in the prompt field
2. Click the **✨ AI Enhance** button
3. **Confirm**: the prompt field now begins with "You are a mobile wallpaper image generation specialist..." followed by a blank line, then "sunset over mountains"
4. The original text is preserved in full

### 3. AI Enhance — empty field
1. Clear the prompt field completely
2. Click **AI Enhance**
3. **Confirm**: the system prompt text is inserted as the full prompt content

### 4. AI Enhance — no duplication on second click
1. Click **AI Enhance** once (system prompt prepended)
2. Click **AI Enhance** again
3. **Confirm**: the prompt text is identical to after the first click — system prompt appears exactly once

### 5. AI Enhance + Generate
1. Type a short prompt (e.g. "forest at night")
2. Click **AI Enhance**
3. Select an app and click **Generate**
4. **Confirm**: generated image is portrait orientation, fills edge-to-edge, no device frame or border visible

---

## Files Modified

| File | Change |
|---|---|
| `features/ai-generate/utils/buildEnrichedPrompt.ts` | Add `WALLPAPER_SYSTEM_PROMPT` constant + `WALLPAPER_SYSTEM_PROMPT_PREFIX`; replace `appendAIEnhance` with `prependWallpaperSystemPrompt` |
| `features/ai-generate/components/PromptInput.tsx` | Remove `maxLength` prop; remove `onChange` slice guard; remove character counter UI; remove counter color logic; update `handleAIEnhance` to call `prependWallpaperSystemPrompt`; remove `disabled` condition from AI Enhance button |
