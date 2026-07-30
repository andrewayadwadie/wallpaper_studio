# Feature Specification: Category Media Manager Modal

**Feature Branch**: `020-category-media-manager`
**Created**: 2026-07-27
**Status**: Draft
**Input**: User description: "Category Media Manager Modal (Apps & Categories) — clicking a category opens a large modal showing all of that category's media in a grid, with multi-select and bulk actions (bulk delete, bulk edit), plus drill-down into sub-categories inside the same modal with breadcrumb navigation. Fully localized (AR/EN, RTL/LTR), with loading/empty/error states."

## Clarifications

### Session 2026-07-27

- Q: Does select-all cover only loaded items, or every item at the level? → A: Loaded-only by default, plus an explicit "select all N at this level" control; bulk operations accept either an id list or a level-scoped filter with exclusions
- Q: How does a bulk request identify an item, given media comes from two separate record sources? → A: Every reference carries an explicit source plus an identifier; the server routes each entry to the right store and rejects unknown sources at validation
- Q: What happens to images sitting in a classification-type category with no sub-category assigned? → A: Shown as a virtual "Unassigned" entry beside the sub-category cards, drillable like any other level, hidden when its count is zero
- Q: What happens when a bulk move targets a destination that already holds an equivalent item? → A: Skip that item without deleting it, report it as an "already in destination" per-item outcome, and move the rest of the batch
- Q: What observability is required for bulk operations and the file-deletion worker? → A: Structured logs per operation and per worker failure, plus a durable audit record per bulk operation and a countable signal for worker failures and orphaned files

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse a category's media in one place (Priority: P1)

An administrator managing an app opens the Apps & Categories section, picks an app, and sees its category list. They click a category and a large modal opens showing every media item in that category as a visual grid of wallpaper-shaped tiles. They scroll and more items load automatically until the category is exhausted. Clicking a tile (when nothing is selected) opens a large preview of that image.

**Why this priority**: Without a readable, complete view of a category's contents, no other action in this feature is possible. This alone replaces the current need to guess what a category holds, and is independently shippable.

**Independent Test**: Open a category containing at least 100 media items; confirm the modal opens, the first page renders as a grid, scrolling loads further pages, the item count is shown, and each tile renders its image (or a clear fallback if the image is unavailable).

**Acceptance Scenarios**:

1. **Given** an app with a category holding media items, **When** the administrator clicks that category, **Then** a large modal opens showing the category name, the total item count, and a grid of the category's media.
2. **Given** the modal is open on a category with more items than one page, **When** the administrator scrolls to the end of the loaded items, **Then** the next page loads and appends to the grid without losing scroll position.
3. **Given** the modal is open and no items are selected, **When** the administrator clicks a media tile, **Then** a large preview of that item opens.
4. **Given** a media item whose image cannot be loaded, **When** the grid renders it, **Then** a visible placeholder/fallback is shown in place of a broken image and the item remains selectable.
5. **Given** a category with no media, **When** the modal opens, **Then** an empty state with an explanatory message and an action to add media is shown.
6. **Given** the media list fails to load, **When** the modal renders, **Then** an error message with a retry action is shown, and retrying re-attempts the load.

---

### User Story 2 - Select many items at once (Priority: P1)

The administrator turns on selection by ticking items in the grid. They can tick items one by one, tick everything currently loaded with one control, shift-click to select a contiguous range, and see a live count of how many of the total items are selected. Deselecting is equally easy.

**Why this priority**: Selection is the precondition for every bulk action. It is separately demonstrable (a user can select and clear without any destructive operation existing yet).

**Independent Test**: Open a category with 1,000+ items, select individual items, use select-all, shift-click a range, and confirm the counter is accurate and the grid stays responsive throughout.

**Acceptance Scenarios**:

