# Implementation Plan: Dashboard Redesign — Andrew's Studio

**Branch**: `010-dashboard-redesign` | **Date**: 2026-03-12 | **Spec**: [spec.md](spec.md)

## Summary

Redesign the admin dashboard from the current purple-dark theme to the Fauget App Store design system (charcoal dark). Replace the 256px labeled sidebar with a 64px icon-only sidebar. Introduce a new 3-element TopBar. Rebrand to "Andrew's Studio" with an "A" monogram. Apply 3-zone layout on the Home page only. Remap all existing brand-* Tailwind tokens in-place — zero component file edits needed outside the layout shell.

## Technical Context

**Language/Version**: TypeScript 5.4+ (frontend only — no backend changes)
**Primary Dependencies**: React 18, Vite 5, Tailwind CSS 3, TanStack Router v1, react-i18next, lucide-react
**Storage**: N/A
**Testing**: No test tasks requested
**Target Platform**: Browser desktop-first (>=1024px)
**Performance Goals**: Inter font loads within 1s (Google Fonts CDN preconnect)
**Constraints**: RTL compliance; zero TypeScript errors; no drop shadows; no background gradients
**Scale/Scope**: ~10 files modified; 1 new file (RightPanel.tsx)

## Constitution Check

| Principle | Status | Notes |
|---|---|---|
| I. Clean Layered Architecture | PASS | UI-only; layout shell redesigned; feature components untouched |
| II. Type-Safety | PASS | All new components typed; no any; token changes are compile-time strings |
| III. Security | PASS | No auth logic changes; route guards unchanged |
| IV. Observability | PASS | No error handler changes |
| V. Localization-First | PASS | New brand strings in both EN/AR locales; all layout uses logical CSS |

No violations.

## Project Structure

### Documentation

```
specs/010-dashboard-redesign/
├── plan.md              (this file)
├── research.md          (token mapping, component decisions)
├── data-model.md        (token values, component interfaces)
├── quickstart.md        (10 verification scenarios)
├── contracts/
│   └── ui-components.md (component visual contracts)
└── tasks.md             (Phase 2 output)
```

### Source Code (affected files only)

```
frontend/
├── index.html                                    (title + Inter CDN links)
├── tailwind.config.ts                            (token remap + new accent tokens)
└── src/
    ├── layouts/
    │   ├── DashboardLayout.tsx                   (sidebar offset md:ms-16)
    │   ├── Sidebar.tsx                           (icon-only 64px, new colors)
    │   ├── TopBar.tsx                            (3-element new design)
    │   └── RightPanel.tsx                        (NEW: featured image cards)
    ├── pages/
    │   └── DashboardHomePage.tsx                 (add 3-zone grid)
    ├── features/dashboard/components/
    │   └── WelcomeHome.tsx                       (remove gradients, new tokens)
    └── shared/i18n/locales/
        ├── en/common.json                        (brand.name + topBar keys)
        └── ar/common.json                        (Arabic equivalents)
```

## Phase 0: Research Findings

All resolved. See research.md.

Key decisions:
1. Token remap in-place: brand-* names preserved, values changed, zero component file edits
2. Sidebar: w-64 to w-16, remove labels, active state is color-only (text-white)
3. TopBar: full replacement with logo|search|avatar 3-zone design
4. Home page 3-zone: split inside DashboardHomePage component, not in layout shell
5. A monogram: CSS span in styled div, no SVG or image files needed
6. Font: Inter via Google Fonts CDN link tags in index.html

## Phase 1: Design Artifacts

### Data Model: data-model.md
- Complete token remap table (old to new hex values)
- New accent tokens: input, inactive, accent-orange/blue/green/purple/red/yellow
- Component interface contracts (Sidebar, TopBar, RightPanel)
- i18n key additions for brand.name and topBar.searchPlaceholder

### UI Component Contracts: contracts/ui-components.md
- ASCII wireframes for each redesigned component
- Tailwind class specifications
- Brand string replacement table

### Quickstart: quickstart.md
- 10 verification scenarios (S1 brand, S2 colors, S3 sidebar, S4 topbar, S5 3-zone, S6 RTL, S7 font, S8 no-shadow, S9 contrast, S10 TypeScript)
- Token remap validation command

## Implementation Design Notes

### 1. tailwind.config.ts Token Remap

Before (current values):
- brand-bg: #0d0621
- brand-sidebar: #160d38
- brand-card: #1a1040
- brand-muted: #94a3b8
- brand-border: rgba(255,255,255,0.07)

After (new values — same token names):
- brand-bg: #1A1A1A
- brand-sidebar: #111111
- brand-card: #242424
- brand-muted: #9E9E9E
- brand-border: #2E2E2E

New tokens added:
- brand-input: #2E2E2E (input/search fills)
- brand-inactive: #555555 (inactive sidebar icons)
- brand-accent-orange: #FF6B35
- brand-accent-blue: #4A90E2
- brand-accent-green: #4CAF50
- brand-accent-purple: #7B68EE
- brand-accent-red: #E84040
- brand-accent-yellow: #F5C518

Font family: fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] }

### 2. Sidebar Redesign (Sidebar.tsx)

Width changes from w-64 to w-16.
Remove all text labels from nav items.
Active state: text-white only (no bg highlight, no ring).
Inactive state: text-brand-inactive (#555555).
Keep monogram at top: w-8 h-8 rounded-lg bg-brand-input with "A" text bold.
Mobile drawer behavior preserved.
DashboardLayout.tsx: change md:ms-64 to md:ms-16.

### 3. TopBar Redesign (TopBar.tsx)

Height: h-14 (was h-16).
Left zone: monogram + brand name (bold 22px white tracking-tight).
Center zone: pill search input (rounded-full, bg-brand-input, h-9, Search icon, placeholder via i18n).
Right zone: circular avatar (w-8 h-8 rounded-full bg-brand-accent-purple) + name (13px medium white) + email (11px brand-muted, truncate max-w-[180px]) + language toggle retained.
All directional classes use logical CSS (ps-, pe-, start-, end-).

### 4. Home Page 3-Zone (DashboardHomePage.tsx)

Add grid container: grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6
Left: existing WelcomeHome in Suspense
Right: new RightPanel component
Other pages (Manage, AI, Upload, Unsplash): unchanged — no right panel

### 5. RightPanel.tsx (new file)

Uses useQuery(['apps']) to get listApps data already in cache.
Shows up to 3 most recently assigned images.
Each card: rounded-xl, aspect-[4/3] image with object-cover, dark gradient overlay, text at bottom.
Section header follows new typography: title 15px semibold white + "See All" gray 12px.
Navigates to /dashboard/manage.
No new API calls — reads from existing TanStack Query cache.

### 6. WelcomeHome.tsx Update

Remove gradient backgrounds on feature cards (replaces with bg-brand-card).
Keep icon + title + description card structure.
Apply border: border border-brand-border.
Update section headers to: title 15px semibold white + see-all gray 12px.
Remove all purple-to-cyan gradient classes.

### 7. Branding Strings

index.html: title "Wallpaper Studio" to "Andrew's Studio"
en/common.json: add brand.name = "Andrew's Studio", topBar.searchPlaceholder
ar/common.json: add brand.name = "استوديو أندرو", topBar.searchPlaceholder
Sidebar.tsx: replace hardcoded logo text with t('brand.name')
TopBar.tsx: replace title with t('brand.name')
WelcomeHome.tsx: update header to use t('brand.name')
