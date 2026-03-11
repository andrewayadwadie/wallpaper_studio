/**
 * Form validation utilities for AI generation form
 */

export interface ValidationErrors {
  prompt?: string
  style?: string
  aspectRatio?: string
  quality?: string
  audience?: string
}

export interface FormValidationState {
  prompt: string
  style: string
  aspectRatio: string
  quality: string
  batchCount: number
  quotaRemaining: number
}

/**
 * Validate individual fields
 */
export const fieldValidators = {
  prompt: (prompt: string): string | undefined => {
    if (!prompt || prompt.trim().length === 0) {
      return 'Prompt is required'
    }
    if (prompt.length < 20) {
      return 'Prompt must be at least 20 characters'
    }
    if (prompt.length > 500) {
      return 'Prompt must not exceed 500 characters'
    }
    return undefined
  },

  style: (style: string): string | undefined => {
    const validStyles = [
      // Original
      'cinematic', 'anime', 'abstract', 'nature', 'cosmic', 'dark',
      'neon', 'watercolor', 'urban', 'minimal', 'pastel', 'cyberpunk',
      // Cultural & Historical
      'islamic-geometric', 'japanese-ukiyo-e', 'ancient-egypt', 'bauhaus', 'mandala',
      // Artistic & Historical
      'art-nouveau', 'expressionism', 'surrealism', 'renaissance', 'risograph',
      // Scientific & Technical
      'biopunk', 'wireframe', 'astrophotography', 'quantum', 'glitch-art',
      // Specialized Nature
      'dark-forest', 'oceanpunk', 'primordial-earth', 'wabi-sabi',
      // Modern & Innovative
      'glassmorphism', 'liquid-chrome', 'lofi', 'tarot', 'vaporwave',
    ]
    if (!style || !validStyles.includes(style)) {
      return 'Please select a valid style'
    }
    return undefined
  },

  aspectRatio: (ratio: string): string | undefined => {
    const validRatios = ['9:16', '1:1', '16:9', 'custom']
    if (!ratio || !validRatios.includes(ratio)) {
      return 'Please select a valid aspect ratio'
    }
    return undefined
  },

  quality: (quality: string): string | undefined => {
    const validQualities = ['standard', 'high', 'ultra']
    if (!quality || !validQualities.includes(quality)) {
      return 'Please select a valid quality tier'
    }
    return undefined
  },

  customDimensions: (width: number | null, height: number | null): string | undefined => {
    if (width === null || height === null) {
      return 'Width and height are required for custom ratio'
    }
    if (width < 100 || height < 100) {
      return 'Dimensions must be at least 100 pixels'
    }
    if (width > 4000 || height > 4000) {
      return 'Dimensions must not exceed 4000 pixels'
    }
    return undefined
  },

  textOverlay: (
    enabled: boolean,
    text: string,
    position: string,
    style: string,
  ): string | undefined => {
    if (!enabled) return undefined

    if (!text || text.trim().length === 0) {
      return 'Text is required when text overlay is enabled'
    }
    if (text.length > 100) {
      return 'Text must not exceed 100 characters'
    }

    const validPositions = ['top', 'center', 'bottom']
    if (!validPositions.includes(position)) {
      return 'Invalid text position'
    }

    const validStyles = ['minimal', 'bold', 'elegant', 'neon']
    if (!validStyles.includes(style)) {
      return 'Invalid text style'
    }

    return undefined
  },

  seed: (value: number | null): string | undefined => {
    if (value === null || value === undefined) return undefined
    if (value < 0 || value > 999999) {
      return 'Seed must be between 0 and 999999'
    }
    return undefined
  },

  colorPalette: (colors: string[]): string | undefined => {
    if (!Array.isArray(colors)) {
      return 'Invalid color palette'
    }
    if (colors.length > 4) {
      return 'Maximum 4 colors allowed'
    }
    // Validate hex colors
    const hexRegex = /^#[0-9A-Fa-f]{6}$/
    for (const color of colors) {
      if (!hexRegex.test(color)) {
        return `Invalid color format: ${color}`
      }
    }
    return undefined
  },

  batchQuota: (batchCount: number, quotaRemaining: number): string | undefined => {
    if (batchCount > quotaRemaining) {
      return `Insufficient credits: need ${batchCount}, have ${quotaRemaining}`
    }
    return undefined
  },
}

/**
 * Validate entire form state
 */
export function validateForm(state: FormValidationState): ValidationErrors {
  const errors: ValidationErrors = {}

  // Required fields
  if (fieldValidators.prompt(state.prompt)) {
    errors.prompt = fieldValidators.prompt(state.prompt)
  }
  if (fieldValidators.style(state.style)) {
    errors.style = fieldValidators.style(state.style)
  }
  if (fieldValidators.quality(state.quality)) {
    errors.quality = fieldValidators.quality(state.quality)
  }

  // Batch + quota check
  if (fieldValidators.batchQuota(state.batchCount, state.quotaRemaining)) {
    errors.prompt = fieldValidators.batchQuota(state.batchCount, state.quotaRemaining)
  }

  return errors
}

/**
 * Check if form is ready for submission (all required fields valid)
 */
export function isFormValid(state: FormValidationState): boolean {
  const errors = validateForm(state)
  return Object.keys(errors).length === 0
}

/**
 * Check readiness for UI feedback
 */
export interface ReadinessStatus {
  promptWritten: boolean
  aspectRatioSelected: boolean
  styleSelected: boolean
  sufficientCredits: boolean
  qualitySet: boolean
}

export function getReadinessStatus(state: FormValidationState): ReadinessStatus {
  return {
    promptWritten: state.prompt.length >= 20,
    aspectRatioSelected: !!state.aspectRatio,
    styleSelected: !!state.style && state.style.length > 0,
    sufficientCredits: state.batchCount <= state.quotaRemaining,
    qualitySet: !!state.quality && state.quality.length > 0,
  }
}

export function isFormReady(readiness: ReadinessStatus): boolean {
  return Object.values(readiness).every((status) => status === true)
}
