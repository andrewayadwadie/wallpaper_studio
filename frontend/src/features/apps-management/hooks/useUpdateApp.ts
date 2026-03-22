import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateApp, type AppSummary } from '../api/appsManagementApi'

export function useUpdateApp() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: {
      name?: string
      description?: string
      platform?: 'android' | 'ios' | 'both'
      about?: string
      privacyPolicy?: string
      termsOfUse?: string
      androidShareLink?: string
      iphoneShareLink?: string
      contactEmail?: string
    } }) =>
      updateApp(id, body),
    onMutate: async ({ id, body }) => {
      await queryClient.cancelQueries({ queryKey: ['apps'] })
      const previous = queryClient.getQueryData<AppSummary[]>(['apps'])

      queryClient.setQueryData<AppSummary[]>(['apps'], (old = []) =>
        old.map((app) => (app.id === id ? { ...app, ...body } : app)),
      )
      return { previous }
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(['apps'], context?.previous)
    },
    onSettled: (_data, _err, vars) => {
      queryClient.invalidateQueries({ queryKey: ['apps'] })
      queryClient.invalidateQueries({ queryKey: ['apps', vars.id] })
    },
  })
}
