import { afterEach, describe, expect, it, vi } from "vitest"

import { accountsUrl } from "@/modules/accounts/config"
import {
  fetchCurrentUser,
  getInitials,
  updateUserSettings,
} from "@/modules/accounts/users/user"

describe("accounts users", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("computes display initials without relying on email", () => {
    expect(getInitials("   ")).toBe("?")
    expect(getInitials("Ada")).toBe("AD")
    expect(getInitials("Ada Byron Lovelace")).toBe("AL")
  })

  it("fetches current user without exposing email and handles fallback display name & errors", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "u1",
            email: "secret@example.com",
            display_name: "Ada Lovelace",
            avatar_url: "https://example.com/ada.png",
            roles: ["admin"],
            settings: { user_id: "u1", birth_date: "1995-04-12" },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "u2",
            email: "hidden@example.com",
            display_name: "   ",
            avatar_url: null,
            roles: [],
            settings: { user_id: "u2", birth_date: null },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 500 }))
    vi.stubGlobal("fetch", fetchMock)

    const user = await fetchCurrentUser("jwt-token")
    expect(user).toEqual({
      id: "u1",
      displayName: "Ada Lovelace",
      avatarUrl: "https://example.com/ada.png",
      initials: "AL",
      roles: ["admin"],
      settings: { userId: "u1", birthDate: "1995-04-12" },
    })
    expect(user && "email" in user).toBe(false)

    const unnamed = await fetchCurrentUser("jwt-token")
    expect(unnamed?.displayName).toBe("Account")
    expect(unnamed?.initials).toBe("AC")

    expect(await fetchCurrentUser("jwt-token")).toBeNull()
    await expect(fetchCurrentUser("jwt-token")).rejects.toThrow(
      "Failed to load user (500)"
    )
  })

  it("updates user settings and surfaces API or fallback errors", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ user_id: "u1", birth_date: "1995-04-12" }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: "invalid_birth_date",
              message: "Birth date must be between 1900-01-01 and today",
            },
          }),
          { status: 400 }
        )
      )
      .mockResolvedValueOnce(new Response("bad gateway", { status: 502 }))
    vi.stubGlobal("fetch", fetchMock)

    const saved = await updateUserSettings("jwt-token", "1995-04-12")
    expect(saved).toEqual({ userId: "u1", birthDate: "1995-04-12" })
    expect(fetchMock).toHaveBeenCalledWith(
      `${accountsUrl}/api/users/me/settings`,
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ birth_date: "1995-04-12" }),
      })
    )

    await expect(updateUserSettings("jwt-token", "1800-01-01")).rejects.toThrow(
      "Birth date must be between 1900-01-01 and today"
    )
    await expect(updateUserSettings("jwt-token", null)).rejects.toThrow(
      "Failed to save settings (502)"
    )
  })
})
