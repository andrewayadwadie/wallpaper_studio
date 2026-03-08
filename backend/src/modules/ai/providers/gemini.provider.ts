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
    // Compose final prompt with style, negative keywords, and wallpaper suffix
    const negativeKeywords = 'Avoid: faces, text, watermark, logo, UI elements, blurry, low quality, distorted, cropped'
    const wallpaperSuffix = 'no text, no UI elements, full bleed image, suitable for mobile wallpaper, high quality'
    const enrichedPrompt = `${prompt}, style: ${style}, ${negativeKeywords}, ${wallpaperSuffix}`

    // DEV MOCK: skip real API call when GEMINI_DEV_MOCK=true
    if (process.env['GEMINI_DEV_MOCK'] === 'true') {
      const https = await import('https')
      const base64Image = await new Promise<string>((resolve, reject) => {
        https.get('https://picsum.photos/1080/1920', (res) => {
          const chunks: Buffer[] = []
          res.on('data', (c: Buffer) => chunks.push(c))
          res.on('end', () => resolve(Buffer.concat(chunks).toString('base64')))
          res.on('error', reject)
        })
      })
      return { base64Image, mimeType: 'image/jpeg' }
    }

    let response
    try {
      response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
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