1. **Given** the grid is displayed, **When** the administrator activates the selection control on a tile, **Then** that item is marked selected and the selection counter increases by one.
2. **Given** at least one item is selected, **When** the administrator clicks any tile body, **Then** that tile's selection toggles instead of opening a preview.
3. **Given** no items are selected, **When** the administrator uses the master selection control, **Then** all currently loaded items become selected and the control shows an "all" state.
4. **Given** some but not all loaded items are selected, **When** the administrator views the master selection control, **Then** it shows a distinct partial state, and activating it selects all loaded items.
5. **Given** all loaded items are selected, **When** the administrator activates the master selection control, **Then** all items are deselected.
6. **Given** an item was previously clicked, **When** the administrator shift-clicks a later item, **Then** every item between the two (inclusive) becomes selected.
7. **Given** items are selected, **When** the administrator views the header, **Then** a counter reads how many of the total items are selected, in the active language and correct plural form.
8. **Given** a category with 1,000+ loaded items, **When** the administrator toggles a single item's selection, **Then** the interface responds without perceptible delay.
9. **Given** items are selected and the level holds more items than are loaded, **When** the administrator views the selection area, **Then** a "select all N at this level" control is offered, and using it marks the entire level as selected with the counter showing the level's full total.
10. **Given** the entire level is selected, **When** the administrator deselects an individual item, **Then** the selection remains whole-level-minus-that-item and the counter decreases by one.

---

### User Story 3 - Delete many items in one action (Priority: P1)

With items selected, an actions bar appears. The administrator chooses to delete, confirms in a dialog that states exactly how many items will be removed, and the whole selection is deleted in one operation. The grid updates, the count updates, and a success message appears. If some items could not be deleted, the administrator is told which and why.

**Why this priority**: Bulk cleanup is the main pain the feature exists to solve; it is the highest-value destructive capability and depends only on Stories 1 and 2.

**Independent Test**: Select 50 items in a category, delete them, and confirm the confirmation states "50", the items disappear, the total count drops by 50, and a success message is shown.

**Acceptance Scenarios**:

1. **Given** one or more items are selected, **When** the administrator views the modal footer, **Then** an actions bar appears offering delete, edit, and clear-selection.
2. **Given** the administrator chooses delete, **When** the confirmation dialog appears, **Then** it states the exact number of items to be deleted and requires explicit confirmation before anything is removed.
3. **Given** the administrator confirms deletion, **When** the operation runs, **Then** all selected items are removed in a single operation (not one request per item) and the grid reflects the removal.
4. **Given** the deletion succeeds, **When** it completes, **Then** the selection is cleared, the item count is refreshed, and a success message is shown.
5. **Given** the deletion fails, **When** the error is returned, **Then** the removed items reappear in the grid and an error message is shown.
6. **Given** some selected items no longer exist or do not belong to the current app, **When** the deletion completes, **Then** the administrator sees how many succeeded and how many failed, with a reason per failed item.
7. **Given** more items are selected than the per-operation limit allows, **When** the administrator confirms deletion, **Then** the system still processes the whole selection and reports one combined result.

---

### User Story 4 - Edit many items in one action (Priority: P2)

With items selected, the administrator opens a bulk edit panel, changes one or more shared properties (such as moving the items to a different category), applies, and every selected item is updated in one operation. Fields left untouched are not changed.

**Why this priority**: High value for reorganising libraries, but the library is usable without it; it is strictly additive to Stories 1–3.

**Independent Test**: Select 20 items, move them to another category via bulk edit, and confirm all 20 disappear from the source category and appear in the destination.

**Acceptance Scenarios**:

1. **Given** items are selected, **When** the administrator opens bulk edit, **Then** a panel shows the editable shared properties with all fields empty/unchanged by default.
2. **Given** the administrator sets one field and leaves others untouched, **When** they apply, **Then** only the set field is changed on all selected items.
3. **Given** the administrator applies no changes, **When** they attempt to submit, **Then** submission is blocked with a message that at least one field must be changed.
4. **Given** the bulk edit succeeds, **When** it completes, **Then** the grid reflects the new values, the selection is cleared, and a success message is shown.
5. **Given** the bulk edit fails, **When** the error is returned, **Then** the previous values are restored in the grid and an error message is shown.
6. **Given** some selected items could not be updated, **When** the operation completes, **Then** the administrator sees how many succeeded and how many failed, with a reason per failed item.
7. **Given** a batch of items is moved to a destination that already holds an equivalent of one of them, **When** the move completes, **Then** every other item is moved, the colliding item is left in place in both locations, and it is reported as "already in destination".

---

### User Story 5 - Drill into sub-categories without leaving the modal (Priority: P2)

