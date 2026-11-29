import { ChevronsUpDownIcon, LogOutIcon, SettingsIcon } from "lucide-react"

import { Link } from "@/components/link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/modules/accounts/oauth/use-auth"

/**
 * The avatar of nobody in particular, as Apple draws it for a signed-out account: a white
 * head and shoulders on a system-gray disc. Sized like the signed-in avatar, so the row
 * does not shift when the session loads.
 */
function AccountPlaceholder() {
  return (
    <span
      aria-hidden
      className="size-9 shrink-0 overflow-hidden rounded-full bg-linear-to-b from-chart-2 to-chart-3"
    >
      <svg viewBox="0 0 36 36" className="size-full! fill-white/90">
        <circle cx="18" cy="14" r="6.5" />
        <path d="M4.5 37c0-7.5 6-12.5 13.5-12.5S31.5 29.5 31.5 37Z" />
      </svg>
    </span>
  )
}

export function NavUser() {
  const { isMobile, setOpenMobile } = useSidebar()
  const { user, isLoading, login, logoutMutation } = useAuth()

  if (isLoading) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <div
            aria-label="Loading account"
            className="flex h-14 items-center gap-3 px-3"
          >
            <Skeleton className="size-9 shrink-0 rounded-full" />
            <Skeleton className="h-4 flex-1 rounded-md" />
          </div>
        </SidebarMenuItem>
      </SidebarMenu>
    )
  }

  if (!user) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" onClick={login}>
            <AccountPlaceholder />
            <span className="grid min-w-0 flex-1">
              <span className="truncate text-[0.9375rem] leading-5 font-semibold text-link">
                Log in
              </span>
              <span className="truncate type-footnote text-muted-foreground">
                with Google
              </span>
            </span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    )
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="aria-expanded:bg-sidebar-accent aria-expanded:text-sidebar-accent-foreground"
              />
            }
          >
            <Avatar className="size-9 rounded-full">
              {user.avatarUrl ? (
                <AvatarImage src={user.avatarUrl} alt={user.displayName} />
              ) : null}
              <AvatarFallback className="bg-secondary text-xs font-medium text-sidebar-foreground">
                {user.initials}
              </AvatarFallback>
            </Avatar>
            {/* Long names take a second line before they are cut. */}
            <span className="line-clamp-2 min-w-0 flex-1 text-left text-[0.9375rem] leading-[1.2] font-semibold text-balance wrap-anywhere text-sidebar-foreground">
              {user.displayName}
            </span>
            <ChevronsUpDownIcon className="ml-auto !size-4 !text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="min-w-56 rounded-xl border-white/10 bg-popover/90 backdrop-blur-2xl"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={6}
          >
            <DropdownMenuItem
              render={
                <Link
                  to="/accounts/settings"
                  onClick={() => setOpenMobile(false)}
                />
              }
            >
              <SettingsIcon />
              <span>Settings</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              disabled={logoutMutation.isPending}
              onClick={() => logoutMutation.mutate()}
            >
              <LogOutIcon />
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
