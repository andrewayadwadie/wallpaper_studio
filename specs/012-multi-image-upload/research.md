# Research: Multi-Image Upload

**Feature**: 012-multi-image-upload | **Date**: 2026-03-13

---

## 1. Bounded Concurrency Pool in the Browser

**Decision**: Implement a custom async concurrency limiter in `useBatchUpload` — a simple slot counter (max 5) with a queue. When a slot frees (upload resolves/rejects), the next queued file starts.

**Rationale**: No external library needed. A `useRef`-held counter + `Promise` queue is ~20 lines and has zero dependencies. Libraries like `p-limit` work but add a dependency for trivial logic.

**Alternatives considered**:
- `p-limit` npm package — clean API but unnecessary dependency for this scope.
- `Promise.allSettled` with chunked batches of 5 — simpler but causes "wave" behaviour (next 5 only start after the slowest of the current 5 finishes). The slot-based approach is strictly faster and gives smoother progress.
- Sequential upload — too slow for large batches; rejected by spec.

---

## 2. Per-File State Shape

**Decision**: Model each queued file as a `FileEntry` discriminated union type:

```ts
type FileEntryStatus = 'pending' | 'invalid' | 'uploading' | 'success' | 'error'

interface FileEntry {
  id: string            // crypto.randomUUID() at enqueue time
  file: File
  status: FileEntryStatus
  validationError?: string   // set when status === 'invalid'
  progress: number           // 0–100, meaningful only when uploading
  uploadError?: string       // set when status === 'error'
  result?: UploadResult      // set when status === 'success'
}
```

**Rationale**: Discriminated union with `status` field makes exhaustive switch rendering straightforward in `FileCard`. The `id` key is stable across re-renders regardless of File object identity.

**Alternatives considered**:
- Using the file's `name` as the key — unstable when duplicates are added or renamed.
- Separate arrays per status — causes complex sync logic; rejected.

---

## 3. Deduplication Strategy

**Decision**: Client-side fingerprint using `file.name + file.size`. If a file with the same fingerprint already exists in the queue, it is silently skipped and a toast shown.

**Rationale**: `file.name + file.size` is sufficient for preventing accidental double-drops without needing to hash file contents (expensive for large files). Full content hash (SHA-256 via SubtleCrypto) would be accurate but adds 100–500ms per file and is overkill for this use case.

**Alternatives considered**:
- No deduplication — risk of duplicate records in DB; rejected by spec.
- Content hash — accurate but expensive; deferred to future enhancement.

---

## 4. Navigation Guard

**Decision**: Use the browser `beforeunload` event (`window.addEventListener('beforeunload', handler)`) registered via `useEffect` when any file is in `uploading` status. React Router's `useBlocker` hook (TanStack Router equivalent: `useNavigationBlocker`) should be used for in-app navigation.

**Rationale**: Two separate mechanisms are needed — `beforeunload` for tab close/refresh, and the router blocker for SPA navigation. TanStack Router v1 provides `useBlocker` for this exact purpose.

**Alternatives considered**:
- `beforeunload` only — catches browser navigation but misses in-app route changes; insufficient.
- Router blocker only — misses tab close; insufficient.

---

## 5. React State Architecture for the Batch

**Decision**: `useBatchUpload` hook holds all batch state in a single `useReducer` (actions: `ADD_FILES`, `REMOVE_FILE`, `CLEAR_ALL`, `SET_STATUS`, `SET_PROGRESS`, `SET_RESULT`, `SET_ERROR`, `RESET`). The hook exposes derived values: `validCount`, `completedCount`, `hasUploadsInProgress`.

**Rationale**: `useReducer` keeps all state transitions explicit and testable. With 50 files × multiple status fields, `useState` calls would become unwieldy. The reducer is also easy to unit-test in isolation.

**Alternatives considered**:
- Zustand store — overkill for page-scoped state; constitution reserves Zustand for global UI state.
- Multiple `useState` calls — leads to sync bugs when multiple fields update together (e.g., `status` + `progress`).

---

## 6. i18n Key Strategy

**Decision**: All new strings are namespaced under `upload.batch.*` in `common.json` to avoid collision with existing `upload.*` keys from SPEC 008.

New keys needed:
```json
"upload": {
  "batch": {
    "counter": "{{completed}} of {{total}} complete",
    "uploading": "Uploading {{active}} file(s)…",
    "noValidFiles": "No valid files to upload",
    "clearAll": "Clear All",
    "addMore": "Add More",
    "uploadBatch": "Upload {{count}} File(s)",
    "uploadAnother": "Upload Another Batch",
    "goToManage": "Go to Manage Apps",
    "summary": "{{success}} of {{total}} files uploaded successfully",
    "navGuard": "Uploads in progress — leaving will cancel them. Continue?",
    "duplicate": "Duplicate file skipped",
    "maxFiles": "Maximum 50 files per batch",
    "remove": "Remove file"
  }
}
```

**Rationale**: Namespace isolation means SPEC 008's existing keys are untouched and the single-file DropZone hint (`upload.dropZone.multipleFiles`) remains valid until it is replaced by the new multi-file DropZone behaviour.
