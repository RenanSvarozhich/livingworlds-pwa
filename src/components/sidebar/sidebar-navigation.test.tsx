import { QueryClientProvider } from "@tanstack/react-query"
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { AppSidebar } from "@/components/sidebar/app-sidebar"
import { NavUser } from "@/modules/accounts/oauth/nav-user"
import { SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { accountsUrl } from "@/modules/accounts/config"
import { getLoginUrl } from "@/modules/accounts/oauth/session"
import { createQueryClient } from "@/lib/query-client"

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
  const queryClient = createQueryClient()

  const rootRoute = createRootRoute({
    component: () => (
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <SidebarProvider>{ui}</SidebarProvider>
        </TooltipProvider>
      </QueryClientProvider>
    ),
  })
  const homeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => null,
  })
  const settingsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/accounts/settings",
    component: () => null,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([homeRoute, settingsRoute]),
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  })

  return {
    router,
    ...render(<RouterProvider router={router} />),
  }
}

/** A signed-in browser: the accounts session cookie yields an access token. */
function mockAuthenticatedFetch(avatarUrl: string | null = "/avatar.png") {
  const fetchMock = vi.fn(async (input: string | URL) => {
    const url = String(input)
    if (url.endsWith("/api/oauth/token/refresh")) {
      return new Response(
        JSON.stringify({
          access_token: "jwt-abc",
          token_type: "Bearer",
          expires_in: 900,
        }),
        { status: 200 }
      )
    }
    if (url.endsWith("/api/users/me")) {
      return new Response(
        JSON.stringify({
          id: "user-1",
          email: "ada@example.com",
          display_name: "Ada Lovelace",
          avatar_url: avatarUrl,
          roles: [],
          settings: { user_id: "user-1", birth_date: "1995-04-12" },
        }),
        { status: 200 }
      )
    }
    if (url.endsWith("/api/oauth/logout")) {
      return new Response(null, { status: 204 })
    }
    return new Response(null, { status: 404 })
  })
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

describe("Sidebar navigation components", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("renders AppSidebar with only branding and no navbar items", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 401 }))
    )

    const user = userEvent.setup()
    renderWithTestRouter(<AppSidebar />, "/")

    const brandLink = await screen.findByRole("link", {
      name: /Living Worlds/i,
    })
    expect(brandLink).toHaveAttribute("href", "/")
    await user.click(brandLink)

    expect(screen.queryByText("Workspace")).not.toBeInTheDocument()
    expect(screen.queryByText("System Health")).not.toBeInTheDocument()
    expect(screen.queryByText("Health")).not.toBeInTheDocument()
    expect(
      await screen.findByRole("button", {
        name: "Log in with Google",
      })
    ).toBeVisible()
  })

  it("shows loading skeleton while checking session and starts the sign-in when signed out", async () => {
    let resolveRefresh!: (value: Response) => void
    const pendingRefresh = new Promise<Response>((resolve) => {
      resolveRefresh = resolve
    })
    vi.stubGlobal(
      "fetch",
      vi.fn(() => pendingRefresh)
    )

    const assignMock = vi.fn()
    vi.stubGlobal("location", {
      origin: "https://preview.livingworlds.app",
      pathname: "/worlds",
      search: "",
      hash: "",
      assign: assignMock,
    })

    const user = userEvent.setup()
    renderWithTestRouter(<NavUser />, "/")

    expect(await screen.findByLabelText("Loading account")).toBeInTheDocument()

    resolveRefresh(new Response(null, { status: 401 }))

    const loginButton = await screen.findByRole("button", {
      name: "Log in with Google",
    })
    await user.click(loginButton)

    // Signing in returns to the page it started from.
    expect(assignMock).toHaveBeenCalledWith(
      getLoginUrl("https://preview.livingworlds.app", "/worlds")
    )
  })

  it("never shows user email, shows only settings and logout in dropdown, and logs out", async () => {
    const fetchMock = mockAuthenticatedFetch("/avatar.png")
    const user = userEvent.setup()

    const { router, unmount } = renderWithTestRouter(<NavUser />, "/", false)

    const trigger = await screen.findByRole("button", { name: /Ada Lovelace/i })
    expect(screen.queryByText("ada@example.com")).not.toBeInTheDocument()

    await user.click(trigger)

    const birthDateItem = await screen.findByRole("menuitem", {
      name: "Settings",
    })
    const logoutItem = screen.getByRole("menuitem", { name: "Log out" })
    expect(screen.getAllByRole("menuitem")).toHaveLength(2)
    expect(screen.getByRole("separator")).toBeInTheDocument()
    expect(birthDateItem).toHaveClass("cursor-pointer")
    expect(birthDateItem).toHaveAttribute("href", "/accounts/settings")
    expect(screen.queryByText("ada@example.com")).not.toBeInTheDocument()

    await user.click(birthDateItem)
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/accounts/settings")
    })

    await user.click(trigger)
    await user.click(await screen.findByRole("menuitem", { name: "Log out" }))

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Log in with Google" })
      ).toBeInTheDocument()
    })
    expect(logoutItem).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      `${accountsUrl}/api/oauth/logout`,
      expect.objectContaining({ method: "POST", credentials: "include" })
    )

    unmount()

    // Mobile without avatar
    mockAuthenticatedFetch(null)
    renderWithTestRouter(<NavUser />, "/", true)

    const mobileTrigger = await screen.findByRole("button", {
      name: /Ada Lovelace/i,
    })
    await user.click(mobileTrigger)
    expect(
      await screen.findByRole("menuitem", { name: "Settings" })
    ).toBeInTheDocument()
  })
})
