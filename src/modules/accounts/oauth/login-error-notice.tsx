import * as React from "react"
import { useRouter } from "@tanstack/react-router"
import { XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { startLogin } from "@/modules/accounts/oauth/session"

/** Query parameter in which the accounts server says why a sign-in did not complete. */
const PARAM = "login_error"

/** What to tell the person, by the reason the accounts server gives. */
const MESSAGES: Record<string, string> = {
  cancelled: "Sign-in was cancelled.",
  expired: "That sign-in took too long or was already used.",
  not_allowed:
    "That Google account can't be used to sign in. Check that its email address is verified.",
}
const FALLBACK_MESSAGE = "Sign-in could not be completed."

/**
 * Says why a sign-in did not complete. The accounts server sends the browser back to the
 * page the sign-in started from with the reason in the address; it is read once, shown
 * here, and taken out of the address so a reload or a shared link does not repeat it.
 */
export function LoginErrorNotice() {
  const router = useRouter()
  const [reason, setReason] = React.useState(() =>
    new URLSearchParams(router.state.location.searchStr).get(PARAM)
  )

  React.useEffect(() => {
    const { pathname, searchStr, hash } = router.state.location
    const params = new URLSearchParams(searchStr)
    if (!params.has(PARAM)) return
    params.delete(PARAM)
    const query = params.size > 0 ? `?${params.toString()}` : ""
    router.history.replace(`${pathname}${query}${hash ? `#${hash}` : ""}`)
  }, [router])

  if (reason === null) {
    return null
  }

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-card py-3 ps-5 pe-3 inset-ring inset-ring-border"
    >
      <p className="min-w-0 flex-1 basis-48 type-subheadline text-foreground">
        {MESSAGES[reason] ?? FALLBACK_MESSAGE}
      </p>
      <div className="flex items-center gap-1">
        <Button size="sm" onClick={() => startLogin()}>
          Try again
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Dismiss"
          onClick={() => setReason(null)}
        >
          <XIcon />
        </Button>
      </div>
    </div>
  )
}
