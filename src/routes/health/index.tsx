import { createFileRoute } from "@tanstack/react-router"

import { Heading } from "@/components/typography/heading"

export const Route = createFileRoute("/health/")({
  component: HealthPage,
})

const HEALTH_ITEMS = [
  {
    label: "Application",
    detail: "Living Worlds PWA",
    status: "Operational",
  },
  {
    label: "Runtime",
    detail: "Client router and local state",
    status: "Operational",
  },
] as const

function HealthPage() {
  return (
    <section className="flex flex-col gap-6">
      <Heading
        eyebrow="System Status"
        description="Live operational overview for the Living Worlds client."
      >
        Health
      </Heading>

      <div className="overflow-hidden rounded-2xl bg-card inset-ring inset-ring-border">
        <div className="divide-y divide-border">
          {HEALTH_ITEMS.map((item) => (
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
              <div className="flex shrink-0 items-center gap-2 rounded-full bg-success/12 px-3 py-1 type-footnote font-medium text-success">
                <span className="size-1.5 rounded-full bg-success" />
                <span>{item.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
