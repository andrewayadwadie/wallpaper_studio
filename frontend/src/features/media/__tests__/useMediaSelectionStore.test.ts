import { describe, it, expect, beforeEach } from 'vitest'
import { useMediaSelectionStore, type PathEntry } from '../store/useMediaSelectionStore'
import { BULK_BATCH_LIMIT, type LevelScope } from '../api/media.schemas'

const scope: LevelScope = {
  appId: 'app-1',
  categoryId: 'cat-1',
  classificationId: null,
}

const entry = (name: string, overrides: Partial<PathEntry> = {}): PathEntry => ({
  kind: 'category',
  id: name,
  name,
  scope,
  ...overrides,
})

const store = () => useMediaSelectionStore.getState()

const keys = (n: number, prefix = 'upload') =>
  Array.from({ length: n }, (_, i) => `${prefix}:${i}`)

describe('useMediaSelectionStore', () => {
  beforeEach(() => {
    store().setPath([])
    store().clear()
    store().setLevelTotal(0)
  })

  describe('ids mode', () => {
    it('toggles a single item on and off', () => {
      store().toggle('upload:a')
      expect(store().isSelected('upload:a')).toBe(true)
      expect(store().selectedCount()).toBe(1)

      store().toggle('upload:a')
      expect(store().isSelected('upload:a')).toBe(false)
      expect(store().selectedCount()).toBe(0)
    })

    it('keeps sources distinct — the same id under two sources is two items', () => {
      store().toggle('upload:same-id')
      store().toggle('unsplash:same-id')
      expect(store().selectedCount()).toBe(2)
      expect(store().isSelected('upload:same-id')).toBe(true)
      expect(store().isSelected('unsplash:same-id')).toBe(true)
    })

    it('selects and deselects all loaded items', () => {
      const loaded = keys(5)
      store().selectAllLoaded(loaded)
      expect(store().selectedCount()).toBe(5)

      store().deselectAllLoaded(loaded)
      expect(store().selectedCount()).toBe(0)
    })

    it('exposes selected items as concrete refs', () => {
      store().toggle('upload:abc')
      store().toggle('unsplash:def')

      const refs = store().listedRefs()
      expect(refs).toHaveLength(2)
      expect(refs).toContainEqual({ source: 'upload', id: 'abc' })
      expect(refs).toContainEqual({ source: 'unsplash', id: 'def' })
    })
  })

  describe('shift-range', () => {
    it('selects the inclusive span between two items', () => {
      const loaded = keys(6)
      store().selectRange(loaded.slice(1, 5))

      expect(store().selectedCount()).toBe(4)
      expect(store().isSelected('upload:0')).toBe(false)
      expect(store().isSelected('upload:1')).toBe(true)
      expect(store().isSelected('upload:4')).toBe(true)
      expect(store().isSelected('upload:5')).toBe(false)
    })

    it('moves the anchor to the end of the range', () => {
      store().selectRange(['upload:1', 'upload:2', 'upload:3'])
      expect(store().anchorKey).toBe('upload:3')
    })

    it('records the anchor on every toggle', () => {
      store().toggle('upload:7')
      expect(store().anchorKey).toBe('upload:7')
    })
  })

  describe('whole-level mode', () => {
    it('reports the level total as selected with no exclusions', () => {
      store().setLevelTotal(10_000)
      store().selectWholeLevel()

      expect(store().mode).toBe('level')
      expect(store().selectedCount()).toBe(10_000)
      expect(store().isSelected('upload:anything')).toBe(true)
    })

    it('deselecting one item leaves the level minus that item', () => {
      store().setLevelTotal(500)
      store().selectWholeLevel()
      store().toggle('upload:x')

      expect(store().mode).toBe('level')
      expect(store().selectedCount()).toBe(499)
      expect(store().isSelected('upload:x')).toBe(false)
      expect(store().excludedRefs()).toEqual([{ source: 'upload', id: 'x' }])
    })

    it('re-selecting an excluded item removes it from the exclusions', () => {
      store().setLevelTotal(100)
      store().selectWholeLevel()
      store().toggle('upload:y')
      store().toggle('upload:y')

      expect(store().excludedRefs()).toHaveLength(0)
      expect(store().selectedCount()).toBe(100)
    })

    it('downgrades to ids mode once exclusions would exceed the request cap', () => {
      store().setLevelTotal(10_000)
      store().selectWholeLevel()

      for (let i = 0; i <= BULK_BATCH_LIMIT; i++) {
        store().toggle(`upload:${i}`)
      }

      expect(store().mode).toBe('ids')
      expect(store().excludedRefs()).toHaveLength(0)
      expect(store().selectedCount()).toBe(0)
    })

    it('select-all-loaded clears exclusions rather than switching mode', () => {
      store().setLevelTotal(50)
      store().selectWholeLevel()
      store().toggle('upload:z')
      store().selectAllLoaded(keys(3))

      expect(store().mode).toBe('level')
      expect(store().selectedCount()).toBe(50)
    })
  })

  describe('navigation path', () => {
    it('pushing a level clears the selection', () => {
      store().setPath([entry('root')])
      store().toggle('upload:a')
      expect(store().selectedCount()).toBe(1)

      store().pushPath(entry('child', { kind: 'classification' }))
      expect(store().path).toHaveLength(2)
      expect(store().selectedCount()).toBe(0)
    })

    it('popping a level goes up exactly one and clears the selection', () => {
      store().setPath([entry('a'), entry('b'), entry('c')])
      store().toggle('upload:a')

      store().popPath()
      expect(store().path.map((p) => p.name)).toEqual(['a', 'b'])
      expect(store().selectedCount()).toBe(0)
    })

    it('truncating to a breadcrumb index keeps that level as the last', () => {
      store().setPath([entry('a'), entry('b'), entry('c')])
      store().truncatePath(0)
      expect(store().path.map((p) => p.name)).toEqual(['a'])
    })

    it('supports a path deeper than two levels without special-casing', () => {
      store().setPath([entry('app', { kind: 'app' })])
      store().pushPath(entry('category'))
      store().pushPath(entry('sub', { kind: 'classification' }))
      store().pushPath(entry('sub-sub', { kind: 'classification' }))

      expect(store().path).toHaveLength(4)
      expect(store().currentScope()).toEqual(scope)
    })

    it('clears a whole-level selection on level change', () => {
      store().setPath([entry('a')])
      store().setLevelTotal(1_000)
      store().selectWholeLevel()

      store().pushPath(entry('b', { kind: 'classification' }))
      expect(store().mode).toBe('ids')
      expect(store().selectedCount()).toBe(0)
    })
  })

  describe('clearing', () => {
    it('clear() resets mode, keys, exclusions and anchor', () => {
      store().setLevelTotal(20)
      store().selectWholeLevel()
      store().toggle('upload:a')

      store().clear()

      expect(store().mode).toBe('ids')
      expect(store().selectedCount()).toBe(0)
      expect(store().anchorKey).toBeNull()
      expect(store().excludedRefs()).toHaveLength(0)
    })
  })
})