When the clicked category groups its media into sub-categories rather than holding images directly, the same modal shows those sub-categories as cards (cover thumbnail, name, item count). Clicking one replaces the modal body with that sub-category's media grid — same behaviour as any other grid. A breadcrumb across the top shows the full path and every part of it is clickable; a back control moves up one level.

**Why this priority**: Needed for the classification-style categories, but categories holding images directly are the common case and ship first.

**Independent Test**: Open a classification-style category, confirm sub-category cards render with counts, click one, confirm the grid appears with full selection/bulk behaviour, then navigate back via both the back control and the breadcrumb.

**Acceptance Scenarios**:

1. **Given** a category that groups media into sub-categories, **When** the administrator opens it, **Then** the modal shows the sub-categories as cards with cover thumbnail, name, and the number of items inside each.
2. **Given** the sub-category cards are shown, **When** the administrator clicks one, **Then** the same modal (no second modal stacked on top) shows that sub-category's media grid with identical selection and bulk-action behaviour.
3. **Given** the administrator has drilled into a sub-category, **When** they view the header, **Then** a breadcrumb shows app → category → sub-category, and each earlier part is clickable to return to that level.
4. **Given** the administrator has drilled in, **When** they use the back control, **Then** they return exactly one level up.
5. **Given** items are selected at one level, **When** the administrator navigates to a different level, **Then** the selection is cleared before the new level is shown.
6. **Given** a sub-category with no media, **When** it is opened, **Then** the same empty state as a top-level category is shown.
7. **Given** a category that groups media into sub-categories and also holds images assigned to none of them, **When** the administrator opens it, **Then** an "Unassigned" entry appears beside the sub-category cards showing how many such images exist.
8. **Given** the administrator opens the "Unassigned" entry, **When** its grid is shown, **Then** selection and bulk actions work exactly as in any other grid, including moving the selected images into a real sub-category.
9. **Given** a category whose images are all assigned to sub-categories, **When** the administrator opens it, **Then** no "Unassigned" entry is shown.

---

### User Story 6 - Use the manager in Arabic and English (Priority: P2)

The administrator switches the dashboard language between English and Arabic. Every label, button, confirmation, counter, empty state and error message in the media manager appears in the chosen language, with the layout mirrored correctly for Arabic.

**Why this priority**: Mandated by the project's localization-first rule; verifiable independently of any data operation.

**Independent Test**: Open the modal in English, switch to Arabic, and confirm no untranslated text remains, the layout mirrors (breadcrumb order, grid flow, footer actions), and the "N of M selected" counter uses correct Arabic plural forms.

**Acceptance Scenarios**:

1. **Given** the dashboard language is Arabic, **When** the modal is opened, **Then** all visible text is in Arabic and no source-language strings appear.
2. **Given** the dashboard language is Arabic, **When** the modal is displayed, **Then** the layout reads right-to-left with breadcrumb, header controls and footer actions mirrored, and no element is clipped or overlapping.
3. **Given** any selection count from zero to many, **When** the counter is displayed in Arabic, **Then** the correct plural form for that number is used.
4. **Given** the language is switched while the modal is open, **When** the switch completes, **Then** the modal's text and direction update without losing the current level or requiring a reload.

---

### Edge Cases

- A category contains a very large number of items (10,000+): the modal must not attempt to load them all at once; navigation and selection must remain responsive.
- The administrator selects items, scrolls to load more, then uses select-all: the master control acts on loaded items, and the counter clearly distinguishes selected-vs-total so the administrator is not misled.
- The administrator uses "select all N at this level" on a category of 10,000 items and then deselects three: the operation is still a single request covering the level minus those three, and the confirmation states the reduced count.
- Items are added to the level between the administrator selecting the whole level and confirming the operation: the operation acts on the level's contents at execution time and reports the number actually affected, which may differ from the number shown at selection time.
- The administrator selects items, then another administrator deletes some of them: the bulk operation reports the missing items as failed rather than aborting the whole operation.
- The selection exceeds the per-operation limit: the operation is split transparently and reported as one combined result to the administrator.
- The administrator closes the modal mid-operation: the operation still completes and the underlying category list reflects the result when reopened.
- The administrator closes and reopens the modal: no selection is carried over from the previous session.
- A sub-category is deleted or emptied while its grid is open: the grid shows the empty state rather than stale items on next load.
- The administrator moves the last item out of "Unassigned": the entry disappears from the level above, and returning to it shows the sub-category cards alone.
- A whole-level selection is used on a level that holds sub-categories rather than media: the level offers no media selection at all, so the control is absent — bulk operations apply only to levels holding media.
- A media item's stored file is missing while its record exists: the tile shows a fallback and the item can still be deleted.
- Network is lost mid-scroll: the grid shows a retryable error for the failed page without discarding already-loaded items.
- Shift-click is used after the previous anchor item has been removed by a delete: the range starts from the nearest valid anchor rather than failing.
- A move targets the category the items already sit in: the operation is a no-op per item and is reported as such rather than as an error.
- Every item in a move collides with the destination: nothing changes, and the administrator is told the whole selection was already there — this is reported as a completed operation with zero moved, not as a failure.

