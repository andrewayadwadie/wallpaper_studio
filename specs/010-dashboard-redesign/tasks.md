# Tasks: Dashboard Redesign — Andrew's Studio

**Input**: Design documents from `/specs/010-dashboard-redesign/`
**Prerequisites**: plan.md ✅ spec.md ✅ research.md ✅ data-model.md ✅ contracts/ui-components.md ✅ quickstart.md ✅

**Tests**: No test tasks generated (not requested in spec).

**Organization**: Tasks grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)
- Exact file paths in all descriptions

---

## Phase 1: Setup (Blocking — Design Token Foundation)

**Purpose**: Remap all color tokens and load Inter font. This is the single highest-leverage change — once done, every component automatically reflects the new colors. Must complete before any layout or component work.

**⚠️ CRITICAL**: Run before any other task — token remap affects every component.

- [X] T001 Update `frontend/tailwind.config.ts` — remap existing brand token VALUES (keep names): `brand.bg` → `#1A1A1A`, `brand.sidebar` → `#111111`, `brand.card` → `#242424`, `brand.muted` → `#9E9E9E`, `brand.border` → `#2E2E2E`; ADD new tokens: `brand.input: '#2E2E2E'`, `brand.inactive: '#555555'`, `brand['accent-orange']: '#FF6B35'`, `brand['accent-blue']: '#4A90E2'`, `brand['accent-green']: '#4CAF50'`, `brand['accent-purple']: '#7B68EE'`, `brand['accent-red']: '#E84040'`, `brand['accent-yellow']: '#F5C518'`; ADD `fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] }` to theme.extend
- [X] T002 Update `frontend/index.html` — change `<title>Wallpaper Studio</title>` to `<title>Andrew's Studio</title>`; add before `</head>`: `<link rel="preconnect" href="https://fonts.googleapis.com">`, `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`, `<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">`

**Checkpoint**: All purple backgrounds (`#0d0621`, `#160d38`, `#1a1040`) replaced by charcoal (`#1A1A1A`, `#111111`, `#242424`). Inter font loads. Browser tab reads "Andrew's Studio".

---

## Phase 2: Foundational (Shared i18n Strings)

**Purpose**: Add all new i18n keys that multiple components depend on. Must complete before any component rewrites.

**⚠️ CRITICAL**: Complete before Phase 3.

- [X] T003 [P] Update `frontend/src/shared/i18n/locales/en/common.json` — add at top level: `"brand": { "name": "Andrew's Studio", "tagline": "Wallpaper content management" }` and `"topBar": { "searchPlaceholder": "Search apps, categories, images..." }`
- [X] T004 [P] Update `frontend/src/shared/i18n/locales/ar/common.json` — add at top level: `"brand": { "name": "استوديو أندرو", "tagline": "إدارة محتوى الخلفيات" }` and `"topBar": { "searchPlaceholder": "ابحث في التطبيقات والفئات والصور..." }`

**Checkpoint**: Both locale files contain `brand.name` and `topBar.searchPlaceholder` keys.

---

## Phase 3: User Story 1 — Dark Theme + Branding (Priority: P1) 🎯 MVP

**US1 Goal**: Admin loads the dashboard and sees the new charcoal dark theme with "Andrew's Studio" branding. No purple background anywhere. Token remap (Phase 1) handles most components automatically — this phase handles the layout shell and brand text.

**Independent Test**: Navigate to any dashboard page → confirm `#1A1A1A` background, `#111111` sidebar, `#242424` card surfaces, zero purple. Confirm "Andrew's Studio" text in sidebar. Confirm browser tab reads "Andrew's Studio".

