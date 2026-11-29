import { accountsUrl } from "@/modules/accounts/config"

type ApiErrorPayload = {
  error?: {
    message?: string
  }
}

/** Absolute URL of an accounts server API path such as `/api/users/me`. */
export function accountsApi(path: string): string {
  return `${accountsUrl}${path}`
}

/** The message of an accounts `{ "error": { "message" } }` response, or `fallback`. */
export async function readApiError(
  response: Response,
  fallback: string
): Promise<string> {
  const payload = (await response
    .json()
    .catch(() => null)) as ApiErrorPayload | null
  return payload?.error?.message || fallback
}
