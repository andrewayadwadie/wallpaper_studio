export const STYLES = [
  { id: 'minimalist', label: 'Minimalist' },
  { id: 'abstract', label: 'Abstract' },
  { id: 'nature', label: 'Nature' },
  { id: 'dark', label: 'Dark' },
  { id: 'neon', label: 'Neon' },
  { id: 'vintage', label: 'Vintage' },
] as const

export type StyleId = (typeof STYLES)[number]['id']

export const SIZES = [
  { id: '1080x1920', label: 'Portrait', width: 1080, height: 1920, aspectRatio: '9:16' },
  { id: '1080x1080', label: 'Square', width: 1080, height: 1080, aspectRatio: '1:1' },
  { id: '1920x1080', label: 'Landscape', width: 1920, height: 1080, aspectRatio: '16:9' },
  { id: '2160x3840', label: '4K', width: 2160, height: 3840, aspectRatio: '9:16' },
] as const

export type SizeId = (typeof SIZES)[number]['id']

export const PROVIDERS = [
  { id: 'gemini', label: 'Gemini Pro', available: true },
  { id: 'nanoBanana', label: 'Nano Banana 2', available: false },
] as const

export type ProviderId = (typeof PROVIDERS)[number]['id']

/** Map a UI size id to the aspectRatio sent to Gemini Imagen */
export function getAspectRatio(sizeId: SizeId): string {
  const size = SIZES.find((s) => s.id === sizeId)
  return size?.aspectRatio ?? '1:1'
}
