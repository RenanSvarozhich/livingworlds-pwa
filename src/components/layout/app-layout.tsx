import * as React from "react"

import { CornerTab } from "@/components/layout/corner-tab"
import {
  BreadcrumbProvider,
  BreadcrumbSlot,
} from "@/components/layout/page-breadcrumb"
import { AppSidebar } from "@/components/sidebar/app-sidebar"
import { LoginErrorNotice } from "@/modules/accounts/oauth/login-error-notice"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delay={300}>
      <SidebarProvider>
        <BreadcrumbProvider>
          <AppSidebar />
          <SidebarInset>
            <CornerTab>
              <SidebarTrigger className="size-7 after:-inset-2 after:-right-1 after:-left-3 hover:bg-sidebar-accent" />
            </CornerTab>
            <header className="mb-3 flex h-9 shrink-0 items-center ps-4 pe-36 md:mb-3.5">
              <BreadcrumbSlot />
            </header>
            <div
              id="content"
              tabIndex={-1}
              className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 pb-8 outline-none md:px-8"
            >
              <LoginErrorNotice />
              {children}
            </div>
          </SidebarInset>
        </BreadcrumbProvider>
      </SidebarProvider>
    </TooltipProvider>
  )
}
