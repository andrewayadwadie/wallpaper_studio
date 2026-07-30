import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/shared/i18n/index'
import { CategoryMediaDialog } from '../components/CategoryMediaDialog'
import { useMediaSelectionStore } from '../store/useMediaSelectionStore'
import type { ChildrenResponse, LevelScope } from '../api/media.schemas'
import * as mediaApi from '../api/media.api'

vi.mock('../api/media.api', async () => {
  const actual = await vi.importActual<typeof mediaApi>('../api/media.api')
  return { ...actual, getCategoryChildren: vi.fn(), bulkDeleteMedia: vi.fn(), bulkUpdateMedia: vi.fn() }
})

vi.mock('@/features/apps-management/hooks/useCategories', () => ({
  useCategories: () => ({ data: [] }),
}))
vi.mock('@/features/apps-management/hooks/useClassifications', () => ({
  useClassifications: () => ({ data: [] }),
}))

const APP_ID = '11111111-1111-4111-8111-111111111111'
const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'
const SUB_ID = '33333333-3333-4333-8333-333333333333'

const groupsResponse: ChildrenResponse = {
  kind: 'GROUPS',
  level: { id: CATEGORY_ID, name: 'Anime', type: 'IMAGE_CLASSIFICATION', classificationId: null },
  total: 5,
  items: [
    { kind: 'classification', id: SUB_ID, name: 'Shonen', thumbnailUrl: null, itemCount: 3 },
    { kind: 'unassigned', id: null, name: null, thumbnailUrl: null, itemCount: 2 },
  ],
  nextCursor: null,
}

const mediaResponse: ChildrenResponse = {
  kind: 'MEDIA',
  level: { id: CATEGORY_ID, name: 'Shonen', type: 'IMAGE_CLASSIFICATION', classificationId: SUB_ID },
  total: 3,
  items: [1, 2, 3].map((n) => ({
    source: 'upload' as const,
    id: `4444444${n}-4444-4444-8444-444444444444`,
    imageUrl: `https://cdn.test/${n}.jpg`,
    thumbUrl: `https://cdn.test/${n}-t.jpg`,
    title: null,
    isTopRated: false,
    classificationId: SUB_ID,
    createdAt: '2026-07-01T00:00:00.000Z',
  })),
  nextCursor: null,
}

function renderDialog() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <CategoryMediaDialog
        open
        appId={APP_ID}
        appName="My App"
        categoryId={CATEGORY_ID}
        categoryName="Anime"
        onOpenChange={vi.fn()}
      />
    </QueryClientProvider>,
  )
}

describe('CategoryMediaDialog', () => {
  beforeEach(() => {
    cleanup()
    useMediaSelectionStore.getState().setPath([])
    vi.mocked(mediaApi.getCategoryChildren).mockReset()
    // Route by the level being requested, so drill-down is genuinely exercised.
    vi.mocked(mediaApi.getCategoryChildren).mockImplementation(
      async ({ scope }: { scope: LevelScope }) =>
        scope.classificationId === null ? groupsResponse : mediaResponse,
    )
  })

  it('shows sub-category cards for a classification category', async () => {
    renderDialog()
    expect(await screen.findByText('Shonen')).toBeTruthy()
  })

  it('shows the unassigned bucket with its own label', async () => {
    renderDialog()
    expect(await screen.findByText('Unassigned')).toBeTruthy()
  })

  it('drills into a sub-category inside the same dialog', async () => {
    renderDialog()
    await userEvent.click(await screen.findByText('Shonen'))

    await waitFor(() => {
      expect(useMediaSelectionStore.getState().path).toHaveLength(3)
    })
    // No second dialog is stacked on top.
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
  })

  it('builds a breadcrumb from the path at any depth', async () => {
    renderDialog()
    await userEvent.click(await screen.findByText('Shonen'))

    await waitFor(() => {
      const nav = screen.getByRole('navigation')
      expect(nav.textContent).toContain('My App')
      expect(nav.textContent).toContain('Anime')
    })
  })

  it('clears the selection when the level changes', async () => {
    renderDialog()
    await screen.findByText('Shonen')

    useMediaSelectionStore.getState().toggle('upload:something')
    expect(useMediaSelectionStore.getState().selectedCount()).toBe(1)

    await userEvent.click(screen.getByText('Shonen'))
    await waitFor(() => {
      expect(useMediaSelectionStore.getState().selectedCount()).toBe(0)
    })
  })

  it('offers a back control only below the top level', async () => {
    renderDialog()
    await screen.findByText('Shonen')
    expect(screen.queryByRole('button', { name: /back/i })).toBeNull()

    await userEvent.click(screen.getByText('Shonen'))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /back/i })).toBeTruthy()
    })
  })
})
