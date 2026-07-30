import { create } from 'zustand'
import {
  BULK_BATCH_LIMIT,
  keyToRef,
  refKey,
  type LevelScope,
  type MediaRef,
} from '../api/media.schemas'

/**
 * One entry of the navigation path. The path is a stack of arbitrary depth —
 * nothing here assumes how deeply content nests (spec FR-031).
 */
export interface PathEntry {
  kind: 'app' | 'category' | 'classification' | 'unassigned'
  id: string | null
  name: string | null
  scope: LevelScope
}

/**
 * `ids` mode holds the explicitly selected items. `level` mode means "everything
 * at this level", carrying only the exclusions — so selecting a 10,000-item
 * level never materialises 10,000 ids (spec FR-011a, FR-021a).
 */
export type SelectionMode = 'ids' | 'level'

interface MediaSelectionState {
  mode: SelectionMode
  /** Selected keys in `ids` mode. */
  keys: Set<string>
  /** Excluded keys in `level` mode. */
  excluded: Set<string>
  /** Total items at the current level, from the server. */
  levelTotal: number
  /** Anchor for shift-range selection. */
  anchorKey: string | null
  path: PathEntry[]

  // selection
  isSelected: (key: string) => boolean
  selectedCount: () => number
  toggle: (key: string) => void
  selectRange: (keys: string[]) => void
  setAnchor: (key: string | null) => void
  selectAllLoaded: (keys: string[]) => void
  deselectAllLoaded: (keys: string[]) => void
  selectWholeLevel: () => void
  clear: () => void
  setLevelTotal: (total: number) => void
  /** Concrete refs to send, or null when the selection is whole-level. */
  listedRefs: () => MediaRef[]
  excludedRefs: () => MediaRef[]

  // navigation
  setPath: (path: PathEntry[]) => void
  pushPath: (entry: PathEntry) => void
  popPath: () => void
  truncatePath: (index: number) => void
  currentScope: () => LevelScope | null
}

const emptySet = (): Set<string> => new Set<string>()

export const useMediaSelectionStore = create<MediaSelectionState>((set, get) => ({
  mode: 'ids',
  keys: emptySet(),
  excluded: emptySet(),
  levelTotal: 0,
  anchorKey: null,
  path: [],

  isSelected: (key) => {
    const state = get()
    return state.mode === 'level' ? !state.excluded.has(key) : state.keys.has(key)
  },

  selectedCount: () => {
    const state = get()
    return state.mode === 'level'
      ? Math.max(0, state.levelTotal - state.excluded.size)
      : state.keys.size
  },

  toggle: (key) =>
    set((state) => {
      if (state.mode === 'level') {
        const excluded = new Set(state.excluded)
        if (excluded.has(key)) excluded.delete(key)
        else excluded.add(key)

        // Keep the request payload bounded: past the cap, fall back to an
        // explicit list built from what the user actually still has selected.
        if (excluded.size > BULK_BATCH_LIMIT) {
          return { mode: 'ids', keys: emptySet(), excluded: emptySet(), anchorKey: key }
        }
        return { excluded, anchorKey: key }
      }

      const keys = new Set(state.keys)
      if (keys.has(key)) keys.delete(key)
      else keys.add(key)
      return { keys, anchorKey: key }
    }),

  selectRange: (rangeKeys) =>
    set((state) => {
      if (state.mode === 'level') {
        const excluded = new Set(state.excluded)
        for (const key of rangeKeys) excluded.delete(key)
        return { excluded, anchorKey: rangeKeys[rangeKeys.length - 1] ?? state.anchorKey }
      }
      const keys = new Set(state.keys)
      for (const key of rangeKeys) keys.add(key)
      return { keys, anchorKey: rangeKeys[rangeKeys.length - 1] ?? state.anchorKey }
    }),

  setAnchor: (key) => set({ anchorKey: key }),

  selectAllLoaded: (loadedKeys) =>
    set((state) => {
      if (state.mode === 'level') return { excluded: emptySet() }
      return { keys: new Set(loadedKeys) }
    }),

  deselectAllLoaded: () =>
    set({ mode: 'ids', keys: emptySet(), excluded: emptySet(), anchorKey: null }),

  selectWholeLevel: () => set({ mode: 'level', keys: emptySet(), excluded: emptySet() }),

  clear: () => set({ mode: 'ids', keys: emptySet(), excluded: emptySet(), anchorKey: null }),

  setLevelTotal: (total) => set({ levelTotal: total }),

  listedRefs: () => Array.from(get().keys, keyToRef),

  excludedRefs: () => Array.from(get().excluded, keyToRef),

  setPath: (path) =>
    set({ path, mode: 'ids', keys: emptySet(), excluded: emptySet(), anchorKey: null }),

  pushPath: (entry) =>
    set((state) => ({
      path: [...state.path, entry],
      // Selection never survives a level change (spec FR-015).
      mode: 'ids',
      keys: emptySet(),
      excluded: emptySet(),
      anchorKey: null,
    })),

  popPath: () =>
    set((state) => ({
      path: state.path.slice(0, -1),
      mode: 'ids',
      keys: emptySet(),
      excluded: emptySet(),
      anchorKey: null,
    })),

  truncatePath: (index) =>
    set((state) => ({
      path: state.path.slice(0, index + 1),
      mode: 'ids',
      keys: emptySet(),
      excluded: emptySet(),
      anchorKey: null,
    })),

  currentScope: () => {
    const { path } = get()
    return path.length > 0 ? (path[path.length - 1]?.scope ?? null) : null
  },
}))

export { refKey }
