export interface GenerateParams {
  prompt: string
  aspectRatio: string // "1:1" | "9:16" | "16:9"
  style: string
}

export interface GenerateResult {
  base64Image: string
  mimeType: string
}

export interface ImageGenerationProvider {
  generate(params: GenerateParams): Promise<GenerateResult>
}
