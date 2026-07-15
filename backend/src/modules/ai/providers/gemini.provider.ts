import { GoogleGenAI, createPartFromBase64 } from '@google/genai'
import { AppError } from '../../../shared/errors/AppError.js'
import { env } from '../../../shared/config/env.js'
import { logger } from '../../../shared/utils/logger.js'
import type { ImageGenerationProvider, GenerateParams, GenerateResult } from './provider.interface.js'

export class GeminiProvider implements ImageGenerationProvider {
  private client: GoogleGenAI | null = null

  // Lazy: constructing this class must not require GEMINI_API_KEY, since a
  // module-level singleton is created at import time regardless of whether
  // any request ever uses Gemini. The key is only required once a Gemini
  // call is actually made.
  private get ai(): GoogleGenAI {
    if (!this.client) {
      if (!env.GEMINI_API_KEY) {
        throw AppError.internal('GEMINI_API_KEY is not configured')
      }
      this.client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY })
    }
    return this.client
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

  /**
   * Describe an image using Gemini multimodal (gemini-2.5-flash).
   * Returns a text description of the image's style, colors, composition, and mood.
   */
  async describeImage(imageBuffer: Buffer, mimeType: string): Promise<string | null> {
    // DEV MOCK
    if (process.env['GEMINI_DEV_MOCK'] === 'true') {
      return 'Warm sunset color palette with orange, gold, and deep purple tones. Dramatic composition with horizon line at lower third. Atmospheric style with soft gradients and ambient lighting. Peaceful and contemplative mood.'
    }

    try {
      const base64 = imageBuffer.toString('base64')
      const imagePart = createPartFromBase64(base64, mimeType)

      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            role: 'user',
            parts: [
              imagePart,
              {
                text: 'Analyze this image and provide a concise description covering: 1) Color palette (dominant colors, tones, warmth), 2) Composition (layout, perspective, depth, focal points), 3) Style (artistic technique, texture, rendering), 4) Mood/atmosphere. Keep it under 200 words. Focus on visual characteristics useful for recreating a similar wallpaper.',
              },
            ],
          },
        ],
      })

      const text = response.candidates?.[0]?.content?.parts?.[0]?.text
      if (!text) {
        logger.warn({ msg: 'Gemini multimodal returned no text description' })
        return null
      }

      return text
    } catch (err) {
      logger.error({
        msg: 'Gemini describeImage failed',
        error: err instanceof Error ? err.message : String(err),
      })
      return null
    }
  }
}
