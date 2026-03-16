import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createApp, type AppSummary } from '../api/appsManagementApi'

export function useCreateApp() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createApp,
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: ['apps'] })
      const previous = queryClient.getQueryData<AppSummary[]>(['apps'])

      const tempApp: AppSummary = {
        id: `temp-${Date.now()}`,
        name: vars.name,
        description: vars.description ?? null,
        platform: vars.platform,
        about: vars.about ?? null,
        privacyPolicy: vars.privacyPolicy ?? null,
        termsOfUse: vars.termsOfUse ?? null,
        androidShareLink: vars.androidShareLink ?? null,
        iphoneShareLink: vars.iphoneShareLink ?? null,
        contactEmail: vars.contactEmail ?? null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        _count: { categories: 0 },
      }

      queryClient.setQueryData<AppSummary[]>(['apps'], (old = []) => [tempApp, ...old])
      return { previous }
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(['apps'], context?.previous)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['apps'] })
    },
  })
}
