# Research: Dashboard Redesign — Andrew's Studio

**Branch**: `010-dashboard-redesign` | **Date**: 2026-03-12

---

## Decision 1: Tailwind Token Remap Strategy

**Decision**: Remap `brand-*` token values in `tailwind.config.ts`. Keep all token names unchanged so zero component files need editing. Add new accent tokens alongside.

**Current → New mapping**:
| Token | Current Value | New Value | Note |
|-------|--------------|-----------|------|
| `brand-bg` | `#0d0621` | `#1A1A1A` | Main canvas |
| `brand-sidebar` | `#160d38` | `#111111` | Sidebar background |
| `brand-card` | `#1a1040` | `#242424` | Cards/panels |
| `brand-muted` | `#94a3b8` | `#9E9E9E` | Secondary text |
| `brand-border` | `rgba(255,255,255,0.07)` | `#2E2E2E` | Dividers/borders |
| `brand-cyan` | `#00e5ff` | `#00e5ff` | **Keep** — still used for some accents |

**New tokens added**:
| Token | Value | Usage |
|-------|-------|-------|
| `brand-input` | `#2E2E2E` | Input/search fills |
| `brand-inactive` | `#555555` | Inactive sidebar icons |
| `brand-accent-orange` | `#FF6B35` | App icon fills |
| `brand-accent-blue` | `#4A90E2` | App icon fills |
| `brand-accent-green` | `#4CAF50` | Download/action buttons |
| `brand-accent-purple` | `#7B68EE` | App icon fills |
| `brand-accent-red` | `#E84040` | App icon fills |
| `brand-accent-yellow` | `#F5C518` | Star ratings |

**Rationale**: Preserving token names means the ~50+ existing component files that use `bg-brand-bg`, `bg-brand-card`, etc. automatically pick up new colors without any edits. Only `tailwind.config.ts` changes.

**Alternatives considered**: Full token replacement (delete old, add new with fresh names) — rejected because it would require editing every component file.

---

## Decision 2: Sidebar Architecture Change

**Decision**: Replace the current 256px labeled sidebar (`w-64`) with a 64px icon-only sidebar (`w-16`). The new `Sidebar.tsx` renders only lucide-react icons, no text labels.

**Current state**: `Sidebar.tsx` has `w-64`, renders icon + label for each nav item, uses `bg-brand-cyan/10` highlight on active.

**New state**:
- Width: `w-16` (64px)
- Icons only: 20px size, vertically stacked with equal spacing
- Active: `text-white` (icon turns white)
- Inactive: `text-[#555555]`
- No background highlight — color change only
- `DashboardLayout.tsx` changes `md:ms-64` → `md:ms-16`

**Rationale**: Per FR-017, the spec requires icon-only navigation. The current sidebar labels would need removing. A 64px narrow sidebar is the standard macOS/productivity tool pattern.

---

## Decision 3: TopBar Architecture Replacement

**Decision**: Completely replace the current TopBar (hamburger + title + language toggle + logout) with the new 3-element TopBar (logo + brand name | search bar | avatar + user info).

**Current TopBar**: `h-16`, left = hamburger + title, right = EN/AR toggle + logout.

**New TopBar**:
- Height: `h-14` (matches 56px from design)
- Left: "A" monogram (`w-8 h-8` rounded div with "A" text) + "Andrew's Studio" bold
- Center: Pill search bar (`rounded-full`, `bg-brand-input`, search icon, placeholder)
- Right: Circular avatar + user name (13px medium) + email (11px muted)

**Language toggle and logout** move to a user dropdown on avatar click (or remain as icon buttons if simplified). Assumption: keep language toggle as a small button in the top-right area near the avatar for accessibility.

---

## Decision 4: Home Page 3-Zone Layout

**Decision**: `DashboardHomePage.tsx` wraps content in a two-column grid: main content area (~60%) + right panel (~35%). The `DashboardLayout.tsx` main area stays a single `<Outlet />` — the 3-zone split happens inside the Home page component, not the layout shell.

**Why inside the page, not the layout**: The layout shell would need conditional logic for "am I on the Home page?" — this is fragile. Instead, the Home page component itself creates a `grid-cols-[1fr_320px]` container with main content on left and `<RightPanel>` on right.

**Right panel content**: Featured recent content — last 3 uploaded/assigned images across all categories, each shown as a card with dark overlay, category name, and a "View in App" link.

---

## Decision 5: "A" Monogram Implementation

**Decision**: Implement as a styled `<span>` with Inter Bold font at 18px — no SVG, no image file. Container is a `w-8 h-8 rounded-lg bg-[#2E2E2E] flex items-center justify-center` div.

```tsx
<div className="w-8 h-8 rounded-lg bg-brand-input flex items-center justify-center flex-shrink-0">
  <span className="text-white font-bold text-lg leading-none">A</span>
</div>
<span className="text-white font-bold text-[22px] tracking-tight">Andrew's Studio</span>
```

**Rationale**: CSS letterform is zero-dependency, scales perfectly, and renders identically across all browsers when using the Inter font already loaded.

---

## Decision 6: Font Loading

**Decision**: Add to `frontend/index.html`:
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
```
Add to `frontend/tailwind.config.ts` fontFamily:
```ts
fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] }
```

---

## Decision 7: Files Affected (Complete List)

| File | Change Type | Description |
|------|-------------|-------------|
| `frontend/index.html` | Update | Add Inter CDN links; title → "Andrew's Studio" |
| `frontend/tailwind.config.ts` | Update | Remap brand tokens; add accent tokens; add font family |
| `frontend/src/layouts/DashboardLayout.tsx` | Rewrite | 64px sidebar + content area |
| `frontend/src/layouts/Sidebar.tsx` | Rewrite | Icon-only, 64px, new color rules |
| `frontend/src/layouts/TopBar.tsx` | Rewrite | 3-element top nav |
| `frontend/src/pages/DashboardHomePage.tsx` | Update | Add 3-zone grid with RightPanel |
| `frontend/src/features/dashboard/components/WelcomeHome.tsx` | Update | Apply new design tokens, remove gradient cards |
| `frontend/src/layouts/RightPanel.tsx` | New | Featured image cards component |
| `frontend/src/shared/i18n/locales/en/common.json` | Update | Add `brand.name` key |
| `frontend/src/shared/i18n/locales/ar/common.json` | Update | Add `brand.name` key (Arabic) |
