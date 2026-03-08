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

/**
 * Append AI Enhance suffix to existing prompt
 */
export function appendAIEnhance(prompt: string): string {
  const suffix = ', professional wallpaper photography, masterful composition, stunning visual impact, award-winning digital art'
  const maxLength = 500

  // Don't exceed prompt limit
  if (prompt.length + suffix.length > maxLength) {
    // Truncate suffix if needed
    const availableSpace = maxLength - prompt.length
    const truncatedSuffix = suffix.slice(0, availableSpace)
    return prompt + truncatedSuffix
  }

  return prompt + suffix
}
