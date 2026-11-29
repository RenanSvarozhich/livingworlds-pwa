import { useMutation, useQuery } from "@tanstack/react-query"
import { ShieldCheckIcon } from "lucide-react"

import { PageBreadcrumb } from "@/components/layout/page-breadcrumb"
import { Link } from "@/components/link"
import { Heading } from "@/components/typography/heading"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  pendingAuthorizationQueryOptions,
  submitAuthorizationDecision,
  type PendingAuthorization,
} from "@/modules/accounts/oauth/consent"

const SCOPE_LABELS: Record<string, string> = {
  openid: "Verify your Living Worlds identity",
  profile: "Read your display name and avatar",
  settings: "View and update your account settings",
}

function ConsentCard({ request }: { request: PendingAuthorization }) {
  const decisionMutation = useMutation({
    mutationFn: (decision: "approve" | "deny") =>
      submitAuthorizationDecision(request.requestId, decision),
    onSuccess: ({ redirectUrl }) => {
      window.location.assign(redirectUrl)
    },
  })

  return (
    <div className="flex flex-col gap-5 rounded-2xl bg-card p-5 inset-ring inset-ring-border">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand">
          <ShieldCheckIcon className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="type-headline text-foreground">{request.clientName}</p>
          <p className="truncate type-footnote text-muted-foreground">
            {request.clientId}
          </p>
        </div>
      </div>

      {request.resource ? (
        <div className="rounded-xl bg-muted/60 px-3.5 py-2.5">
          <p className="text-xs font-medium text-muted-foreground">
            Target server
          </p>
          <p className="truncate type-subheadline text-foreground">
            {request.resource}
          </p>
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium tracking-[0.04em] text-muted-foreground uppercase">
          Requested permissions
        </p>
        <ul className="flex flex-col gap-1.5">
          {request.scopes.map((scope) => (
            <li
              key={scope}
              className="flex items-center gap-2 type-subheadline text-foreground"
            >
              <span className="size-1.5 shrink-0 rounded-full bg-brand" />
              <span>{SCOPE_LABELS[scope] ?? scope}</span>
            </li>
          ))}
        </ul>
      </div>

      {decisionMutation.isError ? (
        <p role="alert" className="type-footnote text-destructive">
          {decisionMutation.error.message}
        </p>
      ) : null}

      <div className="flex items-center gap-2.5 pt-1">
        <Button
          disabled={decisionMutation.isPending}
          onClick={() => decisionMutation.mutate("approve")}
        >
          Approve
        </Button>
        <Button
          variant="secondary"
          disabled={decisionMutation.isPending}
          onClick={() => decisionMutation.mutate("deny")}
        >
          Deny
        </Button>
      </div>
    </div>
  )
}

function ConsentLoader({ requestId }: { requestId: string }) {
  const pendingQuery = useQuery(pendingAuthorizationQueryOptions(requestId))

  if (pendingQuery.isPending) {
    return (
      <div
        aria-label="Loading authorization request"
        className="flex flex-col gap-3 rounded-2xl bg-card p-5 inset-ring inset-ring-border"
      >
        <Skeleton className="h-5 w-48 rounded-md" />
        <Skeleton className="h-4 w-64 rounded-md" />
        <Skeleton className="h-9 w-40 rounded-3xl" />
      </div>
    )
  }

  if (pendingQuery.isError) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-2xl bg-card p-5 inset-ring inset-ring-border">
        <p role="alert" className="type-subheadline text-destructive">
          {pendingQuery.error.message}
        </p>
        <Button
          variant="secondary"
          nativeButton={false}
          render={<Link to="/" />}
        >
          Back to Living Worlds
        </Button>
      </div>
    )
  }

  return <ConsentCard request={pendingQuery.data} />
}

/** `/oauth/consent?request_id=…`: lets the user approve or deny a third-party app. */
export function ConsentPage({ requestId }: { requestId: string | undefined }) {
  return (
    <section className="flex flex-col gap-6">
      <PageBreadcrumb items={[{ label: "Accounts" }]} />
      <Heading
        eyebrow="Account Access"
        description="Review the application requesting access to your Living Worlds account."
      >
        Authorize Application
      </Heading>

      {requestId ? (
        <ConsentLoader requestId={requestId} />
      ) : (
        <div className="flex flex-col items-start gap-4 rounded-2xl bg-card p-5 inset-ring inset-ring-border">
          <p role="alert" className="type-subheadline text-destructive">
            Missing authorization request.
          </p>
          <Button
            variant="secondary"
            nativeButton={false}
            render={<Link to="/" />}
          >
            Back to Living Worlds
          </Button>
        </div>
      )}
    </section>
  )
}
