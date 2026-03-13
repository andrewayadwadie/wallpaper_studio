import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import aiApi from '../api/aiApi'

export function useGenerationHistory() {
  const [page, setPage] = useState(1)
  const limit = 20

  const query = useQuery({
    queryKey: ['ai-history', page],
    queryFn: () => aiApi.getHistory(page, limit),
  })

  return {
    data: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    page,
    setPage,
  }
}
