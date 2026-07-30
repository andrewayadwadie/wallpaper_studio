import { QueryClient } from '@tanstack/react-query'
import i18n from '@/shared/i18n/index'
import { toast } from '@/shared/store/useToastStore'

/** Pulls the API's message out of an axios error, falling back to a translated default. */
function messageFrom(error: unknown): string {
  const response = (error as { response?: { data?: { message?: unknown } } }).response
  const apiMessage = response?.data?.message
  if (typeof apiMessage === 'string' && apiMessage.length > 0) return apiMessage
  return i18n.t('errors.generic', { defaultValue: 'Something went wrong. Please try again.' })
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
      // Constitution IV: every failed mutation surfaces to the user.
      onError: (error) => toast.error(messageFrom(error)),
    },
  },
})
