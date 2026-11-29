import { Outlet, createRootRoute } from "@tanstack/react-router"

import { AppLayout } from "@/components/layout/app-layout"
import { Link } from "@/components/link"
import { Heading } from "@/components/typography/heading"
import { Button } from "@/components/ui/button"

function RootComponent() {
  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  )
}

function NotFoundComponent() {
  return (
    <section className="flex flex-col gap-6">
      <Heading
        eyebrow="404"
        description="The page you requested could not be found."
      >
        Page Not Found
      </Heading>
      <div>
        <Button
          variant="secondary"
          nativeButton={false}
          render={<Link to="/" />}
        >
          Back to Living Worlds
        </Button>
      </div>
    </section>
  )
}

export const Route = createRootRoute({
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
})
