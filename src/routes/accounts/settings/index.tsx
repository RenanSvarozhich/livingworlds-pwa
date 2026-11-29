import { createFileRoute } from "@tanstack/react-router"

import { useAuth } from "@/modules/accounts/oauth/use-auth"
import { SettingsPage } from "@/modules/accounts/users/settings-page"

export const Route = createFileRoute("/accounts/settings/")({
  component: SettingsRoute,
})

function SettingsRoute() {
  const { user, session, isLoading, login } = useAuth()
  return (
    <SettingsPage
      user={user}
      accessToken={session?.accessToken}
      isLoading={isLoading}
      onLogin={login}
    />
  )
}
