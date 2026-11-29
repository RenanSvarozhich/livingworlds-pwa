import * as React from "react"
import { Link, useRouterState } from "@tanstack/react-router"
import { ChevronLeftIcon } from "lucide-react"

import { CornerTab } from "@/components/layout/corner-tab"
import { AppSidebar } from "@/components/sidebar/app-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"

const ROUTE_TITLES: Record<string, string> = {
  "/": "Overview",
  "/health": "Health",
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  const currentLabel = ROUTE_TITLES[pathname] ?? "Page"
  const isHome = pathname === "/"

  return (
    <TooltipProvider delay={300}>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <CornerTab>
            <SidebarTrigger className="size-7 after:-inset-2 after:-right-1 after:-left-3 hover:bg-sidebar-accent" />
          </CornerTab>
          <header className="mb-3 flex h-9 shrink-0 items-center ps-4 pe-36 md:mb-3.5">
            {!isHome ? (
              <Breadcrumb className="min-w-0">
                <BreadcrumbList className="flex-nowrap gap-1 type-subheadline sm:gap-1 md:text-sm">
                  <BreadcrumbItem className="min-w-0 shrink-0">
                    <BreadcrumbLink
                      render={<Link to="/" />}
                      className="relative flex min-w-0 items-center rounded-sm focus-ring max-md:-ms-1.5 max-md:text-link max-md:after:absolute max-md:after:-inset-x-2 max-md:after:-inset-y-3 max-md:hover:text-link"
                    >
                      <ChevronLeftIcon
                        aria-hidden
                        className="size-5 shrink-0 md:hidden"
                      />
                      <span className="truncate">Living Worlds</span>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="text-muted-foreground/60 max-md:hidden [&>svg]:size-3" />
                  <BreadcrumbItem className="min-w-0 max-md:hidden">
                    <BreadcrumbPage className="truncate text-foreground">
                      {currentLabel}
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            ) : null}
          </header>
          <div
            id="content"
            tabIndex={-1}
            className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 pb-8 outline-none md:px-8"
          >
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