## Requirements *(mandatory)*

### Functional Requirements

**Viewing**

- **FR-001**: Clicking a category in the Apps & Categories section MUST open a media manager modal for that category.
- **FR-002**: The modal MUST occupy most of the viewport, keep its header and action area fixed while the content area scrolls, and be dismissible without side effects.
- **FR-003**: The modal MUST display the current level's name and the total number of items it contains.
- **FR-004**: For a category holding media directly, the modal MUST display its media as a responsive grid of wallpaper-proportioned tiles that adapts its column count from small to large screens.
- **FR-005**: The system MUST load media in pages and fetch further pages as the administrator scrolls, never loading an entire large category in one request.
- **FR-006**: Each tile MUST show a placeholder while its image loads and a visible fallback if the image cannot be displayed.
- **FR-007**: Clicking a tile while nothing is selected MUST open a large preview of that item.
- **FR-008**: The modal MUST show a skeleton/loading state while the first page loads, an empty state with an action to add media when the level has no items, and an error state with a retry action when loading fails.

**Selection**

- **FR-009**: Each tile MUST expose a selection control that is always visible on touch-sized screens, revealed on hover on pointer devices, and always visible when the item is selected.
- **FR-010**: Clicking a tile while at least one item is selected MUST toggle that tile's selection instead of opening a preview.
- **FR-011**: The system MUST provide a master selection control with three states — none, partial, all — that selects or clears all currently loaded items.
- **FR-011a**: Once a selection exists, the system MUST offer a distinct "select all N items at this level" control that extends the selection to every item at the current level, including items not yet loaded, and MUST make clear which of the two modes is active.
- **FR-011b**: While the whole level is selected, deselecting an individual item MUST keep the whole-level selection minus that item, and the counter MUST reflect the reduced total.
- **FR-012**: Shift-clicking an item MUST select every item between the previous clicked item and the shift-clicked item, inclusive.
- **FR-013**: The system MUST display a live count of selected items relative to the total number of items at the current level.
- **FR-014**: Toggling a single item's selection MUST NOT visibly degrade responsiveness in a grid of at least 1,000 loaded items.
- **FR-015**: The selection MUST be cleared when the administrator changes level, when a bulk operation succeeds, and when the modal is closed.

**Bulk actions**

