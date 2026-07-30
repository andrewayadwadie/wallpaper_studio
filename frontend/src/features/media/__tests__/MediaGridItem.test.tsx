import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, cleanup, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MediaGridItem } from '../components/MediaGridItem'
import { useMediaSelectionStore } from '../store/useMediaSelectionStore'
import type { MediaItem } from '../api/media.schemas'

const item = (id: string, source: MediaItem['source'] = 'upload'): MediaItem => ({
  source,
  id,
  imageUrl: `https://cdn.test/${id}.jpg`,
  thumbUrl: `https://cdn.test/${id}-thumb.jpg`,
  title: null,
  isTopRated: false,
  classificationId: null,
  createdAt: '2026-07-01T00:00:00.000Z',
})

describe('MediaGridItem', () => {
  beforeEach(() => {
    cleanup()
    useMediaSelectionStore.getState().clear()
    useMediaSelectionStore.getState().setLevelTotal(0)
  })

  it('renders a lazily loaded image', () => {
    const { container } = render(
      <MediaGridItem
        item={item('a')}
        itemKey="upload:a"
        onActivate={vi.fn()}
        onPreview={vi.fn()}
        selectionActive={false}
        selectLabel="Select item"
      />,
    )

    const img = container.querySelector('img')
    expect(img).not.toBeNull()
    expect(img?.getAttribute('loading')).toBe('lazy')
  })

  it('falls back to a placeholder when the image fails', () => {
    const { container } = render(
      <MediaGridItem
        item={item('b')}
        itemKey="upload:b"
        onActivate={vi.fn()}
        onPreview={vi.fn()}
        selectionActive={false}
        selectLabel="Select item"
      />,
    )

    const img = container.querySelector('img')
    act(() => {
      img?.dispatchEvent(new Event('error'))
    })

    expect(container.querySelector('img')).toBeNull()
  })

  it('previews on a plain click when nothing is selected', async () => {
    const onPreview = vi.fn()
    const onActivate = vi.fn()

    render(
      <MediaGridItem
        item={item('c')}
        itemKey="upload:c"
        onActivate={onActivate}
        onPreview={onPreview}
        selectionActive={false}
        selectLabel="Select item"
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: /select item/i }).parentElement!)
    expect(onPreview).toHaveBeenCalledTimes(1)
    expect(onActivate).not.toHaveBeenCalled()
  })

  it('toggles instead of previewing once a selection exists', async () => {
    const onPreview = vi.fn()
    const onActivate = vi.fn()

    render(
      <MediaGridItem
        item={item('d')}
        itemKey="upload:d"
        onActivate={onActivate}
        onPreview={onPreview}
        selectionActive
        selectLabel="Select item"
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: /select item/i }).parentElement!)
    expect(onActivate).toHaveBeenCalledWith('upload:d', false)
    expect(onPreview).not.toHaveBeenCalled()
  })

  it('reflects its own selection state from the store', () => {
    useMediaSelectionStore.getState().toggle('upload:e')

    render(
      <MediaGridItem
        item={item('e')}
        itemKey="upload:e"
        onActivate={vi.fn()}
        onPreview={vi.fn()}
        selectionActive
        selectLabel="Select item"
      />,
    )

    expect(screen.getByRole('button', { name: /select item/i }).getAttribute('aria-pressed')).toBe(
      'true',
    )
  })

  it('does not re-render when a different item is toggled', () => {
    const renders = { a: 0, b: 0 }

    function Probe({ id }: { id: 'a' | 'b' }) {
      const key = `upload:${id}`
      const selected = useMediaSelectionStore((s) => s.isSelected(key))
      renders[id] += 1
      return <span data-testid={id}>{String(selected)}</span>
    }

    render(
      <>
        <Probe id="a" />
        <Probe id="b" />
      </>,
    )

    const baselineB = renders.b
    act(() => {
      useMediaSelectionStore.getState().toggle('upload:a')
    })

    // The subscription is per item, so toggling `a` must not re-render `b`.
    expect(renders.b).toBe(baselineB)
    expect(screen.getByTestId('a').textContent).toBe('true')
    expect(screen.getByTestId('b').textContent).toBe('false')
  })
})