- [X] T005 [US1] Rewrite `frontend/src/layouts/Sidebar.tsx` — change width from `w-64` to `w-16`; remove all text labels from nav items; render only icons (w-5 h-5, 20px); active icon: `text-white`, inactive: `text-brand-inactive`; NO background highlight on active — color only; add "A" monogram at top: `<div className="w-8 h-8 rounded-lg bg-brand-input flex items-center justify-center mb-4"><span className="text-white font-bold text-lg leading-none">A</span></div>`; replace hardcoded "Wallpaper Studio" logo text with `t('brand.name')` (rendered only as aria-label since sidebar is icon-only); keep mobile drawer behavior; use logical CSS classes (`ps-`, `pe-`) only
- [X] T006 [US1] Update `frontend/src/layouts/DashboardLayout.tsx` — change sidebar offset from `md:ms-64` to `md:ms-16`; change drawer width from `w-64` to `w-16`; no other changes needed (token remap handles background colors)
- [X] T007 [US1] Rewrite `frontend/src/layouts/TopBar.tsx` — change height from `h-16` to `h-14`; add `border-b border-brand-border`; LEFT zone: `<div className="flex items-center gap-2 flex-shrink-0"><div className="w-8 h-8 rounded-lg bg-brand-input flex items-center justify-center"><span className="text-white font-bold text-lg leading-none">A</span></div><span className="text-white font-bold text-[22px] tracking-tight hidden md:block">{t('brand.name')}</span></div>`; CENTER zone: pill search input `rounded-full bg-brand-input h-9` with Search icon `ps-9` and placeholder `t('topBar.searchPlaceholder')`, use `flex-1 flex justify-center` with `max-w-sm`; RIGHT zone: circular avatar `w-8 h-8 rounded-full bg-brand-accent-purple` with user initials, user name (13px medium white, `hidden lg:block`), user email (11px `text-brand-muted`, truncate `max-w-[180px]`); keep language toggle button; remove old hamburger+title structure for desktop; all directional CSS uses logical properties (`ps-`, `pe-`, `start-`, `end-`)
- [X] T008 [US1] Update `frontend/src/features/dashboard/components/WelcomeHome.tsx` — replace header "Welcome to Wallpaper Studio" with `Welcome to ${t('brand.name')}`; remove gradient backgrounds from feature cards (replace `bg-gradient-to-br from-... to-...` with `bg-brand-card`); add `border border-brand-border` to each card; remove any `shadow-*` classes; keep icon + title + description card structure; update section header typography: title `text-[15px] font-semibold text-white`, "See All" link `text-[12px] text-brand-muted`; ensure no hardcoded color strings remain

**Checkpoint**: All pages show charcoal theme. "Andrew's Studio" in sidebar + topbar. Zero purple. Sidebar is 64px icon-only.

---

## Phase 4: User Story 2 — App Store Content Components (Priority: P1)

**US2 Goal**: App list rows, section headers, and right panel cards render with the Fauget App Store visual style — colored app icon squares, correct typography, green action buttons, no drop shadows.

**Independent Test**: Navigate to `/dashboard/manage` → confirm app rows show 44px colored icon (10px radius) + white 14px name + gray 12px description + divider lines. Confirm no drop shadows on any element. Confirm no background gradients.

- [X] T009 [P] [US2] Audit and update `frontend/src/features/apps-management/components/AppCard.tsx` — verify app icon renders as 44px square (`w-11 h-11`) with `rounded-[10px]`; confirm icon background uses a vivid accent color (e.g., `bg-brand-accent-orange`, `bg-brand-accent-blue`); app name: `text-sm font-medium text-white`; description: `text-xs text-brand-muted`; remove any `shadow-*` classes; add `border-b border-brand-border` divider at bottom of row; right-aligned action area uses `text-xs` button with `bg-brand-accent-green rounded-md px-3 py-1.5 text-white font-medium`
- [X] T010 [P] [US2] Create `frontend/src/layouts/RightPanel.tsx` — new component; uses `useQuery({ queryKey: ['apps'], queryFn: listApps, staleTime: 30_000 })` from `@/features/apps-management/api/appsManagementApi`; renders a section header (`text-[15px] font-semibold text-white` left + "See All" `text-[12px] text-brand-muted` right linking to `/dashboard/manage`); maps first 3 apps to `FeaturedCard` components; each card: `rounded-xl overflow-hidden bg-brand-card relative aspect-[4/3]`; image `<img>` with `object-cover w-full h-full`; dark gradient overlay `absolute inset-0 bg-gradient-to-t from-black/70 to-transparent`; text overlay at bottom `absolute bottom-0 start-0 end-0 p-3`: app name `text-white text-xs font-medium` + category count `text-brand-muted text-[11px]`; show placeholder `bg-brand-card` skeleton if no apps; `gap-4` between cards; RTL-safe with logical CSS
- [X] T011 [US2] Update `frontend/src/pages/DashboardHomePage.tsx` — wrap content in `<div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6">` with `<Suspense fallback={<SkeletonHomePage />}><WelcomeHome /></Suspense>` on left and `<RightPanel />` on right; import `RightPanel` from `@/layouts/RightPanel`

