import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { assignImage, type AssignImagePayload } from '../api/unsplashTopicApi'

export function useAssignImage() {
  const [isDuplicate, setIsDuplicate] = useState(false)

  const mutation = useMutation({
    mutationFn: (payload: AssignImagePayload) => assignImage(payload),
    onMutate: () => {
      setIsDuplicate(false)
    },
    onError: (error: { response?: { status?: number } }) => {
      if (error?.response?.status === 409) {
        setIsDuplicate(true)
      }
    },
    onSuccess: () => {
      setIsDuplicate(false)
    },
  })

  return {
    ...mutation,
    isDuplicate,
  }
}
