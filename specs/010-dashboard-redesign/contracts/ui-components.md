# UI Component Contracts: Dashboard Redesign

**Branch**: `010-dashboard-redesign` | **Date**: 2026-03-12

---

## DashboardLayout

**File**: `frontend/src/layouts/DashboardLayout.tsx`

**Contract**:
- Renders a full-screen flex container: sidebar (fixed 64px) + main content area
- Sidebar is fixed on desktop, drawer on mobile (unchanged behavior)
- Main area offset changes from `md:ms-64` to `md:ms-16`
- `<Outlet />` renders child route content unchanged

**Visual specification**:
```
┌──────────────────────────────────────────────┐
│ TopBar (full width, h-14, bg-brand-sidebar)  │
├──┬───────────────────────────────────────────┤
│S │                                           │
│i │         <Outlet /> content                │
│d │         (bg-brand-bg)                     │
│e │                                           │
│b │                                           │
│a │                                           │
│r │                                           │
│ │                                            │
│(│                                            │
│6│                                            │
│4│                                            │
│p│                                            │
│x│                                            │
│)│                                            │
└──┴───────────────────────────────────────────┘
```

---

## Sidebar

**File**: `frontend/src/layouts/Sidebar.tsx`

**Visual contract**:
```
┌────────────┐
│  [A] logo  │  ← monogram mark, 32px, centered
├────────────┤
│  [icon]    │  ← LayoutDashboard — white if active
│  [icon]    │  ← AppWindow — #555 if inactive
│  [icon]    │  ← Sparkles
│  [icon]    │  ← Search
│  [icon]    │  ← Upload
│  [icon]    │  ← Bell
└────────────┘
```

**Rules**:
- Width: `w-16` (64px)
- Background: `bg-brand-sidebar` (#111111)
- Icons: 20px (`w-5 h-5`), centered
- Active icon: `text-white`
- Inactive icon: `text-brand-inactive` (#555555)
- No labels, no hover background highlight — color only
- Icon spacing: equal gaps via `space-y-2` or `gap-2` flex column
- Monogram at top: `w-8 h-8 rounded-lg bg-brand-input` with "A" text

---

## TopBar

**File**: `frontend/src/layouts/TopBar.tsx`

**Visual contract**:
```
┌──────────────────────────────────────────────────────────────┐
│  [A] Andrew's Studio  │  🔍 Search...              │ 👤 Name │
│  (logo + brand name)  │  (pill shape, centered)    │  email  │
└──────────────────────────────────────────────────────────────┘
```

**Rules**:
- Background: `bg-brand-sidebar` (#111111)
- Height: `h-14`
- Border bottom: `border-b border-brand-border`
- Left zone: flex row, logo mark + "Andrew's Studio" (bold 22px, white, tracking-tight)
- Center zone: `flex-1 max-w-md mx-auto` — pill search input
  - Background: `bg-brand-input` (#2E2E2E), `rounded-full`, `h-9`
  - Left icon: Search (16px, `text-brand-muted`)
  - Placeholder: `t('topBar.searchPlaceholder')`, 13px, `text-brand-inactive`
- Right zone: circular avatar + two-line user info
  - Avatar: `w-8 h-8 rounded-full bg-brand-accent-purple` (initials fallback)
  - Name: 13px medium, white
  - Email: 11px, `text-brand-muted`, truncated max-w-[180px]
  - Language toggle retained as icon button `[EN]`/`[AR]`

---

## Home Page Layout (DashboardHomePage)

**File**: `frontend/src/pages/DashboardHomePage.tsx`

**Visual contract** (Desktop, Home page only):
```
┌──────────────────────────────┬──────────────────┐
│                              │                  │
│   Main Content (~60%)        │  Right Panel     │
│   (WelcomeHome / app store   │  (~35%, 320px)   │
│    style content area)       │                  │
│                              │  [Image Card 1]  │
│                              │  [Image Card 2]  │
│                              │  [Image Card 3]  │
│                              │                  │
└──────────────────────────────┴──────────────────┘
```

**Implementation**: `grid grid-cols-[1fr_320px] gap-6`

---

## RightPanel (New Component)

**File**: `frontend/src/layouts/RightPanel.tsx`

**Visual contract**:
```
┌─────────────────────────────────┐
│  Featured                See All│  ← section header
├─────────────────────────────────┤
│  ┌───────────────────────────┐  │
│  │  [image thumb]            │  │  ← card with dark overlay
│  │  App Name                 │  │
│  │  Category Name       [→]  │  │
│  └───────────────────────────┘  │
│  ┌───────────────────────────┐  │
│  │  [image thumb]            │  │
│  │  App Name                 │  │
│  │  Category Name       [→]  │  │
│  └───────────────────────────┘  │
└─────────────────────────────────┘
```

**Rules**:
- Shows up to 3 most recently assigned images across all apps/categories
- Each card: `rounded-xl` (12px), full-width image (`aspect-[4/3]`, `object-cover`), dark gradient overlay at bottom
- Text overlay: app name (white 12px medium) + category name (gray 11px)
- "See All" link navigates to `/dashboard/manage`
- Cards gap: `gap-4` (16px)
- Source: uses `listApps()` data already in cache — shows first image per app

---

## WelcomeHome (Redesigned)

**File**: `frontend/src/features/dashboard/components/WelcomeHome.tsx`

**Changes from current**:
- Remove gradient backgrounds on cards (FR-020: no gradients)
- Replace gradient fills with `bg-brand-card` (#242424) surfaces
- Keep icon + title + description structure
- Apply new border: `border border-brand-border` (#2E2E2E)
- Section header follows new typography: 15px semibold white + "See All" gray 12px right

**App list row style** (for any app lists shown):
```
┌─────────────────────────────────────────────────────┐
│  [44px icon]  App Name (14px w500)            [Btn] │
│               Description (12px #9E9E9E)            │
├─────────────────────────────────────────────────────┤
```
Divider: `border-b border-brand-border` between rows.

---

## Brand Name String Replacement

All occurrences of the literal string "Wallpaper Studio" in the UI must use `t('brand.name')`:

| Location | Current | New |
|----------|---------|-----|
| `index.html` `<title>` | "Wallpaper Studio" | "Andrew's Studio" |
| `Sidebar.tsx` logo text | "Wallpaper Studio" | `t('brand.name')` |
| `TopBar.tsx` title | "Wallpaper Studio" | `t('brand.name')` |
| `WelcomeHome.tsx` header | "Welcome to Wallpaper Studio" | `Welcome to ${t('brand.name')}` |