**Checkpoint**: `/dashboard` Home page shows 2-column layout with right panel on desktop. App list rows in Manage Apps show colored icons, correct typography, divider lines. No shadows anywhere.

---

## Phase 5: User Story 3 — Branding Consistency Across All Pages (Priority: P2)

**US3 Goal**: "Andrew's Studio" appears on every page. Zero occurrences of "Wallpaper Studio" in the rendered UI. Page title in browser tab is correct.

**Independent Test**: Navigate through all 6 dashboard routes (Home, Manage, AI, Unsplash, Upload, Notifications) → confirm "Andrew's Studio" + "A" monogram visible in sidebar on every page → grep rendered HTML for "Wallpaper Studio" → zero results.

- [X] T012 [P] [US3] Search for remaining "Wallpaper Studio" string occurrences in frontend source files and replace with `t('brand.name')` — check: `frontend/src/features/dashboard/components/WelcomeHome.tsx` (already handled in T008), `frontend/src/main.tsx` (document.title if set), any other `.tsx/.ts` files; run: `grep -r "Wallpaper Studio" frontend/src/` to find all remaining occurrences and fix each
- [X] T013 [P] [US3] Verify `frontend/src/shared/i18n/locales/en/common.json` and `frontend/src/shared/i18n/locales/ar/common.json` contain no hardcoded "Wallpaper Studio" string values; update any nav tooltip or aria-label that still references the old name

**Checkpoint**: `grep -r "Wallpaper Studio" frontend/src/` returns zero results. Every page shows "Andrew's Studio".

---

## Phase 6: User Story 4 — RTL Layout Compliance (Priority: P2)

**US4 Goal**: Switching to Arabic mirrors the layout correctly — sidebar moves to right, TopBar mirrors, all spacing uses logical CSS. Zero layout breakage in RTL mode.

**Independent Test**: Switch language to Arabic → sidebar appears on the RIGHT edge → TopBar logo on right, search center, avatar on left → all text right-aligned → switch back to English → returns to normal LTR.

- [X] T014 [P] [US4] Audit `frontend/src/layouts/Sidebar.tsx` for any `left-`, `right-`, `pl-`, `pr-`, `ml-`, `mr-` Tailwind classes and replace with logical equivalents (`start-`, `end-`, `ps-`, `pe-`, `ms-`, `me-`) — all Sidebar positioning must use logical CSS
- [X] T015 [P] [US4] Audit `frontend/src/layouts/TopBar.tsx` for any directional Tailwind classes — ensure search bar uses `ps-9` (not `pl-9`) for icon offset; ensure all padding/margin uses logical properties; confirm brand name + monogram position is correct in RTL (it will be on the right in RTL, which is correct)
- [X] T016 [P] [US4] Audit `frontend/src/layouts/RightPanel.tsx` — ensure all padding uses logical CSS; card text overlay uses `start-0 end-0` (not `left-0 right-0`); section header uses `justify-between` (works in both directions)

**Checkpoint**: Switch to Arabic → layout mirrors perfectly. Switch back → returns to LTR. Zero layout breakage.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T017 [P] Run `cd frontend && npx tsc --noEmit` — fix any TypeScript errors introduced by the redesign (common: missing prop types on RightPanel, import path issues, useTranslation key types)
- [X] T018 [P] Verify WCAG AA contrast: inspect white text on `#242424` (expect ≥ 4.5:1 = 9.73:1 ✓); inspect `#9E9E9E` on `#1A1A1A` (expect ≥ 4.5:1 = 4.61:1 ✓); verify `#555555` inactive icons on `#111111` sidebar for information-only elements (3:1 acceptable for non-text)
- [X] T019 [P] Verify no drop shadows: grep for `shadow-` classes in all modified files (`Sidebar.tsx`, `TopBar.tsx`, `RightPanel.tsx`, `WelcomeHome.tsx`) — remove any found; depth must be created by background color contrast only
- [X] T020 Verify no background gradients on surfaces: grep for `bg-gradient-` in `WelcomeHome.tsx` and `RightPanel.tsx` (note: RightPanel uses gradient OVERLAY on images which is allowed per spec — this is an image overlay, not a background surface gradient); confirm WelcomeHome card backgrounds are flat `bg-brand-card`
- [X] T021 [P] Visual verification across all routes — navigate to: `/dashboard` (Home), `/dashboard/manage`, `/dashboard/ai`, `/dashboard/unsplash`, `/dashboard/upload`, `/dashboard/notifications`; confirm each shows: charcoal dark background, 64px icon sidebar, new TopBar, "Andrew's Studio" branding, zero purple elements

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Token Remap)**: No dependencies — run first, blocks everything
- **Phase 2 (i18n)**: Depends on Phase 1 being committed — blocks Phase 3 (brand name keys)
- **Phase 3 (US1 - Core Redesign)**: Depends on Phase 1 + Phase 2
- **Phase 4 (US2 - Content Components)**: Depends on Phase 1 + Phase 2; can run in parallel with Phase 3 backend work
- **Phase 5 (US3 - Branding)**: Depends on Phase 3 (Sidebar + TopBar must exist first)
- **Phase 6 (US4 - RTL)**: Depends on Phase 3 + Phase 4 (components must exist to audit them)
- **Phase 7 (Polish)**: Depends on all previous phases

