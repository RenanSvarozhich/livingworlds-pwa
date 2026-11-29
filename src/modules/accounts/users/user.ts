import { accountsApi, readApiError } from "@/modules/accounts/api"

export type UserSettings = {
  userId: string
  birthDate: string | null
}

/**
 * Authenticated user profile exposed to the UI.
 * Intentionally excludes email so it is never displayed in the interface.
 */
export type CurrentUser = {
  id: string
  displayName: string
  avatarUrl: string | null
  initials: string
  roles: string[]
  settings: UserSettings
}

type UserSettingsPayload = {
  user_id: string
  birth_date: string | null
}

type UserMePayload = {
  id: string
  display_name: string | null
  avatar_url: string | null
  roles: string[]
  settings: UserSettingsPayload
}

export const currentUserQueryKey = ["users", "me"] as const

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function toSettings(payload: UserSettingsPayload): UserSettings {
  return {
    userId: payload.user_id,
    birthDate: payload.birth_date,
  }
}

/** The signed-in user, or `null` when the access token is no longer accepted. */
export async function fetchCurrentUser(
  accessToken: string,
  signal?: AbortSignal
): Promise<CurrentUser | null> {
  const response = await fetch(accountsApi("/api/users/me"), {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  })
  if (response.status === 401) {
    return null
  }
  if (!response.ok) {
    throw new Error(`Failed to load user (${response.status})`)
  }
  const payload = (await response.json()) as UserMePayload
  const displayName = payload.display_name?.trim() || "Account"
  return {
    id: payload.id,
    displayName,
    avatarUrl: payload.avatar_url,
    initials: getInitials(displayName),
    roles: payload.roles,
    settings: toSettings(payload.settings),
  }
}

export async function updateUserSettings(
  accessToken: string,
  birthDate: string | null
): Promise<UserSettings> {
  const response = await fetch(accountsApi("/api/users/me/settings"), {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ birth_date: birthDate }),
  })
  if (!response.ok) {
    throw new Error(
      await readApiError(
        response,
        `Failed to save settings (${response.status})`
      )
    )
  }
  return toSettings((await response.json()) as UserSettingsPayload)
}
