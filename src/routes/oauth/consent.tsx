import { createFileRoute } from "@tanstack/react-router"

import { ConsentPage } from "@/modules/accounts/oauth/consent-page"

export const Route = createFileRoute("/oauth/consent")({
  validateSearch: (
    search: Record<string, unknown>
  ): { request_id?: string } => ({
    request_id:
      typeof search.request_id === "string" && search.request_id
        ? search.request_id
        : undefined,
  }),
  component: ConsentRoute,
})

function ConsentRoute() {
  return <ConsentPage requestId={Route.useSearch().request_id} />
}