### Within Phase 3 (sequential order required)
T005 (Sidebar) → T006 (Layout offset) → T007 (TopBar) → T008 (WelcomeHome)

### Parallel Opportunities

**Phase 2** (both run simultaneously):
```
T003 en/common.json
T004 ar/common.json
```

**Phase 4** (T009 and T010 run simultaneously; T011 after both):
```
T009 AppCard.tsx audit [P]
T010 RightPanel.tsx [P]
→ T011 DashboardHomePage.tsx
```

**Phase 5** (both run simultaneously):
```
T012 grep + fix remaining "Wallpaper Studio"
T013 verify locale files
```

**Phase 6** (all three run simultaneously):
```
T014 Sidebar RTL audit
T015 TopBar RTL audit
T016 RightPanel RTL audit
```

**Phase 7** (T017, T018, T019, T021 run simultaneously; T020 after T019):
```
T017 TypeScript check
T018 WCAG contrast check
T019 Shadow audit
T021 Visual verification
```

---

## Implementation Strategy

### MVP First (User Stories 1 + Core)

1. **Phase 1**: Token remap in `tailwind.config.ts` + `index.html` — immediately transforms all pages
2. **Phase 2**: Add i18n keys for brand name
3. **Phase 3** (US1): Rewrite Sidebar (icon-only 64px), update Layout offset, rewrite TopBar, update WelcomeHome — core redesign complete
4. **STOP and VALIDATE**: Visual check that theme looks correct, sidebar is 64px icon-only, TopBar has new layout, brand reads "Andrew's Studio"

### Incremental Delivery

1. **Phase 1 + 2** → Tokens + i18n foundation (takes effect immediately)
2. **Phase 3** (US1) → Core visual identity: sidebar, topbar, home page
3. **Phase 4** (US2) → Content components: app rows, right panel
4. **Phase 5** (US3) → Brand consistency: zero "Wallpaper Studio" remaining
5. **Phase 6** (US4) → RTL audit and compliance
6. **Phase 7** → TypeScript, contrast, polish

### Task Count Summary

| Phase | Tasks | Parallelizable |
|---|---|---|
| Phase 1: Token Remap | T001–T002 (2) | 0 |
| Phase 2: i18n | T003–T004 (2) | 2 |
| Phase 3: US1 Core | T005–T008 (4) | 0 (sequential) |
| Phase 4: US2 Content | T009–T011 (3) | 2 |
| Phase 5: US3 Branding | T012–T013 (2) | 2 |
| Phase 6: US4 RTL | T014–T016 (3) | 3 |
| Phase 7: Polish | T017–T021 (5) | 4 |
| **Total** | **21 tasks** | **13 parallelizable** |

---

## Notes

- T001 (tailwind.config.ts token remap) is the highest-leverage single task — it instantly updates every component that uses `brand-*` tokens without any additional file edits
- `brand-cyan` (#00e5ff) is deliberately KEPT at its current value — it is used as the primary active accent in some components and visually works well with the new charcoal theme
- RightPanel's dark gradient overlay (`bg-gradient-to-t from-black/70`) is an IMAGE overlay, not a background surface gradient — it is allowed by the spec (FR-020 prohibits background surface gradients, not image overlays)
- All directional Tailwind classes must use logical CSS: `ps-`, `pe-`, `ms-`, `me-`, `start-`, `end-` — this is enforced in T014–T016 audit tasks
- The `w-8 h-8` "A" monogram appears BOTH in the sidebar header AND in the TopBar left zone — this is intentional for identity consistency
- The mobile drawer (hamburger behavior) still exists but uses the new 64px icon-only sidebar when open
