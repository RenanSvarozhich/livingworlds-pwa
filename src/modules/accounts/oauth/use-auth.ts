import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import {
  authSessionQueryKey,
  authSessionQueryOptions,
  logoutAccount,
  startLogin,
} from "@/modules/accounts/oauth/session"
import {
  currentUserQueryKey,
  fetchCurrentUser,
} from "@/modules/accounts/users/user"

/** The browser's accounts session and its signed-in user. */
export function useAuth() {
  const queryClient = useQueryClient()
  const sessionQuery = useQuery(authSessionQueryOptions())
  const accessToken = sessionQuery.data?.accessToken

  const userQuery = useQuery({
    queryKey: currentUserQueryKey,
    queryFn: ({ signal }) => fetchCurrentUser(accessToken!, signal),
    enabled: Boolean(accessToken),
  })

  const logoutMutation = useMutation({
    mutationFn: logoutAccount,
    onSettled: () => {
      queryClient.setQueryData(authSessionQueryKey, null)
      queryClient.removeQueries({ queryKey: currentUserQueryKey })
    },
  })

  const isLoading =
    sessionQuery.isPending || (Boolean(accessToken) && userQuery.isPending)

  return {
    session: sessionQuery.data ?? null,
    user: accessToken ? (userQuery.data ?? null) : null,
    isLoading,
    /** Signs in and returns to the current page. */
    login: () => startLogin(),
    logoutMutation,
  }
}
