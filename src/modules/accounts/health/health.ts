import { queryOptions } from "@tanstack/react-query"

import { accountsApi } from "@/modules/accounts/api"

export type AccountsHealthResponse = {
  status: "ok" | "degraded"
  service: string
  timestamp: string
  dependencies: {
    postgres: {
      status: "ok" | "degraded"
      latency_ms?: number
    }
  }
}

export const accountsHealthQueryKey = ["accounts", "health"] as const

/** The accounts server's health; a degraded server answers 503 with the same body. */
export async function fetchAccountsHealth(
  signal?: AbortSignal
): Promise<AccountsHealthResponse> {
  const response = await fetch(accountsApi("/api/health"), { signal })
  if (!response.ok && response.status !== 503) {
    throw new Error(`Health check failed (${response.status})`)
  }
  return (await response.json()) as AccountsHealthResponse
}

export function accountsHealthQueryOptions() {
  return queryOptions({
    queryKey: accountsHealthQueryKey,
    queryFn: ({ signal }) => fetchAccountsHealth(signal),
  })
}
