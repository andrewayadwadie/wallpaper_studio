# Feature Specification: Dashboard Redesign — Andrew's Studio

**Feature Branch**: `010-dashboard-redesign`
**Created**: 2026-03-12
**Status**: Draft
**Input**: User description: "Redesign the dashboard with the Fauget App Store design system. Dark theme, 3-zone layout, rebrand to Andrew's Studio with A monogram logo."

---

## Clarifications

### Session 2026-03-12

- Q: Which pages get the 3-zone right panel layout? → A: Dashboard Home page only. Tool pages (Manage, AI Generate, Upload, Unsplash Browser) use the full main content width with no right panel.
- Q: How should the Tailwind color tokens be migrated? → A: Remap in place — keep existing `brand-*` token names, change their values to match the new design system. All existing components automatically adopt new colors without file-by-file edits.
- Q: How should the Inter font be loaded? → A: Google Fonts CDN — add `<link rel="preconnect">` and `<link href="https://fonts.googleapis.com/css2?family=Inter...">` to `frontend/index.html`.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Admin Lands on the Redesigned Dashboard (Priority: P1)

An admin logs in and sees a completely redesigned dashboard that feels like a polished, production-grade app store management tool. The interface uses a deep charcoal dark theme, a compact 64px icon-only sidebar, and a clean 3-zone layout. The brand reads "Andrew's Studio" with a custom monogram logo in the top-left. The admin immediately recognizes the navigation icons and gets to work without any learning curve.

**Why this priority**: First impression and daily usability. Every admin session starts here.

**Independent Test**: Log in → confirm the layout shows 3 zones (sidebar, main content, right panel) → confirm brand name "Andrew's Studio" with "A" monogram → confirm dark theme colors match specification → confirm all existing navigation items are present and functional.

**Acceptance Scenarios**:

1. **Given** the admin navigates to `/dashboard`, **When** the page loads, **Then** the background is `#1A1A1A`, the sidebar is `#111111`, and card surfaces are `#242424`.
2. **Given** the page is loaded, **When** the admin looks at the top-left, **Then** they see an "A" monogram logo followed by the text "Andrew's Studio" in bold white.
3. **Given** the sidebar is visible, **When** the admin scans its icons, **Then** the icons are 20px, vertically stacked with equal spacing, active icon is white (`#FFFFFF`), and inactive icons are `#555555` — no label text visible.
4. **Given** the admin is on any dashboard page, **When** they look at the top navigation bar, **Then** they see the logo left, a pill-shaped search bar center, and a circular avatar with user name and email on the right.

---

### User Story 2 — Admin Browses the App Store Dashboard View (Priority: P1)

The main content area shows wallpaper apps in a styled list with colored app icons, app names in white, and descriptions in secondary gray. Section headers have a title on the left and a "See All" link on the right. A right panel shows featured content cards with image overlays.

**Why this priority**: Core content display — this is what the admin interacts with all day.

**Independent Test**: Navigate to the Manage Apps section → confirm app list rows show: 44px colored icon, white app name (14px medium), gray description (12px), right-aligned action button → confirm section headers have the correct typography → confirm right panel card layout.

**Acceptance Scenarios**:

1. **Given** the app list is visible, **When** the admin views a row, **Then** the app icon is 44px with a vivid colored fill and 10px border radius, the app name is white 14px medium, and the description is `#9E9E9E` 12px.
2. **Given** a section header is rendered, **When** the admin reads it, **Then** the title is white 15px semibold on the left and "See All" is `#9E9E9E` 12px on the right with 12px bottom margin.
3. **Given** the right panel is visible, **When** the admin looks at content cards, **Then** cards have 12px border radius, a full-width image with a dark overlay, text overlaid at the bottom, and 16px gap between cards.
4. **Given** an action button is present, **When** the admin views it, **Then** the button background is `#4CAF50`, text is white 11px medium, padding is 6px×14px, and border radius is 6px.

---

### User Story 3 — Admin Experiences the Rebranded Identity (Priority: P2)

The dashboard consistently shows "Andrew's Studio" branding across all pages. The "A" monogram is a geometric letterform in the same font style — not a raster image but an SVG or CSS-based mark. All references to "Wallpaper Studio" are replaced.

**Why this priority**: Brand consistency matters for trust and ownership. All pages must reflect the new identity.

**Independent Test**: Navigate through every dashboard page (Home, Manage, Upload, AI Generate, Unsplash Browser) → confirm "Andrew's Studio" appears in the sidebar header on every page → confirm no page still shows "Wallpaper Studio".

