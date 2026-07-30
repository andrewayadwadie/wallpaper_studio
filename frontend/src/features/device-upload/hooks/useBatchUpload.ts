import { useReducer, useRef, useCallback } from 'react'
import axios from 'axios'
import { uploadImage } from '../api/uploadApi'
import type { FileEntry, FileEntryStatus, BatchState, BatchAction, UploadResult } from '../types/batch'

const IMAGE_ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/bmp',
  'image/tiff',
  'image/webp',
  'image/avif',
  'image/heic',
  'image/svg+xml',
  'image/x-icon',
]

const VIDEO_ALLOWED_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-msvideo',
  'video/x-matroska',
]

const IMAGE_MAX_SIZE = 20 * 1024 * 1024 // 20 MB
const VIDEO_MAX_SIZE = 50 * 1024 * 1024 // 50 MB
const MAX_FILES = 50

type MediaType = 'image' | 'video'

function getAllowedTypes(mediaType: MediaType): string[] {
  return mediaType === 'video' ? VIDEO_ALLOWED_TYPES : IMAGE_ALLOWED_TYPES
}

function getMaxSize(mediaType: MediaType): number {
  return mediaType === 'video' ? VIDEO_MAX_SIZE : IMAGE_MAX_SIZE
}

function fingerprint(file: File): string {
  return `${file.name}::${file.size}`
}

function mapUploadError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const code = err.response?.data?.code as string | undefined
    if (code === 'CATEGORY_NOT_FOUND') return 'upload.error.categoryNotFound'
    if (code === 'STORAGE_UNAVAILABLE') return 'upload.error.storageUnavailable'
    if (code === 'DUPLICATE_IMAGE') return 'upload.error.duplicate'
  }
  return 'upload.error.uploadFailed'
}

function createBatchReducer(mediaType: MediaType) {
  const allowedTypes = getAllowedTypes(mediaType)
  const maxSize = getMaxSize(mediaType)

  return function batchReducer(state: BatchState, action: BatchAction): BatchState {
    switch (action.type) {
      case 'ADD_FILES': {
        const existingFingerprints = new Set(state.entries.map((e) => fingerprint(e.file)))
        const newEntries: FileEntry[] = []

        for (const file of action.files) {
          const fp = fingerprint(file)
          if (existingFingerprints.has(fp)) {
            continue
          }
          const currentTotal = state.entries.length + newEntries.length
          if (currentTotal >= MAX_FILES) {
            break
          }
          existingFingerprints.add(fp)

          let status: FileEntryStatus = 'pending'
          let validationError: string | undefined

          if (allowedTypes.indexOf(file.type) === -1) {
            status = 'invalid'
            validationError = 'upload.error.badType'
          } else if (file.size > maxSize) {
            status = 'invalid'
            validationError = 'upload.error.tooLarge'
          }

          newEntries.push({
            id: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            file,
            status,
            validationError,
            progress: 0,
          })
        }

        if (newEntries.length === 0) return state
        return { ...state, entries: [...state.entries, ...newEntries] }
      }

      case 'REMOVE_FILE':
        return { ...state, entries: state.entries.filter((e) => e.id !== action.id) }

      case 'CLEAR_ALL':
        return { ...state, entries: [] }

      case 'SET_STATUS':
        return {
          ...state,
          entries: state.entries.map((e) =>
            e.id === action.id ? { ...e, status: action.status } : e,
          ),
          isUploading: action.status === 'uploading'
            ? true
            : state.entries.some((e) => e.id !== action.id && e.status === 'uploading'),
        }

      case 'SET_PROGRESS':
        return {
          ...state,
          entries: state.entries.map((e) =>
            e.id === action.id ? { ...e, progress: action.progress } : e,
          ),
        }

      case 'SET_RESULT':
        return {
          ...state,
          entries: state.entries.map((e) =>
            e.id === action.id
              ? { ...e, status: 'success' as FileEntryStatus, result: action.result as UploadResult, progress: 100 }
              : e,
          ),
          isUploading: state.entries.some((e) => e.id !== action.id && e.status === 'uploading'),
        }

      case 'SET_ERROR':
        return {
          ...state,
          entries: state.entries.map((e) =>
            e.id === action.id
              ? { ...e, status: 'error' as FileEntryStatus, uploadError: action.error }
              : e,
          ),
          isUploading: state.entries.some((e) => e.id !== action.id && e.status === 'uploading'),
        }

      case 'RETRY_FILE':
        return {
          ...state,
          entries: state.entries.map((e) =>
            e.id === action.id
              ? { ...e, status: 'pending' as FileEntryStatus, progress: 0, uploadError: undefined }
              : e,
          ),
        }

      case 'RESET':
        return initialState

      default:
        return state
    }
  }
}

