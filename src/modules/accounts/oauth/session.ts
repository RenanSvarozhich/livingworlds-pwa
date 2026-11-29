import { queryOptions } from "@tanstack/react-query"

import { accountsApi } from "@/modules/accounts/api"

export type AuthSession = {
  accessToken: string
  expiresIn: number
}

type TokenRefreshPayload = {
  access_token: string
  expires_in: number
}

export const authSessionQueryKey = ["auth", "session"] as const

/**
 * A page of this app to return to after signing in: `target` when it is a path on this
 * origin, `/` otherwise (so a crafted value can never send the browser elsewhere).
 */
export function toReturnPath(target: string | undefined): string {
  return target && /^\/(?![/\\])/.test(target) ? target : "/"
}

/**
 * Where "Log in" goes: the accounts server's Google sign-in. It sets its HttpOnly session
 * cookie and sends the browser straight to `redirect` (a path of this app, `/` by default),
 * which then loads signed in. No page of this app sits in between.
 */
export function getLoginUrl(origin: string, redirect = "/"): string {
  const query = new URLSearchParams({
    redirect_to: `${origin}${toReturnPath(redirect)}`,
  })
  return accountsApi(`/api/oauth/google/login?${query.toString()}`)
}

/** Signs in and comes back to `redirect`, or to the current page when none is given. */
export function startLogin(redirect?: string): void {
  const { origin, pathname, search, hash } = window.location
  window.location.assign(
    getLoginUrl(origin, redirect ?? `${pathname}${search}${hash}`)
  )
}

/**
 * Trades the accounts session cookie (HttpOnly, never visible to this app) for a short-lived
 * access token. `null` when the browser is not signed in.
 */
export async function refreshAuthSession(
  signal?: AbortSignal
): Promise<AuthSession | null> {
  const response = await fetch(accountsApi("/api/oauth/token/refresh"), {
    method: "POST",
    credentials: "include",
    signal,
  })
  if (response.status === 401) {
    return null
  }
  if (!response.ok) {
    throw new Error(`Session refresh failed (${response.status})`)
  }
  const payload = (await response.json()) as TokenRefreshPayload
  return {
    accessToken: payload.access_token,
    expiresIn: payload.expires_in,
  }
}

/** Refreshes a minute before the access token expires, at most every 30 seconds. */
export function getSessionRefreshInterval(
  session: AuthSession | null | undefined
): number | false {
  if (!session) return false
  return Math.max((session.expiresIn - 60) * 1000, 30_000)
}

/**
 * The browser's session, kept alive for as long as the page is open.
 *
 * It refreshes shortly before its access token expires. Browsers pause timers in background
 * tabs, so returning to the tab (or coming back online) also refreshes a session that is
 * due, instead of leaving the page holding an expired token. A refused session is an
 * answer (`null`), not an error: errors are network or server trouble, retried before the
 * page concludes anything.
 */
export function authSessionQueryOptions() {
  return queryOptions({
    queryKey: authSessionQueryKey,
    queryFn: ({ signal }) => refreshAuthSession(signal),
    staleTime: (query) =>
      getSessionRefreshInterval(query.state.data) || Number.POSITIVE_INFINITY,
    gcTime: Number.POSITIVE_INFINITY,
    refetchInterval: (query) => getSessionRefreshInterval(query.state.data),
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: 2,
  })
}

/** Ends the accounts session: revokes it and clears its cookie. */
export async function logoutAccount(): Promise<void> {
  const response = await fetch(accountsApi("/api/oauth/logout"), {
    method: "POST",
    credentials: "include",
  })
  if (!response.ok) {
    throw new Error(`Logout failed (${response.status})`)
  }
}
