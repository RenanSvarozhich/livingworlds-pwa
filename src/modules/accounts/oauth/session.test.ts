import { QueryClient } from "@tanstack/react-query"
import { afterEach, describe, expect, it, vi } from "vitest"

import { accountsUrl } from "@/modules/accounts/config"
import {
  authSessionQueryOptions,
  getLoginUrl,
  getSessionRefreshInterval,
  logoutAccount,
  refreshAuthSession,
  startLogin,
  toReturnPath,
} from "@/modules/accounts/oauth/session"

describe("accounts session", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("signs in through the accounts server's Google login, which returns to the given page", () => {
    const loginUrl = (returnTo: string) =>
      `${accountsUrl}/api/oauth/google/login?redirect_to=${encodeURIComponent(returnTo)}`

    expect(getLoginUrl("https://app.example")).toBe(
      loginUrl("https://app.example/")
    )
    expect(getLoginUrl("https://app.example", "/worlds/7?tab=map#top")).toBe(
      loginUrl("https://app.example/worlds/7?tab=map#top")
    )

    // Only paths of this app are accepted: anything else returns home.
    for (const elsewhere of [
      "https://evil.example/",
      "//evil.example/",
      "/\\evil.example/",
      "worlds",
      "",
    ]) {
      expect(toReturnPath(elsewhere)).toBe("/")
      expect(getLoginUrl("https://app.example", elsewhere)).toBe(
        loginUrl("https://app.example/")
      )
    }
    expect(toReturnPath(undefined)).toBe("/")
  })

  it("starts sign-in from the current page unless told where to return", () => {
    const assign = vi.fn()
    vi.stubGlobal("location", {
      origin: "https://app.example",
      pathname: "/accounts/settings",
      search: "?from=menu",
      hash: "#birth-date",
      assign,
    })

    startLogin()
    expect(assign).toHaveBeenLastCalledWith(
      getLoginUrl(
        "https://app.example",
        "/accounts/settings?from=menu#birth-date"
      )
    )

    startLogin("/health")
    expect(assign).toHaveBeenLastCalledWith(
      getLoginUrl("https://app.example", "/health")
    )
  })

  it("trades the session cookie for an access token, and reads a refusal as signed out", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            access_token: "token-123",
            token_type: "Bearer",
            expires_in: 900,
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 502 }))
    vi.stubGlobal("fetch", fetchMock)

    const options = authSessionQueryOptions()
    const session = await options.queryFn!({
      client: {} as never,
      queryKey: options.queryKey,
      signal: new AbortController().signal,
      meta: undefined,
    })
    expect(session).toEqual({ accessToken: "token-123", expiresIn: 900 })
    expect(fetchMock).toHaveBeenCalledWith(
      `${accountsUrl}/api/oauth/token/refresh`,
      expect.objectContaining({ method: "POST", credentials: "include" })
    )

    expect(await refreshAuthSession()).toBeNull()
    await expect(refreshAuthSession()).rejects.toThrow(
      "Session refresh failed (502)"
    )

    expect(getSessionRefreshInterval(null)).toBe(false)
    expect(getSessionRefreshInterval(undefined)).toBe(false)
    expect(
      getSessionRefreshInterval({ accessToken: "t", expiresIn: 900 })
    ).toBe(840_000)
    expect(getSessionRefreshInterval({ accessToken: "t", expiresIn: 40 })).toBe(
      30_000
    )

    // Refreshed on a timer, and treated as due (stale) on the same schedule, so returning
    // to a tab whose timer was paused refreshes at once. Signed out, nothing is scheduled.
    type SessionQuery = {
      state: { data: { accessToken: string; expiresIn: number } | null }
    }
    const signedIn = { state: { data: { accessToken: "t", expiresIn: 900 } } }
    const signedOut = { state: { data: null } }
    const refetchInterval = options.refetchInterval as (
      query: SessionQuery
    ) => number | false
    const staleTime = options.staleTime as (query: SessionQuery) => number
    expect(refetchInterval(signedIn)).toBe(840_000)
    expect(staleTime(signedIn)).toBe(840_000)
    expect(refetchInterval(signedOut)).toBe(false)
    expect(staleTime(signedOut)).toBe(Number.POSITIVE_INFINITY)
    expect(options.refetchOnWindowFocus).toBe(true)
  })

  it("retries network and server trouble before concluding the browser is signed out", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(new Response(null, { status: 502 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ access_token: "token-123", expires_in: 900 }),
          { status: 200 }
        )
      )
    vi.stubGlobal("fetch", fetchMock)
    const client = new QueryClient({
      defaultOptions: { queries: { retryDelay: 0 } },
    })

    await expect(client.fetchQuery(authSessionQueryOptions())).resolves.toEqual(
      {
        accessToken: "token-123",
        expiresIn: 900,
      }
    )
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it("logs out by ending the accounts session, and reports failures", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 500 }))
    vi.stubGlobal("fetch", fetchMock)

    await logoutAccount()
    expect(fetchMock).toHaveBeenCalledWith(`${accountsUrl}/api/oauth/logout`, {
      method: "POST",
      credentials: "include",
    })

    await expect(logoutAccount()).rejects.toThrow("Logout failed (500)")
  })
})