const initialState: BatchState = {
  entries: [],
  isUploading: false,
}

export interface UseBatchUploadOptions {
  onNotify?: (msg: string) => void
  mediaType?: MediaType
}

export function useBatchUpload(options?: UseBatchUploadOptions) {
  const mediaType = options?.mediaType ?? 'image'
  const reducer = createBatchReducer(mediaType)
  const [state, dispatch] = useReducer(reducer, initialState)

  // Concurrency pool refs
  const activeSlots = useRef(0)
  const pendingQueue = useRef<string[]>([])
  const stateRef = useRef(state)
  stateRef.current = state

  // Upload params stored at upload-start time
  const uploadParamsRef = useRef<{ categoryId: string; isTopRated: boolean; classificationId?: string }>({
    categoryId: '',
    isTopRated: false,
  })

  const tryStartNext = useCallback(() => {
    while (activeSlots.current < 5 && pendingQueue.current.length > 0) {
      const id = pendingQueue.current.shift()
      if (!id) break

      const entry = stateRef.current.entries.find((e) => e.id === id)
      if (!entry || entry.status !== 'pending') {
        continue
      }

      activeSlots.current += 1
      dispatch({ type: 'SET_STATUS', id, status: 'uploading' })

      const { categoryId, isTopRated, classificationId } = uploadParamsRef.current

      uploadImage(entry.file, categoryId, isTopRated, (percent) => {
        dispatch({ type: 'SET_PROGRESS', id, progress: percent })
      }, {
        mediaType,
        classificationId,
      })
        .then((result) => {
          dispatch({ type: 'SET_RESULT', id, result })
        })
        .catch((err: unknown) => {
          const errorKey = mapUploadError(err)
          dispatch({ type: 'SET_ERROR', id, error: errorKey })
        })
        .finally(() => {
          activeSlots.current -= 1
          tryStartNext()
        })
    }
  }, [mediaType])

  const startUpload = useCallback(
    (categoryId: string, isTopRated: boolean, classificationId?: string) => {
      uploadParamsRef.current = { categoryId, isTopRated, classificationId }

      const validIds = stateRef.current.entries
        .filter((e) => e.status === 'pending')
        .map((e) => e.id)

      pendingQueue.current.push(...validIds)
      tryStartNext()
    },
    [tryStartNext],
  )

  const retryEntry = useCallback(
    (id: string) => {
      dispatch({ type: 'RETRY_FILE', id })
      pendingQueue.current.push(id)
      setTimeout(() => {
        tryStartNext()
      }, 0)
    },
    [tryStartNext],
  )

  const wrappedDispatch = useCallback(
    (action: BatchAction) => {
      if (action.type === 'ADD_FILES') {
        const existingFingerprints = new Set(stateRef.current.entries.map((e) => fingerprint(e.file)))
        let duplicateCount = 0
        let overflowCount = 0
        let currentTotal = stateRef.current.entries.length

        for (const file of action.files) {
          const fp = fingerprint(file)
          if (existingFingerprints.has(fp)) {
            duplicateCount++
          } else if (currentTotal >= MAX_FILES) {
            overflowCount++
          } else {
            existingFingerprints.add(fp)
            currentTotal++
          }
        }

        if (duplicateCount > 0) {
          options?.onNotify?.('upload.batch.duplicate')
        }
        if (overflowCount > 0) {
          options?.onNotify?.('upload.batch.maxFiles')
        }
      }
      dispatch(action)
    },
    [options],
  )

  const entries = state.entries
  const validEntries = entries.filter((e) => e.status !== 'invalid')
  const validCount = validEntries.length
  const completedCount = entries.filter((e) => e.status === 'success').length
  const errorCount = entries.filter((e) => e.status === 'error').length
  const uploadingCount = entries.filter((e) => e.status === 'uploading').length
  const hasUploadsInProgress = uploadingCount > 0
  const allResolved = validCount > 0 && completedCount + errorCount === validCount
  const canUpload = validCount > 0 && !state.isUploading
  const totalCount = entries.length

  return {
    entries,
    dispatch: wrappedDispatch,
    startUpload,
    retryEntry,
    validCount,
    completedCount,
    errorCount,
    uploadingCount,
    hasUploadsInProgress,
    allResolved,
    canUpload,
    totalCount,
  }
}
