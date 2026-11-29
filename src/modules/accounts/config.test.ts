import { describe, expect, it } from "vitest"

import {
  accountsUrl,
  DEFAULT_ACCOUNTS_URL,
  resolveAccountsUrl,
} from "@/modules/accounts/config"

describe("config", () => {
  it("defaults the accounts URL to accounts-preview.livingworlds.app", () => {
    expect(DEFAULT_ACCOUNTS_URL).toBe(
      "https://accounts-preview.livingworlds.app"
    )
    expect(resolveAccountsUrl()).toBe(DEFAULT_ACCOUNTS_URL)
    expect(resolveAccountsUrl("   ")).toBe(DEFAULT_ACCOUNTS_URL)
    expect(accountsUrl).toBe(
      resolveAccountsUrl(import.meta.env.VITE_ACCOUNTS_URL)
    )
  })

  it("reads / as the app's own origin, for a dev server proxying accounts", () => {
    expect(resolveAccountsUrl("/")).toBe("")
  })

  it("trims whitespace and strips trailing slashes from configured URLs", () => {
    expect(resolveAccountsUrl("  https://accounts.livingworlds.app/// ")).toBe(
      "https://accounts.livingworlds.app"
    )
  })
})
