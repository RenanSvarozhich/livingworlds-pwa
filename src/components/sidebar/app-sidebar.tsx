import * as React from "react"

import { Link } from "@/components/link"
import { NavUser } from "@/modules/accounts/oauth/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { setOpenMobile } = useSidebar()

  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <Link
          to="/"
          onClick={() => setOpenMobile(false)}
          className="flex h-15.5 items-center gap-2 rounded-xl px-3 ring-sidebar-ring outline-hidden transition-opacity focus-visible:ring-2 active:opacity-60"
        >
          <img src="/favicon.svg" alt="" className="size-7 shrink-0" />
          <span className="truncate text-[1.5625rem] font-semibold tracking-[-0.03em] text-sidebar-foreground">
            <span className="text-muted-foreground">Living</span> Worlds
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent />
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  )
}
