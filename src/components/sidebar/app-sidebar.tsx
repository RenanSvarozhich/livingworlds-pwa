import * as React from "react"
import { Link } from "@tanstack/react-router"
import { ActivityIcon, CompassIcon } from "lucide-react"

import { NavMain, type NavMainItem } from "@/components/sidebar/nav-main"
import {
  NavSecondary,
  type NavSecondaryItem,
} from "@/components/sidebar/nav-secondary"
import { NavUser, type NavUserProfile } from "@/components/sidebar/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar"

const navigation: {
  user: NavUserProfile
  main: NavMainItem[]
  secondary: NavSecondaryItem[]
} = {
  user: {
    name: "Living Worlds",
    email: "Narrative Reality",
    initials: "LW",
  },
  main: [
    {
      title: "Living Worlds",
      to: "/",
      icon: <CompassIcon />,
    },
    {
      title: "Health",
      to: "/health",
      icon: <ActivityIcon />,
    },
  ],
  secondary: [
    {
      title: "System Health",
      to: "/health",
      icon: <ActivityIcon />,
    },
  ],
}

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
          <span className="truncate text-[1.5625rem] font-semibold tracking-[-0.03em] text-foreground">
            <span className="text-muted-foreground">Living</span> Worlds
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent role="navigation" aria-label="Sections">
        <NavMain label="Workspace" items={navigation.main} />
        <NavSecondary items={navigation.secondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={navigation.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
