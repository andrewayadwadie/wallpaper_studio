# Data Model: Multi-Image Upload

**Feature**: 012-multi-image-upload | **Date**: 2026-03-13

> No database schema changes. This document covers the **client-side data model** only.

---

## FileEntry (client-side only)

Represents one file in the batch queue. Lives in `useBatchUpload` reducer state. Never persisted.

```ts
// frontend/src/features/device-upload/types/batch.ts

export type FileEntryStatus = 'pending' | 'invalid' | 'uploading' | 'success' | 'error'

export interface FileEntry {
  /** Stable UUID assigned at enqueue time (crypto.randomUUID()) */
  id: string

  /** The raw File object from the browser */
  file: File

  /** Current lifecycle status */
  status: FileEntryStatus

  /** Set when status === 'invalid'; describes which validation rule failed */
  validationError?: string

  /** Upload progress 0–100; meaningful only when status === 'uploading' */
  progress: number

  /** Set when status === 'error'; user-facing error message */
  uploadError?: string

  /** Set when status === 'success'; the server response payload */
  result?: UploadResult
}
```

**Status transitions**:

```
[add file] → pending ──(valid)──────────────────→ queued* → uploading → success
                     └─(invalid)──→ invalid                           ↘ error → [retry] → uploading
```
> *`queued` is implicit — it is modelled as `pending` after validation passes and before a pool slot is available. No separate state needed in the reducer.

---

## BatchState (reducer state)

```ts
export interface BatchState {
  /** Ordered list of all file entries (valid + invalid) */
  entries: FileEntry[]

  /** Whether a batch upload is in progress (any entry is 'uploading') */
  isUploading: boolean
}
```

---

## Reducer Actions

```ts
export type BatchAction =
  | { type: 'ADD_FILES'; files: File[] }        // validates + deduplicates; appends to entries
  | { type: 'REMOVE_FILE'; id: string }         // removes one card
  | { type: 'CLEAR_ALL' }                       // empties queue
  | { type: 'SET_STATUS'; id: string; status: FileEntryStatus }
  | { type: 'SET_PROGRESS'; id: string; progress: number }
  | { type: 'SET_RESULT'; id: string; result: UploadResult }
  | { type: 'SET_ERROR'; id: string; error: string }
  | { type: 'RESET' }                           // full reset to empty state
```

---

## Derived Values (from useBatchUpload)

Computed from `BatchState` on each render — no extra state:

| Derived Value | Type | Computation |
|---|---|---|
| `validEntries` | `FileEntry[]` | entries where status !== 'invalid' |
| `validCount` | `number` | validEntries.length |
| `completedCount` | `number` | entries where status === 'success' |
| `errorCount` | `number` | entries where status === 'error' |
| `uploadingCount` | `number` | entries where status === 'uploading' |
| `hasUploadsInProgress` | `boolean` | uploadingCount > 0 |
| `allResolved` | `boolean` | validCount > 0 && (completedCount + errorCount) === validCount |
| `canUpload` | `boolean` | validCount > 0 && !isUploading |

---

## Deduplication Fingerprint

```ts
function fingerprint(file: File): string {
  return `${file.name}::${file.size}`
}
```

Before enqueuing, check if any existing entry has the same fingerprint. If so, skip and show toast.

---

## Backend Entity: UploadedImage (unchanged from SPEC 008)

One record created per successfully uploaded file. No schema changes.

| Field | Type | Notes |
|---|---|---|
| id | UUID | PK |
| userId | UUID | FK → User (uploader) |
| categoryId | UUID | FK → Category |
| storageUrl | string | Public URL from Cloudinary |
| thumbUrl | string | Same as storageUrl (no separate thumb) |
| mimeType | string | e.g. "image/jpeg" |
| sizeBytes | int | File size in bytes |
| isTopRated | boolean | Shared flag for the whole batch |
| source | string | Fixed: "upload" |
| createdAt | DateTime | Server timestamp |
