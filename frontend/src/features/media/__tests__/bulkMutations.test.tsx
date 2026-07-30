import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useBulkDeleteMedia } from '../hooks/useBulkDeleteMedia'
import { useBulkUpdateMedia } from '../hooks/useBulkUpdateMedia'
import { childrenQueryKey } from '../hooks/useCategoryChildren'
import { batchRefs, mergeResults, type ChildrenPages } from '../hooks/useBulkMutationBase'
import { BULK_BATCH_LIMIT, type BulkResult, type LevelScope, type MediaItem } from '../api/media.schemas'
import * as mediaApi from '../api/media.api'
import { useToastStore } from '@/shared/store/useToastStore'

vi.mock('../api/media.api', async () => {
  const actual = await vi.importActual<typeof mediaApi>('../api/media.api')
  return { ...actual, bulkDeleteMedia: vi.fn(), bulkUpdateMedia: vi.fn() }
})

const scope: LevelScope = { appId: 'app-1', categoryId: 'cat-1', classificationId: null }

const item = (id: string): MediaItem => ({
  source: 'upload',
  id,
  imageUrl: `https://cdn.test/${id}.jpg`,
  thumbUrl: `https://cdn.test/${id}-t.jpg`,
  title: null,
  isTopRated: false,
  classificationId: null,
  createdAt: '2026-07-01T00:00:00.000Z',
})

const okResult = (affected: number): BulkResult => ({
  attempted: affected,
  affected,
  succeeded: [],
  failed: [],
})

function seededClient(ids: string[]): QueryClient {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const pages: ChildrenPages = {
    pages: [
      {
        kind: 'MEDIA',
        level: { id: 'cat-1', name: 'Cat', type: 'IMAGES', classificationId: null },
        total: ids.length,
        items: ids.map(item),
        nextCursor: null,
      },
    ],
    pageParams: [null],
  }
  client.setQueryData(childrenQueryKey(scope), pages)
  return client
}

function wrapper(client: QueryClient) {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
}

function cachedIds(client: QueryClient): string[] {
  const data = client.getQueryData<ChildrenPages>(childrenQueryKey(scope))
  const page = data?.pages[0]
  return page && page.kind === 'MEDIA' ? page.items.map((i) => i.id) : []
}

describe('bulk mutation helpers', () => {
  it('splits a listed selection at the request cap', () => {
    const refs = Array.from({ length: BULK_BATCH_LIMIT + 3 }, (_, i) => ({
      source: 'upload' as const,
      id: String(i),
    }))
    const batches = batchRefs(refs)
    expect(batches).toHaveLength(2)
    expect(batches[0]).toHaveLength(BULK_BATCH_LIMIT)
    expect(batches[1]).toHaveLength(3)
  })

  it('folds batch responses into one combined outcome', () => {
    const merged = mergeResults([
      { attempted: 2, affected: 2, succeeded: [], failed: [] },
      {
        attempted: 1,
        affected: 0,
        succeeded: [],
        failed: [{ ref: { source: 'upload', id: 'x' }, reason: 'NOT_FOUND' }],
      },
    ])
    expect(merged.attempted).toBe(3)
    expect(merged.affected).toBe(2)
    expect(merged.failed).toHaveLength(1)
  })
})

