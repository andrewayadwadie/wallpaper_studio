import type { UploadResult } from '../api/uploadApi'

export type { UploadResult }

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

  /** Set when status === 'error'; user-facing error message (i18n key) */
  uploadError?: string

  /** Set when status === 'success'; the server response payload */
  result?: UploadResult
}

export interface BatchState {
  /** Ordered list of all file entries (valid + invalid) */
  entries: FileEntry[]

  /** Whether a batch upload is in progress (any entry is 'uploading') */
  isUploading: boolean
}

export type BatchAction =
  | { type: 'ADD_FILES'; files: File[] }
  | { type: 'REMOVE_FILE'; id: string }
  | { type: 'CLEAR_ALL' }
  | { type: 'SET_STATUS'; id: string; status: FileEntryStatus }
  | { type: 'SET_PROGRESS'; id: string; progress: number }
  | { type: 'SET_RESULT'; id: string; result: UploadResult }
  | { type: 'SET_ERROR'; id: string; error: string }
  | { type: 'RETRY_FILE'; id: string }
  | { type: 'RESET' }