**Acceptance Scenarios**:

1. **Given** the admin is on any dashboard page, **When** they look at the sidebar header, **Then** "Andrew's Studio" with the "A" monogram is always visible.
2. **Given** the browser tab is visible, **When** the admin checks the page title, **Then** it reads "Andrew's Studio" (not "Wallpaper Studio").
3. **Given** the admin uses Arabic language, **When** the sidebar header renders, **Then** the brand name renders correctly in RTL context without breaking the layout.

---

### User Story 4 — Admin Uses the Interface in Arabic (RTL) (Priority: P2)

When the admin switches to Arabic, the entire redesigned layout mirrors correctly: the sidebar moves to the right, the main content and right panel swap sides, text is right-aligned, and the monogram logo still appears on the correct side.

**Why this priority**: RTL compliance is non-negotiable per project constitution.

**Independent Test**: Switch to Arabic → confirm layout direction flips → confirm sidebar icon positions mirror → confirm all new color tokens and spacing are preserved in RTL → confirm "Andrew's Studio" text renders in correct RTL position.

**Acceptance Scenarios**:

1. **Given** Arabic is the active language, **When** the dashboard loads, **Then** the layout direction is RTL and all Tailwind logical CSS properties apply correctly.
2. **Given** RTL mode is active, **When** the admin views the sidebar, **Then** icons are on the right edge and the main content flows to the left.

---

### Edge Cases

- What happens on very small screens (< 768px)? → Sidebar collapses to a bottom navigation or hidden drawer; main content takes full width. (Responsive behavior is out of scope for this redesign — desktop-first.)
- What if the user has a very long email address? → The top nav email text truncates with ellipsis after a max width of 180px.
- What if the Inter/DM Sans font fails to load? → Falls back to system-ui, then sans-serif — layout must not break.
- What if an app has no icon color defined? → Default to `#2E2E2E` (input fill color) as neutral fallback.

---

## Requirements *(mandatory)*

### Functional Requirements

**Color System**

- **FR-001**: The main canvas background MUST be `#1A1A1A`.
- **FR-002**: The sidebar background MUST be `#111111`.
- **FR-003**: All card and panel surfaces MUST use `#242424`.
- **FR-004**: Input fields and search bars MUST use `#2E2E2E` as fill.
- **FR-005**: All dividers and borders MUST use `#2E2E2E`.
- **FR-006**: Active sidebar icons MUST be `#FFFFFF`; inactive icons MUST be `#555555`.
- **FR-007**: Accent colors (orange `#FF6B35`, blue `#4A90E2`, green `#4CAF50`, purple `#7B68EE`, red `#E84040`, yellow `#F5C518`) MUST be used exclusively for app icons and action buttons — not for backgrounds or borders.

**Typography**

- **FR-008**: The font family MUST be Inter or DM Sans loaded via the project's font setup. System fonts are acceptable as fallback only.
- **FR-009**: Page titles (H1) MUST be bold, 20–22px, white.
- **FR-010**: Section headings (H2) MUST be semibold, 15px, white.
- **FR-011**: App names in list rows MUST be 14px, weight 500, white.
- **FR-012**: App descriptions and secondary text MUST be 12px, `#9E9E9E`.
- **FR-013**: "See All" links MUST be 12px, `#9E9E9E`.
- **FR-014**: The brand logo text "Andrew's Studio" MUST be bold, ~22px, white, tight tracking.
- **FR-015**: No serif fonts anywhere in the interface.

**Layout**

- **FR-016**: The Dashboard Home page MUST use a 3-zone horizontal layout: icon sidebar (64px wide) + main content (~60%) + right panel (~35%). All other pages (Manage, AI Generate, Upload, Unsplash Browser) use a 2-zone layout: icon sidebar (64px) + full-width main content.
- **FR-017**: The sidebar MUST be icon-only with no visible text labels. Icons MUST be 20px and vertically stacked with equal spacing.
- **FR-018**: The top navigation bar MUST contain: logo + brand name (left), pill-shaped search bar (center, 20px border-radius, `#2E2E2E` fill), circular avatar + user name + email (right).
- **FR-019**: There MUST be no drop shadows on any element — depth created by background color contrast only.
- **FR-020**: There MUST be no gradients on background surfaces.
- **FR-021**: All card/panel border-radius MUST be 12px. App icon border-radius MUST be 10px. Button border-radius MUST be 6px. Avatar MUST be 50% (circle).

