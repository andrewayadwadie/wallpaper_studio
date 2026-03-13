# Quickstart: Dashboard Redesign — Andrew's Studio

**Branch**: `010-dashboard-redesign` | **Date**: 2026-03-12

---

## Prerequisites

- Frontend running on `http://localhost:5173`
- No backend changes required

## Verification Scenarios

### S1 — Brand Identity

1. Open `http://localhost:5173/dashboard`
2. Check browser tab title → should read **"Andrew's Studio"**
3. Check top-left of sidebar → should show **"A" monogram** + **"Andrew's Studio"** text
4. Confirm no visible "Wallpaper Studio" text anywhere on the page

**Pass**: All brand references show "Andrew's Studio"

---

### S2 — Dark Theme Colors

1. On any dashboard page, open browser DevTools → Inspect `<body>` or main container
2. Computed background should be `#1a1a1a` (main canvas)
3. Inspect sidebar → computed background should be `#111111`
4. Inspect any card/panel → computed background should be `#242424`
5. Confirm **zero** purple/violet (`#0d0621`, `#160d38`, `#1a1040`) backgrounds remain

**Pass**: All old brand-bg purple colors replaced with new charcoal palette

---

### S3 — Icon-Only Sidebar (64px)

1. Navigate to any dashboard page (desktop width ≥ 1024px)
2. Measure or inspect sidebar width → should be **64px** (`w-16`)
3. Confirm no text labels visible next to icons
4. Click a nav icon → active icon turns **white** (`#FFFFFF`)
5. Other icons remain **`#555555`** (not highlighted background)

**Pass**: 64px sidebar, icon-only, color-only active state

---

### S4 — TopBar Layout

1. On any dashboard page, inspect the top navigation bar
2. **Left**: "A" monogram (dark rounded square) + "Andrew's Studio" bold white text
3. **Center**: Pill-shaped search bar (dark fill, search icon, placeholder text)
4. **Right**: Circular avatar + user name + email
5. Confirm height is approximately 56px

**Pass**: 3-zone top nav renders correctly

---

### S5 — Home Page 3-Zone Layout

1. Navigate to `/dashboard` (home page)
2. On desktop (≥ 1280px): confirm **two columns** — main content left + right panel
3. Right panel shows at least 1 image card with dark overlay and text
4. On `/dashboard/manage` (or any tool page): confirm **no right panel** — full-width main content

**Pass**: Home page has right panel; tool pages do not

---

### S6 — RTL Layout (Arabic)

1. Click the language toggle → switch to Arabic
2. Confirm sidebar moves to the **right side**
3. Confirm main content is on the **left**
4. Confirm "Andrew's Studio" brand name in sidebar still visible and correctly positioned
5. Confirm all spacing/padding uses logical CSS (no visual breakage)
6. Switch back to English → layout returns to LTR

**Pass**: Perfect mirror in RTL with no layout breakage

---

### S7 — Inter Font

1. Open DevTools → Inspect any text element
2. Computed `font-family` should show **Inter** as first choice
3. Fallback to system-ui only if Inter CDN is blocked (network offline test)

**Pass**: Inter font loaded and applied globally

---

### S8 — No Drop Shadows, No Gradients

1. Inspect all card surfaces, sidebar, topbar
2. Computed `box-shadow` should be `none` on all surfaces
3. Computed `background-image` should be `none` on cards and backgrounds
4. Depth indicated only by different background colors (`#1A1A1A` vs `#242424`)

**Pass**: Flat surfaces, no shadows, no gradients

---

### S9 — WCAG AA Contrast

1. Open browser DevTools → Accessibility → Color contrast
2. Any white text (`#FFFFFF`) on `#242424` card background → ratio ≥ 4.5:1
   - Expected: `#FFFFFF` on `#242424` = **9.73:1** ✓
3. `#9E9E9E` muted text on `#1A1A1A` = **4.61:1** ✓

**Pass**: All text/background combinations meet WCAG AA

---

### S10 — TypeScript Zero Errors

```bash
cd frontend && npx tsc --noEmit
```
**Pass**: Zero TypeScript errors after all changes

---

## Token Remap Quick Check

After `tailwind.config.ts` is updated, run:

```bash
# Check old purple hex values are gone from compiled CSS
cd frontend && npm run build 2>/dev/null && grep -r "#0d0621\|#160d38\|#1a1040" dist/ && echo "FAIL - old tokens found" || echo "PASS - old tokens removed"
```
