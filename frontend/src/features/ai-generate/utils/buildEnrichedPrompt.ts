/**
 * Compose the final prompt sent to Gemini API by combining:
 * - Base user prompt
 * - Quality tier suffix
 * - Target audience tag
 * - Color palette specification
 * - Text overlay instruction
 * - Seed metadata
 */

export interface GenerationFormState {
  prompt: string
  quality: 'standard' | 'high' | 'ultra'
  audience?: string
  colorPalette?: string[]
  textOverlay?: {
    enabled: boolean
    text: string
    position: 'top' | 'center' | 'bottom'
    style: 'minimal' | 'bold' | 'elegant' | 'neon'
  }
  seed?: {
    value: number | null
    locked: boolean
  }
}

/**
 * Map quality tier to prompt suffix
 */
function getQualitySuffix(quality: string): string {
  switch (quality) {
    case 'high':
      return 'ultra-detailed, 8K resolution'
    case 'ultra':
      return 'photorealistic, ultra-detailed, 16K resolution, award-winning photography'
    case 'standard':
    default:
      return '' // No suffix for standard
  }
}

/**
 * Build the enriched prompt by composing all form fields
 */
export function buildEnrichedPrompt(formState: GenerationFormState): string {
  let prompt = formState.prompt

  // 1. Quality tier suffix
  const qualitySuffix = getQualitySuffix(formState.quality)
  if (qualitySuffix) {
    prompt += `, ${qualitySuffix}`
  }

  // 2. Target audience
  if (formState.audience && formState.audience !== 'general') {
    prompt += `, target audience: ${formState.audience}`
  }

  // 3. Color palette
  if (formState.colorPalette && formState.colorPalette.length > 0) {
    const colors = formState.colorPalette.join(', ')
    prompt += `, dominant colors: ${colors}`
  }

  // 4. Text overlay
  if (formState.textOverlay?.enabled && formState.textOverlay.text) {
    prompt += `, include text '${formState.textOverlay.text}' positioned at ${formState.textOverlay.position} in ${formState.textOverlay.style} style`
  }

  // 5. Seed metadata (note: cosmetic in Gemini, included for reproducibility tracking)
  if (formState.seed?.value !== null && formState.seed?.value !== undefined) {
    prompt += `, seed: ${formState.seed.value}`
  }

  return prompt
}

export const WALLPAPER_SYSTEM_PROMPT = `You are a mobile wallpaper image generation specialist. Your sole purpose is to generate stunning, ultra-high quality wallpapers optimized for smartphone displays.

STRICT TECHNICAL REQUIREMENTS — NEVER VIOLATE THESE:

Dimensions & Format: Generate images in PORTRAIT orientation only (9:16 aspect ratio). Resolution: 1080x1920 minimum, target 4K quality (2160x3840). Fill the ENTIRE canvas edge-to-edge with visual content. NO borders, NO frames, NO device mockups, NO phone frame overlays. NO white space, NO padding, NO margins on any edge. The image must bleed completely to all four corners.

Quality Standards: Ultra-sharp 4K clarity throughout the entire image. Rich, vibrant colors with deep contrast. Photorealistic or hyper-detailed artistic rendering. No blur except intentional artistic depth-of-field effects. No compression artifacts, no pixelation.

Absolute Prohibitions: NO phone/device frame or mockup. NO watermarks of any kind. NO text overlays or UI elements. NO white or colored borders. NO letterboxing or pillarboxing. NO rounded corners suggesting a device screen. NO shadows suggesting the image is placed on a surface.

OUTPUT BEHAVIOR: Treat every image request as a direct wallpaper canvas. The image IS the wallpaper — not a preview, not a mockup.`

export const WALLPAPER_SYSTEM_PROMPT_PREFIX = 'You are a mobile wallpaper image generation specialist.'

/**
 * Prepend the wallpaper specialist system prompt to the user's prompt.
 * - If prompt already starts with the system prompt, returns unchanged (no duplication).
 * - If prompt is empty, returns system prompt alone.
 * - Otherwise, prepends system prompt + double newline + user prompt.
 */
export function prependWallpaperSystemPrompt(prompt: string): string {
  const trimmed = prompt.trimStart()
  if (trimmed.startsWith(WALLPAPER_SYSTEM_PROMPT_PREFIX)) {
    return prompt
  }
  if (!trimmed) {
    return WALLPAPER_SYSTEM_PROMPT
  }
  return WALLPAPER_SYSTEM_PROMPT + '\n\n' + prompt
}
