/** Preview accounts server, used when `VITE_ACCOUNTS_URL` is not set. */
export const DEFAULT_ACCOUNTS_URL = "https://accounts-preview.livingworlds.app"

/**
 * Base URL of the accounts server: `https://accounts.livingworlds.app` in production,
 * the preview server by default, or `""` for `/` (the app's own origin, behind a dev proxy).
 */
export function resolveAccountsUrl(raw?: string): string {
  const trimmed = raw?.trim()
  return (trimmed || DEFAULT_ACCOUNTS_URL).replace(/\/+$/, "")
}

export const accountsUrl = resolveAccountsUrl(import.meta.env.VITE_ACCOUNTS_URL)