describe('useBulkDeleteMedia', () => {
  beforeEach(() => {
    vi.mocked(mediaApi.bulkDeleteMedia).mockReset()
    useToastStore.setState({ toasts: [] })
  })

  it('removes the selected items from the cache immediately', async () => {
    vi.mocked(mediaApi.bulkDeleteMedia).mockResolvedValue(okResult(1))
    const client = seededClient(['a', 'b', 'c'])

    const { result } = renderHook(() => useBulkDeleteMedia(), { wrapper: wrapper(client) })

    act(() => {
      result.current.mutate({ scope, refs: [{ source: 'upload', id: 'b' }], exclude: [] })
    })

    await waitFor(() => expect(cachedIds(client)).toEqual(['a', 'c']))
  })

  it('restores the cache when the request fails', async () => {
    vi.mocked(mediaApi.bulkDeleteMedia).mockRejectedValue(new Error('boom'))
    const client = seededClient(['a', 'b'])

    const { result } = renderHook(() => useBulkDeleteMedia(), { wrapper: wrapper(client) })

    act(() => {
      result.current.mutate({ scope, refs: [{ source: 'upload', id: 'a' }], exclude: [] })
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(cachedIds(client)).toEqual(['a', 'b'])
  })

  it('sends one request per batch for a large listed selection', async () => {
    vi.mocked(mediaApi.bulkDeleteMedia).mockResolvedValue(okResult(500))
    const client = seededClient([])

    const refs = Array.from({ length: BULK_BATCH_LIMIT + 1 }, (_, i) => ({
      source: 'upload' as const,
      id: `id-${i}`,
    }))

    const { result } = renderHook(() => useBulkDeleteMedia(), { wrapper: wrapper(client) })

    act(() => {
      result.current.mutate({ scope, refs, exclude: [] })
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(vi.mocked(mediaApi.bulkDeleteMedia)).toHaveBeenCalledTimes(2)
  })

  it('sends exactly one request for a whole-level selection', async () => {
    vi.mocked(mediaApi.bulkDeleteMedia).mockResolvedValue(okResult(10_000))
    const client = seededClient([])

    const { result } = renderHook(() => useBulkDeleteMedia(), { wrapper: wrapper(client) })

    act(() => {
      result.current.mutate({ scope, refs: null, exclude: [{ source: 'upload', id: 'keep' }] })
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(vi.mocked(mediaApi.bulkDeleteMedia)).toHaveBeenCalledTimes(1)
    expect(vi.mocked(mediaApi.bulkDeleteMedia).mock.calls[0]?.[0].selection).toMatchObject({
      mode: 'level',
    })
  })

  it('raises a toast on success', async () => {
    vi.mocked(mediaApi.bulkDeleteMedia).mockResolvedValue(okResult(2))
    const client = seededClient(['a', 'b'])

    const { result } = renderHook(() => useBulkDeleteMedia(), { wrapper: wrapper(client) })

    act(() => {
      result.current.mutate({
        scope,
        refs: [
          { source: 'upload', id: 'a' },
          { source: 'upload', id: 'b' },
        ],
        exclude: [],
      })
    })

    await waitFor(() => expect(useToastStore.getState().toasts.length).toBeGreaterThan(0))
    expect(useToastStore.getState().toasts[0]?.variant).toBe('success')
  })
})

describe('useBulkUpdateMedia', () => {
  beforeEach(() => {
    vi.mocked(mediaApi.bulkUpdateMedia).mockReset()
    useToastStore.setState({ toasts: [] })
  })

  it('sends only the fields that were set', async () => {
    vi.mocked(mediaApi.bulkUpdateMedia).mockResolvedValue(okResult(1))
    const client = seededClient(['a'])

    const { result } = renderHook(() => useBulkUpdateMedia(), { wrapper: wrapper(client) })

    act(() => {
      result.current.mutate({
        scope,
        refs: [{ source: 'upload', id: 'a' }],
        exclude: [],
        changes: { isTopRated: true },
      })
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(vi.mocked(mediaApi.bulkUpdateMedia).mock.calls[0]?.[0].changes).toEqual({
      isTopRated: true,
    })
  })

  it('applies the change optimistically and rolls back on failure', async () => {
    vi.mocked(mediaApi.bulkUpdateMedia).mockRejectedValue(new Error('nope'))
    const client = seededClient(['a'])

    const { result } = renderHook(() => useBulkUpdateMedia(), { wrapper: wrapper(client) })

    act(() => {
      result.current.mutate({
        scope,
        refs: [{ source: 'upload', id: 'a' }],
        exclude: [],
        changes: { isTopRated: true },
      })
    })

    await waitFor(() => expect(result.current.isError).toBe(true))

    const page = client.getQueryData<ChildrenPages>(childrenQueryKey(scope))?.pages[0]
    const restored = page && page.kind === 'MEDIA' ? page.items[0] : undefined
    expect(restored?.isTopRated).toBe(false)
  })

  it('removes items from the level when they are moved to another category', async () => {
    vi.mocked(mediaApi.bulkUpdateMedia).mockResolvedValue(okResult(1))
    const client = seededClient(['a', 'b'])

    const { result } = renderHook(() => useBulkUpdateMedia(), { wrapper: wrapper(client) })

    act(() => {
      result.current.mutate({
        scope,
        refs: [{ source: 'upload', id: 'a' }],
        exclude: [],
        changes: { categoryId: 'other-category' },
      })
    })

    await waitFor(() => expect(cachedIds(client)).toEqual(['b']))
  })
})
