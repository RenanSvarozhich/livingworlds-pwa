import { useMutation, useQueryClient } from "@tanstack/react-query"

import {
  currentUserQueryKey,
  updateUserSettings,
  type CurrentUser,
} from "@/modules/accounts/users/user"

export function useUpdateBirthDate(user: CurrentUser, accessToken: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (birthDate: string | null) =>
      updateUserSettings(accessToken, birthDate),
    onSuccess: (settings) => {
      queryClient.setQueryData<CurrentUser>(currentUserQueryKey, {
        ...user,
        settings,
      })
    },
  })
}