**Components**

- **FR-022**: App list rows MUST show: 44px colored app icon (10px radius) + name/description column + right-aligned action area, separated by `#2E2E2E` divider lines between rows.
- **FR-023**: Section headers MUST show: title (left, white 15px semibold) + "See All" link (right, gray 12px) + 12px bottom margin.
- **FR-024**: App grid icons MUST be 52px squares with vivid colored fills, a white icon symbol inside, and a white 11px centered label below.
- **FR-025**: The "Download" / primary action button MUST use `#4CAF50` background, white text (11px medium), 6px×14px padding, and 6px border-radius.
- **FR-026**: Right panel content cards MUST be full-width with 12px border-radius, real or placeholder image with dark overlay, text overlaid at the bottom, and 16px gap between cards.

**Branding**

- **FR-027**: All occurrences of "Wallpaper Studio" in the UI MUST be replaced with "Andrew's Studio".
- **FR-028**: The browser/page title MUST read "Andrew's Studio".
- **FR-029**: The sidebar header MUST display an "A" monogram mark followed by "Andrew's Studio" text.
- **FR-030**: The "A" monogram MUST be a vector/CSS-based letterform (not a raster image) — a stylized uppercase A consistent with the Inter/DM Sans typeface.
- **FR-031**: The branding MUST remain correct and visible in both LTR (English) and RTL (Arabic) layouts.

**RTL Compliance**

- **FR-032**: All layout directional classes MUST use Tailwind CSS logical properties (`ps-`, `pe-`, `ms-`, `me-`, `start-`, `end-`) — no `pl-`, `pr-`, `ml-`, `mr-`, `left-`, `right-` classes.
- **FR-033**: The redesigned layout MUST mirror correctly when Arabic language is active.

### Key Entities

- **Design Token**: A named color, font size, spacing, or radius value from the design system. All visual decisions reference these tokens.
- **Brand Mark**: The "A" monogram logo — a CSS/SVG geometric letterform representing "Andrew's Studio". Not a raster image.
- **Sidebar Icon**: A 20px lucide-react icon used for navigation. Active state = white; inactive = `#555555`.

## Assumptions

- "Andrew's Studio" replaces "Wallpaper Studio" in all visible UI text. The underlying codebase variable names (e.g., component names, file names) may remain unchanged.
- The "A" monogram is implemented as a stylized `<span>` or inline SVG using the brand's typography — not a separately designed logo file.
- Inter font is loaded via Google Fonts CDN: `<link rel="preconnect" href="https://fonts.googleapis.com">` and `<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">` added to `frontend/index.html`. DM Sans is an acceptable CDN fallback if Inter is unavailable.
- The redesign applies to the `DashboardLayout.tsx` shell and all pages within it. The login page is out of scope.
- The existing `brand-*` Tailwind token values are remapped in `tailwind.config.ts` to the new design system colors (e.g., `brand-bg` → `#1A1A1A`, `brand-sidebar` → `#111111`, `brand-card` → `#242424`, `brand-border` → `#2E2E2E`). Token names are preserved so no component files need updating. New accent tokens are added alongside for the vivid icon colors.
- Desktop-first design (min-width: 1024px). Responsive/mobile layout is explicitly out of scope.
- Right panel content is populated by existing data queries; only the visual presentation changes.
- The star rating component uses `#F5C518` (yellow) for filled stars.
- The search bar in the top nav is presentational in this redesign (no new search functionality is added).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All 7 dashboard pages (Home, Manage, AI Generate, Unsplash Browser, Upload, and any others) render with the new dark theme colors — zero pages still show the old `brand-bg` purple background.
- **SC-002**: The brand name "Andrew's Studio" with the "A" monogram appears on every dashboard page — zero occurrences of "Wallpaper Studio" remain in the rendered UI.
- **SC-003**: The sidebar renders as icon-only, 64px wide, with correct active/inactive icon colors — verifiable in under 30 seconds by visual inspection.
- **SC-004**: All new color tokens pass WCAG AA contrast ratio (4.5:1) for text on background combinations — white text on `#242424` background achieves ≥ 4.5:1.
- **SC-005**: The layout renders correctly in both LTR (English) and RTL (Arabic) modes — confirmed by switching language and observing zero layout breakage.
- **SC-006**: The TypeScript compilation passes with zero errors after the redesign changes.
- **SC-007**: An admin unfamiliar with the old dashboard can navigate to any section in under 60 seconds using the new sidebar icons alone.
