import { GoogleGenAI } from '@google/genai'
import { AppError } from '../../../shared/errors/AppError.js'
import { env } from '../../../shared/config/env.js'
import type { ImageGenerationProvider, GenerateParams, GenerateResult } from './provider.interface.js'

export class GeminiProvider implements ImageGenerationProvider {
  private readonly ai: GoogleGenAI

  constructor() {
    if (!env.GEMINI_API_KEY) {
      throw AppError.internal('GEMINI_API_KEY is not configured')
    }
    this.ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY })
  }

  async generate(params: GenerateParams): Promise<GenerateResult> {
    const { prompt, style } = params
    const enrichedPrompt = `${prompt}, style: ${style}, high quality wallpaper`

    let response
    try {
      response = await this.ai.models.generateContent({
        model: 'gemini-2.0-flash-preview-image-generation',
        contents: [{ role: 'user', parts: [{ text: enrichedPrompt }] }],
        config: {
          responseModalities: ['IMAGE'],
        },
      })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      if (message.includes('SAFETY') || message.includes('safety') || message.includes('blocked')) {
        throw new AppError(
          'Your prompt was blocked by the content policy. Please revise your description.',
          400,
          'CONTENT_POLICY',
        )
      }
      throw new AppError(`AI provider error: ${message}`, 502, 'AI_PROVIDER_ERROR')
    }

    const part = response.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)
    if (!part?.inlineData?.data) {
      throw new AppError('AI provider returned no image', 502, 'AI_PROVIDER_ERROR')
    }

    return {
      base64Image: part.inlineData.data,
      mimeType: (part.inlineData.mimeType as string) ?? 'image/png',
    }
  }
}
