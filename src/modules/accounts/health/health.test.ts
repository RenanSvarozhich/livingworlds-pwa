import { afterEach, describe, expect, it, vi } from "vitest"

import { accountsUrl } from "@/modules/accounts/config"
import {
  accountsHealthQueryOptions,
  fetchAccountsHealth,
} from "@/modules/accounts/health/health"

describe("accounts health", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("fetches accounts health for 200 ok, 503 degraded, and throws on other failures", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: "ok",
            service: "livingworlds-accounts",
            timestamp: "2026-11-29T00:00:00Z",
            dependencies: { postgres: { status: "ok", latency_ms: 4 } },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: "degraded",
            service: "livingworlds-accounts",
            timestamp: "2026-11-29T00:00:00Z",
            dependencies: { postgres: { status: "degraded" } },
          }),
          { status: 503 }
        )
      )
      .mockResolvedValueOnce(new Response("boom", { status: 500 }))
    vi.stubGlobal("fetch", fetchMock)

    const options = accountsHealthQueryOptions()
    const ok = await options.queryFn!({
      client: {} as never,
      queryKey: options.queryKey,
      signal: new AbortController().signal,
      meta: undefined,
    })
    expect(ok.status).toBe("ok")
    expect(fetchMock).toHaveBeenCalledWith(
      `${accountsUrl}/api/health`,
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )

    const degraded = await fetchAccountsHealth()
    expect(degraded.status).toBe("degraded")

    await expect(fetchAccountsHealth()).rejects.toThrow(
      "Health check failed (500)"
    )
  })
})
