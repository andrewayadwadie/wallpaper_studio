# Data Model: Dashboard Redesign — Andrew's Studio

**Branch**: `010-dashboard-redesign` | **Date**: 2026-03-12

> This is a pure frontend UI redesign. No database schema changes. No new API endpoints. All data shown in the redesigned UI comes from existing queries.

---

## Design Token Mapping

### `frontend/tailwind.config.ts` — Updated Color Tokens

```typescript
colors: {
  brand: {
    // ── Remapped (same names, new values) ─────────────────
    bg:             '#1A1A1A',   // was #0d0621 — main canvas
    sidebar:        '#111111',   // was #160d38 — sidebar background
    card:           '#242424',   // was #1a1040 — card/panel surfaces
    muted:          '#9E9E9E',   // was #94a3b8 — secondary text
    border:         '#2E2E2E',   // was rgba(255,255,255,0.07) — dividers
    // ── Kept unchanged ────────────────────────────────────
    cyan:           '#00e5ff',   // primary accent (active state, some highlights)
    'cyan-dark':    '#00bcd4',
    purple:         '#7c3aed',
    'purple-light': '#a855f7',
    // ── New tokens ────────────────────────────────────────
    input:          '#2E2E2E',   // input/search field fills
    inactive:       '#555555',   // inactive sidebar icon color
    'accent-orange':'#FF6B35',   // app icon backgrounds
    'accent-blue':  '#4A90E2',   // app icon backgrounds
    'accent-green': '#4CAF50',   // download/action button fill
    'accent-purple':'#7B68EE',   // app icon backgrounds
    'accent-red':   '#E84040',   // app icon backgrounds
    'accent-yellow':'#F5C518',   // star ratings
  }
}
```

### Font Family Addition

```typescript
fontFamily: {
  sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
}
```

---

## Component Interface Contracts

### `Sidebar.tsx` (new props interface)

```typescript
interface SidebarProps {
  onClose?: () => void   // mobile drawer close callback (unchanged)
}

interface NavItem {
  key: string            // i18n key for aria-label
  icon: LucideIcon       // lucide-react icon component
  to: string             // route path
}
```

**Nav items** (unchanged routes, new visual treatment):
```typescript
const NAV_ITEMS: NavItem[] = [
  { key: 'nav.dashboard', icon: LayoutDashboard, to: '/dashboard' },
  { key: 'nav.manage',    icon: AppWindow,       to: '/dashboard/manage' },
  { key: 'nav.ai',        icon: Sparkles,        to: '/dashboard/ai' },
  { key: 'nav.unsplash',  icon: Search,          to: '/dashboard/unsplash' },
  { key: 'nav.upload',    icon: Upload,          to: '/dashboard/upload' },
  { key: 'nav.notifications', icon: Bell,        to: '/dashboard/notifications' },
]
```

### `TopBar.tsx` (new structure)

```typescript
interface TopBarProps {
  onMenuClick: () => void   // unchanged
}

// User data sourced from: useAuthStore().user (already available)
// avatar: generated via initials or placeholder
```

### `RightPanel.tsx` (new component)

```typescript
// No props — reads data from existing TanStack Query cache
// Displays last N images across all categories using listApps() + getCategoryImages()
// Pure presentational: shows image thumb, category name, "View" link

interface FeaturedCard {
  imageUrl: string
  thumbUrl: string
  categoryName: string
  appName: string
  isTopRated: boolean
}
```

---

## Layout Dimensions (Tailwind Classes)

| Element | Old | New |
|---------|-----|-----|
| Sidebar width | `w-64` (256px) | `w-16` (64px) |
| Main offset | `md:ms-64` | `md:ms-16` |
| TopBar height | `h-16` (64px) | `h-14` (56px) |
| Sidebar icon size | `w-5 h-5` (20px) | `w-5 h-5` (20px, unchanged) |
| App icon size | varies | `w-11 h-11` (44px) with `rounded-[10px]` |
| Card radius | varies | `rounded-xl` (12px) |
| Button radius | varies | `rounded-md` (6px) |
| Avatar | varies | `rounded-full w-8 h-8` (32px circle) |
| Search bar | N/A | `rounded-full` (pill) |

---

## i18n Key Additions

### `en/common.json`
```json
{
  "brand": {
    "name": "Andrew's Studio",
    "tagline": "Wallpaper content management"
  },
  "topBar": {
    "searchPlaceholder": "Search apps, categories, images..."
  }
}
```

### `ar/common.json`
```json
{
  "brand": {
    "name": "استوديو أندرو",
    "tagline": "إدارة محتوى الخلفيات"
  },
  "topBar": {
    "searchPlaceholder": "ابحث في التطبيقات والفئات والصور..."
  }
}
```

---

## No Backend Changes

- No new Prisma models
- No new API endpoints
- No changes to existing API response shapes
- Right panel data uses existing `listApps()` + `getCategoryImages()` queries already in the cache
