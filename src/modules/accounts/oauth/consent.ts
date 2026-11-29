import { queryOptions } from "@tanstack/react-query"

import { accountsApi, readApiError } from "@/modules/accounts/api"

/** A third-party app's request for access, awaiting the user's decision. */
export type PendingAuthorization = {
  requestId: string
  clientId: string
  clientName: string
  redirectUri: string
  scopes: string[]
  resource?: string
  expiresAt: string
}

type PendingAuthorizationPayload = {
  request_id: string
  client_id: string
  client_name: string
  redirect_uri: string
  scopes: string[]
  resource?: string
  expires_at: string
}

export async function fetchPendingAuthorization(
  requestId: string,
  signal?: AbortSignal
): Promise<PendingAuthorization> {
  const params = new URLSearchParams({ request_id: requestId })
  const response = await fetch(
    accountsApi(`/api/oauth/authorize/pending?${params.toString()}`),
    {
      credentials: "include",
      signal,
    }
  )
  if (!response.ok) {
    throw new Error(
      await readApiError(
        response,
        `Authorization request unavailable (${response.status})`
      )
    )
  }
  const payload = (await response.json()) as PendingAuthorizationPayload
  return {
    requestId: payload.request_id,
    clientId: payload.client_id,
    clientName: payload.client_name,
    redirectUri: payload.redirect_uri,
    scopes: payload.scopes,
    resource: payload.resource,
    expiresAt: payload.expires_at,
  }
}

export function pendingAuthorizationQueryOptions(requestId: string) {
  return queryOptions({
    queryKey: ["oauth", "pending", requestId] as const,
    queryFn: ({ signal }) => fetchPendingAuthorization(requestId, signal),
  })
}

export async function submitAuthorizationDecision(
  requestId: string,
  decision: "approve" | "deny"
): Promise<{ redirectUrl: string }> {
  const response = await fetch(accountsApi("/api/oauth/authorize/decision"), {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ request_id: requestId, decision }),
  })
  if (!response.ok) {
    throw new Error(
      await readApiError(response, `Authorization failed (${response.status})`)
    )
  }
  const payload = (await response.json()) as { redirect_url: string }
  return { redirectUrl: payload.redirect_url }
}
