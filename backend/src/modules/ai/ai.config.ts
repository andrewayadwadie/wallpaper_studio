export const STYLES = [
  // Original styles
  { id: 'cinematic', label: 'Cinematic', emoji: '\uD83C\uDFAC', category: 'original' },
  { id: 'anime', label: 'Anime', emoji: '\uD83C\uDF38', category: 'original' },
  { id: 'abstract', label: 'Abstract', emoji: '\uD83C\uDFAE', category: 'original' },
  { id: 'nature', label: 'Nature', emoji: '\uD83C\uDF3F', category: 'original' },
  { id: 'cosmic', label: 'Cosmic', emoji: '\uD83C\uDF0C', category: 'original' },
  { id: 'dark', label: 'Dark', emoji: '\uD83C\uDF11', category: 'original' },
  { id: 'neon', label: 'Neon', emoji: '\u26A1', category: 'original' },
  { id: 'watercolor', label: 'Watercolor', emoji: '\uD83C\uDFA8', category: 'original' },
  { id: 'urban', label: 'Urban', emoji: '\uD83C\uDFD9\uFE0F', category: 'original' },
  { id: 'minimal', label: 'Minimal', emoji: '\uD83E\uDDD8', category: 'original' },
  { id: 'pastel', label: 'Pastel', emoji: '\uD83C\uDF38', category: 'original' },
  { id: 'cyberpunk', label: 'Cyberpunk', emoji: '\uD83E\uDD16', category: 'original' },
  // Cultural & Historical
  { id: 'islamic-geometric', label: 'Islamic Geometric', emoji: '\uD83D\uDD4C', category: 'cultural' },
  { id: 'japanese-ukiyo-e', label: 'Japanese Ukiyo-e', emoji: '\uD83C\uDFB4', category: 'cultural' },
  { id: 'ancient-egypt', label: 'Ancient Egypt', emoji: '\uD83C\uDFFA', category: 'cultural' },
  { id: 'bauhaus', label: 'Bauhaus', emoji: '\uD83D\uDD8C', category: 'cultural' },
  { id: 'mandala', label: 'Mandala / Sacred Geometry', emoji: '\uD83E\uDDFF', category: 'cultural' },
  // Artistic & Historical
  { id: 'art-nouveau', label: 'Art Nouveau', emoji: '\uD83D\uDDBC', category: 'artistic' },
  { id: 'expressionism', label: 'Expressionism', emoji: '\uD83C\uDFA8', category: 'artistic' },
  { id: 'surrealism', label: 'Surrealism', emoji: '\uD83C\uDF00', category: 'artistic' },
  { id: 'renaissance', label: 'Renaissance', emoji: '\uD83C\uDFDB', category: 'artistic' },
  { id: 'risograph', label: 'Risograph Print', emoji: '\uD83D\uDDA4', category: 'artistic' },
  // Scientific & Technical
  { id: 'biopunk', label: 'Biopunk', emoji: '\uD83E\uDDEC', category: 'scientific' },
  { id: 'wireframe', label: 'Wireframe / Blueprint', emoji: '\uD83C\uDF10', category: 'scientific' },
  { id: 'astrophotography', label: 'Astrophotography', emoji: '\uD83D\uDD2D', category: 'scientific' },
  { id: 'quantum', label: 'Quantum / Particle', emoji: '\u269B', category: 'scientific' },
  { id: 'glitch-art', label: 'Glitch Art', emoji: '\uD83D\uDCE1', category: 'scientific' },
  // Specialized Nature
  { id: 'dark-forest', label: 'Dark Forest / Cottagecore', emoji: '\uD83C\uDF44', category: 'nature-specialized' },
  { id: 'oceanpunk', label: 'Oceanpunk', emoji: '\uD83C\uDF0A', category: 'nature-specialized' },
  { id: 'primordial-earth', label: 'Primordial Earth', emoji: '\uD83C\uDF0B', category: 'nature-specialized' },
  { id: 'wabi-sabi', label: 'Wabi-Sabi', emoji: '\uD83C\uDF42', category: 'nature-specialized' },
  // Modern & Innovative
  { id: 'glassmorphism', label: 'Glassmorphism Scene', emoji: '\uD83E\uDEE7', category: 'modern' },
  { id: 'liquid-chrome', label: 'Liquid Chrome', emoji: '\uD83E\uDE9E', category: 'modern' },
  { id: 'lofi', label: 'Lofi / Nostalgic', emoji: '\uD83C\uDF06', category: 'modern' },
  { id: 'tarot', label: 'Playing Card / Tarot', emoji: '\uD83C\uDFB4', category: 'modern' },
  { id: 'vaporwave', label: 'Vaporwave', emoji: '\uD83C\uDFD4', category: 'modern' },
] as const

export type StyleId = (typeof STYLES)[number]['id']
export type StyleCategory = (typeof STYLES)[number]['category']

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
