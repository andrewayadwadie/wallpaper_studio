import { useState, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import aiApi, { type GenerateImageRequest, type GeneratedImageData } from '../api/aiApi'

interface BatchGenerateState {
  isGenerating: boolean
  currentIndex: number
  totalCount: number
  results: GeneratedImageData[]
  errors: Error[]
  isComplete: boolean
}

export function useBatchGenerate() {
  const queryClient = useQueryClient()
  const [state, setState] = useState<BatchGenerateState>({
    isGenerating: false,
    currentIndex: 0,
    totalCount: 0,
    results: [],
    errors: [],
    isComplete: false,
  })

  const generate = useCallback(
    async (request: GenerateImageRequest, batchCount: number) => {
      setState({
        isGenerating: true,
        currentIndex: 1,
        totalCount: batchCount,
        results: [],
        errors: [],
        isComplete: false,
      })

      const results: GeneratedImageData[] = []
      const errors: Error[] = []

      for (let i = 0; i < batchCount; i++) {
        setState((prev) => ({ ...prev, currentIndex: i + 1 }))

        try {
          const result = await aiApi.generateImage(request)
          results.push(result)
        } catch (err) {
          errors.push(err instanceof Error ? err : new Error('Generation failed'))
        }
      }

      // Invalidate queries after batch completes
      void queryClient.invalidateQueries({ queryKey: ['ai-quota'] })
      void queryClient.invalidateQueries({ queryKey: ['ai-history'] })

      setState({
        isGenerating: false,
        currentIndex: batchCount,
        totalCount: batchCount,
        results,
        errors,
        isComplete: true,
      })

      return { results, errors }
    },
    [queryClient],
  )

  const reset = useCallback(() => {
    setState({
      isGenerating: false,
      currentIndex: 0,
      totalCount: 0,
      results: [],
      errors: [],
      isComplete: false,
    })
  }, [])

  return { ...state, generate, reset }
}
