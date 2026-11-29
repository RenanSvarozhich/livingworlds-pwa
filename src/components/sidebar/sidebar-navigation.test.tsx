import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { ActivityIcon, CompassIcon } from "lucide-react"
import { describe, expect, it, vi } from "vitest"

import { AppSidebar } from "@/components/sidebar/app-sidebar"
import { NavMain, type NavMainItem } from "@/components/sidebar/nav-main"
import {
  NavSecondary,
  type NavSecondaryItem,
} from "@/components/sidebar/nav-secondary"
import { NavUser } from "@/components/sidebar/nav-user"
import { SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"

function mockMobile(isMobile: boolean) {
  vi.spyOn(window, "matchMedia").mockReturnValue({
    matches: isMobile,
    media: "(max-width: 767px)",
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  } as unknown as MediaQueryList)
}

function renderWithTestRouter(
  ui: React.ReactNode,
  initialPath = "/",
  isMobile = false
) {
  mockMobile(isMobile)

  const rootRoute = createRootRoute({
    component: () => (
      <TooltipProvider>
        <SidebarProvider>{ui}</SidebarProvider>
      </TooltipProvider>
    ),
  })
  const homeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => null,
  })
  const healthRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/health",
    component: () => null,
  })
  const healthDetailRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/health/details",
    component: () => null,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      homeRoute,
      healthRoute,
      healthDetailRoute,
    ]),
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  })

  return {
    router,
    ...render(<RouterProvider router={router} />),
  }
}

describe("Sidebar navigation components", () => {
  it("renders AppSidebar branding and handles brand click", async () => {
    const user = userEvent.setup()
    renderWithTestRouter(<AppSidebar />, "/")

    const [brandLink] = await screen.findAllByRole("link", {
      name: /Living Worlds/i,
    })
    expect(brandLink).toHaveAttribute("href", "/")
    await user.click(brandLink)

    expect(screen.getByText("Workspace")).toBeInTheDocument()
    expect(screen.getByText("System Health")).toBeInTheDocument()
  })

  it("renders NavMain direct and collapsible items across routes", async () => {
    const user = userEvent.setup()
    const items: NavMainItem[] = [
      {
        title: "Home",
        to: "/",
        icon: <CompassIcon />,
      },
      {
        title: "Health Group",
        to: "/health",
        icon: <ActivityIcon />,
        items: [
          { title: "Overview", to: "/" },
          { title: "Status", to: "/health" },
        ],
      },
    ]

    renderWithTestRouter(<NavMain items={items} />, "/health/details")

    expect(await screen.findByText("Platform")).toBeInTheDocument()

    const homeLink = screen.getByRole("link", { name: "Home" })
    await user.click(homeLink)

    const toggleButton = screen.getByRole("button", { name: "Toggle" })
    await user.click(toggleButton)
    await user.click(toggleButton)

    const statusSubLink = screen.getByRole("link", { name: "Status" })
    await user.click(statusSubLink)
    expect(statusSubLink).toHaveAttribute("data-active")
  })

  it("renders NavSecondary items for root and sub-paths", async () => {
    const user = userEvent.setup()
    const items: NavSecondaryItem[] = [
      { title: "Home Link", to: "/", icon: <CompassIcon /> },
      { title: "Health Link", to: "/health", icon: <ActivityIcon /> },
    ]

    renderWithTestRouter(<NavSecondary items={items} />, "/health/details")

    const healthLink = await screen.findByRole("link", { name: "Health Link" })
    expect(healthLink).toHaveAttribute("data-active")

    const homeLink = screen.getByRole("link", { name: "Home Link" })
    expect(homeLink).not.toHaveAttribute("data-active")
    await user.click(homeLink)
    expect(homeLink).toHaveAttribute("data-active")
  })

  it("renders NavUser with and without avatar on desktop and mobile", async () => {
    const user = userEvent.setup()

    const { unmount } = renderWithTestRouter(
      <NavUser
        user={{
          name: "Ada Lovelace",
          email: "ada@example.com",
          avatar: "/avatar.png",
          initials: "AL",
        }}
      />,
      "/",
      false
    )

    const trigger = await screen.findByRole("button", { name: /Ada Lovelace/i })
    await user.click(trigger)
    expect(await screen.findByText("Account")).toBeInTheDocument()
    expect(screen.getByText("Notifications")).toBeInTheDocument()
    expect(screen.getByText("Preferences")).toBeInTheDocument()

    unmount()

    renderWithTestRouter(
      <NavUser
        user={{
          name: "Living Worlds",
          email: "Narrative Reality",
          initials: "LW",
        }}
      />,
      "/",
      true
    )

    const mobileTrigger = await screen.findByRole("button", {
      name: /Living Worlds/i,
    })
    await user.click(mobileTrigger)
    expect(await screen.findByText("Account")).toBeInTheDocument()
  })
})