- **FR-016**: An actions bar MUST appear when at least one item is selected, offering delete, edit, and clear-selection, and MUST disappear when nothing is selected.
- **FR-017**: Bulk delete MUST require an explicit confirmation that states the exact number of items to be deleted.
- **FR-018**: Bulk delete MUST remove the entire selection through a single operation rather than one operation per item.
- **FR-018a**: Every media item referenced by a bulk operation — whether in an inclusion list or an exclusion list — MUST be identified by an explicit pair of source and identifier, never by a bare identifier alone.
- **FR-018b**: The system MUST reject a bulk request containing an unrecognised source before any item is processed, and MUST NOT attempt to resolve an identifier against a store other than the one its source names.
- **FR-018c**: Every media item the system returns for display MUST carry the same source-and-identifier pair the bulk operations expect, so no client-side derivation or guessing is required.
- **FR-019**: Bulk edit MUST apply the administrator's changes to the entire selection through a single operation, changing only the fields the administrator explicitly set.
- **FR-019a**: Bulk edit MUST expose exactly three editable properties: move the items to another category, move them to another sub-category (or clear the sub-category), and set or clear the featured flag. No other property is bulk-editable in this feature.
- **FR-019b**: When bulk edit moves items to another category, the destination MUST belong to the same app, and a destination sub-category MUST belong to the destination category; violations MUST be rejected before any item is changed.
- **FR-019c**: When a bulk move would place an item into a destination that already holds an equivalent item, the system MUST leave both records untouched, MUST report that item with an "already in destination" outcome, and MUST continue moving the rest of the batch.
- **FR-019d**: A collision MUST never cause a record to be deleted, merged, or overwritten, and MUST never abort an otherwise valid bulk move.
- **FR-020**: Bulk edit MUST reject a submission in which no field was changed, with an explanatory message.
- **FR-021**: A bulk operation MUST accept at most 500 items per request when the selection is expressed as a list of items; a larger listed selection MUST be split automatically and reported to the administrator as one combined outcome.
- **FR-021a**: A bulk operation MUST alternatively accept a whole-level selection expressed as the level plus any individually excluded items, processed as a single operation regardless of how many items the level holds, so that selecting an entire level never requires sending every item's identity.
- **FR-021b**: A whole-level bulk operation MUST act on the level's contents as they are at the moment the operation runs, and MUST report the number of items actually affected.
- **FR-022**: When a bulk operation partially succeeds, the system MUST report which items succeeded and, for each failure, the reason — without failing the whole operation. Every entry in that report MUST identify the item by the same source-and-identifier pair the request used.
- **FR-023**: The grid MUST reflect a bulk operation immediately on submission and MUST restore the previous state if the operation fails.
- **FR-024**: Successful and failed bulk operations MUST each produce a user-visible message, and successful operations MUST refresh the affected item counts wherever they are shown.
- **FR-025**: A bulk operation MUST only affect items belonging to the app whose category is open; items outside that app MUST be reported as failures and left unchanged.
- **FR-026**: Deleting media MUST remove the records atomically — either the whole batch's records are removed or none are — and the removal of the associated stored files MUST NOT block the administrator's request.
- **FR-026a**: Once records are removed, the system MUST hand the corresponding stored files to a background worker for deletion, and that handover MUST be durable — a restart or crash MUST NOT lose pending file deletions.
- **FR-026b**: A file deletion that fails MUST be retried automatically a bounded number of times and, if still failing, MUST be recorded so the orphaned file is discoverable; a failed file deletion MUST NOT re-create or resurrect the deleted record.
- **FR-026c**: Deleting media that originated as assigned stock images MUST remove the record only, with no attempt to delete a stored file the system does not own.

**Navigation**

- **FR-027**: For a category that groups media into sub-categories, the modal MUST display those sub-categories as cards showing cover thumbnail, name, and contained item count.
- **FR-027a**: When such a category also holds media that belongs to no sub-category, the modal MUST display an additional "Unassigned" entry alongside the sub-category cards, showing the count of those items and behaving as a drillable level like any other.
- **FR-027b**: The "Unassigned" entry MUST NOT be shown when it holds no items, MUST NOT be renamable or deletable, and MUST be visually distinguishable from a real sub-category.
- **FR-027c**: Media inside the "Unassigned" level MUST support the full grid behaviour — selection, bulk delete, and bulk edit — so that administrators can move those items into a real sub-category.
- **FR-028**: Selecting a sub-category MUST replace the current modal content with that sub-category's contents, without opening an additional modal.
- **FR-029**: The modal MUST show a breadcrumb of the full path from app to current level, with every ancestor clickable to navigate back to it.
- **FR-030**: The modal MUST provide a back control that moves exactly one level up, and MUST hide or disable it at the top level.
- **FR-031**: Navigation MUST be driven by a path of arbitrary depth rather than a fixed number of levels, so additional nesting levels require no rework of the navigation. Content today nests exactly one level below a category; the navigation MUST NOT assume that limit anywhere.
- **FR-031a**: A level MUST declare whether it contains media or sub-groupings, and the modal MUST choose what to render from that declaration rather than from the level's position in the path.
- **FR-032**: Media grid behaviour (selection, bulk actions, paging, states) MUST be identical at every level.

**Observability**

