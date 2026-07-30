import { describe, it, expect } from 'vitest'
import en from '@/shared/i18n/locales/en/media.json'
import ar from '@/shared/i18n/locales/ar/media.json'

type Json = Record<string, unknown>

/** Flattens to dotted paths, stripping i18next plural suffixes. */
function leafPaths(obj: Json, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      return leafPaths(value as Json, path)
    }
    return [path.replace(/_(zero|one|two|few|many|other)$/, '')]
  })
}

const PLURAL_KEYS = [
  'header.itemCount',
  'groups.itemCount',
  'selection.counter',
  'bulk.selectedCount',
  'bulk.delete.confirmTitle',
  'bulk.delete.confirmDescription',
  'bulk.delete.success',
  'bulk.edit.title',
  'bulk.edit.success',
]

/** Arabic genuinely uses six plural categories — two would read wrong at 3 or 11. */
const ARABIC_PLURAL_SUFFIXES = ['zero', 'one', 'two', 'few', 'many', 'other']

describe('media translation namespace', () => {
  const enPaths = new Set(leafPaths(en as Json))
  const arPaths = new Set(leafPaths(ar as Json))

  it('has no key present in English but missing in Arabic', () => {
    const missing = [...enPaths].filter((p) => !arPaths.has(p))
    expect(missing).toEqual([])
  })

  it('has no key present in Arabic but missing in English', () => {
    const extra = [...arPaths].filter((p) => !enPaths.has(p))
    expect(extra).toEqual([])
  })

  it('provides all six Arabic plural forms for every count-bearing string', () => {
    const flat = JSON.stringify(ar)
    for (const key of PLURAL_KEYS) {
      const leaf = key.split('.').pop() as string
      for (const suffix of ARABIC_PLURAL_SUFFIXES) {
        expect(flat.includes(`"${leaf}_${suffix}"`), `${key}_${suffix} is missing`).toBe(true)
      }
    }
  })

  it('has no empty translation values', () => {
    const empties: string[] = []
    const walk = (obj: Json, prefix: string, into: string[]) => {
      for (const [key, value] of Object.entries(obj)) {
        const path = prefix ? `${prefix}.${key}` : key
        if (value !== null && typeof value === 'object') walk(value as Json, path, into)
        else if (typeof value !== 'string' || value.trim() === '') into.push(path)
      }
    }
    walk(en as Json, '', empties)
    walk(ar as Json, '', empties)
    expect(empties).toEqual([])
  })
})
