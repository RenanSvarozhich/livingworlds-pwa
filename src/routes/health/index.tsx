import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { Heading } from "@/components/typography/heading"
import {
  accountsHealthQueryOptions,
  type AccountsHealthResponse,
} from "@/modules/accounts/health/health"

export const Route = createFileRoute("/health/")({
  component: HealthPage,
})

type HealthTone = "success" | "warning" | "destructive" | "muted"

type HealthItem = {
  label: string
  detail: string
  status: string
  tone: HealthTone
}

const STATIC_HEALTH_ITEMS: readonly HealthItem[] = [
  {
    label: "Application",
    detail: "Living Worlds PWA",
    status: "Operational",
    tone: "success",
  },
  {
    label: "Runtime",
    detail: "Client router and local state",
    status: "Operational",
    tone: "success",
  },
]

const TONE_CLASSES: Record<HealthTone, { badge: string; dot: string }> = {
  success: {
    badge: "bg-success/12 text-success",
    dot: "bg-success",
  },
  warning: {
    badge: "bg-warning/12 text-warning",
    dot: "bg-warning",
  },
  destructive: {
    badge: "bg-destructive/12 text-destructive",
    dot: "bg-destructive",
  },
  muted: {
    badge: "bg-muted text-muted-foreground",
    dot: "bg-muted-foreground",
  },
}

function getAccountsHealthItem(
  data: AccountsHealthResponse | undefined,
  isPending: boolean,
  isError: boolean
): HealthItem {
  if (isPending) {
    return {
      label: "Accounts",
      detail: "Checking accounts service...",
      status: "Checking",
      tone: "muted",
    }
  }

  if (isError || !data) {
    return {
      label: "Accounts",
      detail: "Unable to reach accounts service",
      status: "Unavailable",
      tone: "destructive",
    }
  }

  if (data.status === "ok") {
    const latency = data.dependencies.postgres.latency_ms
    return {
      label: "Accounts",
      detail:
        latency !== undefined
          ? `${data.service} · Postgres ${latency} ms`
          : data.service,
      status: "Operational",
      tone: "success",
    }
  }

  return {
    label: "Accounts",
    detail: `${data.service} · Postgres degraded`,
    status: "Degraded",
    tone: "warning",
  }
}

function HealthPage() {
  const accountsHealth = useQuery(accountsHealthQueryOptions())
  const items: HealthItem[] = [
    ...STATIC_HEALTH_ITEMS,
    getAccountsHealthItem(
      accountsHealth.data,
      accountsHealth.isPending,
      accountsHealth.isError
    ),
  ]

  return (
    <section className="flex flex-col gap-6">
      <Heading
        eyebrow="System Status"
        description="Live operational overview for Living Worlds services."
      >
        Health
      </Heading>

      <div className="overflow-hidden rounded-2xl bg-card inset-ring inset-ring-border">
        <div className="divide-y divide-border">
          {items.map((item) => {
            const styles = TONE_CLASSES[item.tone]
            return (
              <div
                key={item.label}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div className="min-w-0">
                  <p className="type-headline text-foreground">{item.label}</p>
                  <p className="type-footnote text-muted-foreground">
                    {item.detail}
                  </p>
                </div>
                <div
                  className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1 type-footnote font-medium ${styles.badge}`}
                >
                  <span className={`size-1.5 rounded-full ${styles.dot}`} />
                  <span>{item.status}</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