- **FR-036**: Every bulk operation MUST emit a structured log entry recording who performed it, the level it targeted, whether the selection was a list or a whole level, the counts attempted and affected, and the outcome.
- **FR-037**: Every bulk operation MUST produce a durable audit record — outliving log rotation — capturing the acting administrator, the timestamp, the targeted level, the counts, and the references of the items affected, so an irreversible mass deletion remains traceable after the fact.
- **FR-038**: Each file-deletion failure and each file recorded as orphaned MUST be individually logged and MUST increment a countable signal, so a silently growing backlog of unreclaimed files is detectable without reading logs.
- **FR-039**: Observability records MUST NOT contain administrator credentials or full request payloads; item references and counts are sufficient.

**Access, safety and localization**

- **FR-033**: All media browsing and bulk operations MUST be restricted to administrators, MUST validate their inputs, and MUST be rate-limited.
- **FR-034**: All administrator-visible text MUST come from translation resources in both English and Arabic, with correct Arabic plural forms for counts.
- **FR-035**: The modal MUST render correctly in both left-to-right and right-to-left layouts with no clipped, overlapping, or mis-ordered elements.

### Key Entities

- **App**: The product whose content is being managed; owns categories and defines the ownership boundary for every bulk operation.
- **Category**: A named grouping under an app. Either holds media items directly or groups them into sub-categories; carries a display order and an item count.
- **Sub-category (classification)**: A named grouping inside a category, with a cover thumbnail and a count of the media it contains. A category that groups media may additionally present an **Unassigned** pseudo-grouping — not a stored record — covering its media that belongs to no sub-category.
- **Media item**: A single wallpaper entry belonging to a category (and optionally a sub-category), with a full-size image, a thumbnail, and editable properties such as its owning category and its featured flag. Media items originate from more than one source (administrator uploads and assigned stock images) and appear together in one grid. Identity is the pair *(source, identifier)* — the identifier alone is not unique across sources and is never used on its own.
- **Selection**: What the administrator has currently marked at the current level. Expressed either as an explicit list of items, or as "the whole level minus a set of exclusions". Transient in both forms — cleared on level change, successful bulk action, and modal close.
- **Navigation path**: The ordered list of levels from the app down to the level currently shown, used for the breadcrumb and back navigation.
- **Bulk operation record**: A durable trace of one bulk operation — acting administrator, timestamp, targeted level, selection mode, counts attempted and affected, and the references of affected items. Outlives log rotation and is the record of authority for an irreversible deletion.
- **Pending file deletion**: A stored file awaiting removal after its record was deleted, with its retry state; survives restarts and, once retries are exhausted, becomes a recorded orphan.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An administrator can go from the category list to seeing a category's media in a grid in a single click, with the first page of images visible in under 2 seconds on a typical connection.
- **SC-002**: An administrator can delete 200 media items in under 30 seconds end-to-end, versus deleting them one at a time today.
- **SC-003**: Selecting or deselecting an item in a grid of 1,000 loaded items registers visually in under 100 ms, with no perceptible stutter while scrolling.
- **SC-004**: Opening a category with 10,000 items transfers only the first page of items, and memory/scroll performance remains stable after loading 20 pages.
- **SC-005**: 100% of administrator-visible strings in the media manager render translated in both English and Arabic, with zero untranslated keys.
- **SC-006**: The complete flow — open category, drill into a sub-category, select all, bulk edit, return via breadcrumb — is completable in Arabic right-to-left layout with no layout defects.
- **SC-007**: When a bulk operation includes items that no longer exist, the administrator receives an accurate per-item outcome in 100% of cases, and no valid item is left unprocessed.
- **SC-008**: Every bulk operation covers the entire selection in one round trip per 500-item batch — never one round trip per item — and a whole-level selection is covered by exactly one round trip no matter how many items the level holds.
- **SC-009**: 95% of first-time administrators can locate and complete a bulk delete without external instruction.
- **SC-010**: Deleting 500 items returns a result to the administrator in under 5 seconds regardless of how long the stored files take to be reclaimed.
- **SC-011**: 100% of stored files belonging to deleted media are either removed or recorded as failed-after-retry; none are silently dropped, and no pending deletion is lost across a restart.
- **SC-012**: For any completed bulk operation, an operator can determine from the audit trail alone who ran it, when, against which level, and how many items it affected — in 100% of cases, and after logs have rotated.
- **SC-013**: A growing backlog of unreclaimed files is detectable from a single counted signal without reading logs.

## Assumptions

- **A-001**: The media manager is an administrator-only tool inside the existing dashboard; no end-user (mobile app user) surface is affected.
- **A-002**: "Media items" in a category means the union of administrator-uploaded images and assigned stock images, presented in one grid with no visual distinction required beyond what already exists.
- **A-003**: The two existing category shapes map to this feature as: image-holding categories show a media grid, classification categories show sub-category cards plus, when non-empty, an "Unassigned" entry (FR-027a).
- **A-003a**: The "Unassigned" entry is a view over existing data, not a stored grouping; moving every item out of it makes it disappear, and nothing is created or migrated to support it.
- **A-004**: Default page size for the grid is 60 items; the administrator cannot configure it.
- **A-005**: Sort order within a grid is newest-first, matching the existing category image list.
- **A-006**: The master selection control operates on loaded items only and never silently extends to unloaded pages; extending to the whole level is always a separate, explicit administrator action (FR-011a), and the counter makes the active mode and the selected-vs-total figures explicit.
- **A-007**: Bulk delete is permanent; there is no undo or trash/restore stage.
- **A-008**: Sub-category cards use the sub-category's existing thumbnail as the cover; no cover-selection UI is added.
- **A-009**: The per-request cap of 500 items is a system limit, not an administrator-visible restriction — larger selections are split transparently.
- **A-010**: Bulk edit fields are only those shared by all media items and already present in the data (see R-001); source-specific attributes (e.g. stock photographer credit) are not bulk-editable.
- **A-011**: Existing single-item actions (preview, edit one, delete one) remain available and unchanged.
- **A-012**: A new translation namespace is added for this feature in both languages; existing namespaces are unchanged.
- **A-013**: The background worker introduced by R-003 runs as part of the existing deployment rather than as a separately provisioned service, and its failure does not prevent administrators from deleting media.
- **A-015**: Worker failures and orphaned files are observable to operators (FR-038) but are not surfaced in the administrator's dashboard; no in-dashboard retry UI is part of this feature.
- **A-014**: Sub-category cards show the count of media directly inside them; because content is one level deep (R-002), no roll-up across deeper levels is required.

## Dependencies

- **D-001**: Existing app, category, sub-category and media data, and the existing administrator authentication and role model.
- **D-002**: The existing image storage service that serves image and thumbnail URLs, and supports deleting stored files.
- **D-003**: A durable background job runner for removing stored files after records are deleted. No such mechanism exists in the system today — it is introduced by this feature (decision R-003) and must be deployable alongside the existing containerized stack.
- **D-004**: The queue backing that job runner needs the same shared datastore the system already uses for caching and sessions; capacity and persistence settings must accommodate deletion backlogs.
- **D-005**: The existing audit trail and structured logging facilities, extended to cover bulk operations and worker outcomes (FR-036–FR-039).

## Resolved Decisions

Three scope-changing questions were raised during specification and answered by the product owner on 2026-07-27.

- **R-001 — Bulk edit field set**: Bulk edit exposes only properties that already exist on media items — move to another category, move to another sub-category, and set/clear the featured flag. Tags, a premium/free flag, and a publish/unpublish state are **not** part of this feature and require a separate data-model feature before they can be offered. Reflected in FR-019a and Out of Scope.
- **R-002 — Sub-category nesting depth**: Navigation is built depth-agnostic (a path of arbitrary length), while the underlying content continues to nest exactly one level below a category. No data-model change for nesting. Adding deeper nesting later becomes a data-and-API change with no rework of the modal's navigation. Reflected in FR-031 and FR-031a.
- **R-003 — Stored file cleanup after bulk delete**: A durable background job runner is introduced. Record deletion completes atomically in the request; stored-file deletion is handed to a worker that retries on failure and survives restarts. Reflected in FR-026a–FR-026c and D-003/D-004.

## Out of Scope

- Tagging media items, a premium/free flag on media items, and a published/unpublished state for media items (see R-001).
- Sub-categories that contain further sub-categories, and any parent-picker UI for creating them (see R-002).
- Undo, trash, or restore for deleted media — deletion is permanent (A-007).
- Reclaiming files orphaned before this feature existed; the worker only handles deletions it is given.
- Any change to the end-user mobile surface or to how media is served to app users.
- Bulk operations that span more than one category at a time; every operation is scoped to the level currently open.
