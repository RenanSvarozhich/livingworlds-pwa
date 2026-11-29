import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { Link } from "@/components/link"

function renderLinks(ui: React.ReactNode, initialPath = "/") {
  const rootRoute = createRootRoute({
    component: () => ui,
  })
  const homeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => null,
  })
  const targetRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/health",
    component: () => null,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([homeRoute, targetRoute]),
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  })

  return {
    router,
    ...render(<RouterProvider router={router} />),
  }
}

describe("Link (press-activated internal link)", () => {
  it("navigates immediately on primary mouse pointerDown and suppresses the release click", async () => {
    const onClick = vi.fn()
    const { router } = renderLinks(
      <Link to="/health" target="_self" onClick={onClick}>
        Go Health
      </Link>
    )

    const link = await screen.findByRole("link", { name: "Go Health" })

    fireEvent.pointerDown(link, { pointerType: "mouse", button: 0 })
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/health")
    })
    expect(onClick).toHaveBeenCalledTimes(1)

    // The click is a mouse click like any other, not a bare `.click()`, which menus and
    // dialogs read as a keyboard activation (and answer with a visible focus ring).
    const click = (onClick.mock.calls[0][0] as React.MouseEvent).nativeEvent
    expect(click).toMatchObject({ pointerType: "mouse", detail: 1, button: 0 })

    // Subsequent mouse release click must be suppressed so it doesn't fire twice.
    fireEvent.click(link, { button: 0 })
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it("clears click suppression after pointerup without click (drag off) so later clicks still work", async () => {
    const onClick = vi.fn()
    renderLinks(
      <Link to="/health" onClick={onClick}>
        Drag Off
      </Link>
    )

    const link = await screen.findByRole("link", { name: "Drag Off" })

    // Press twice without releasing to exercise existing AbortController cleanup, then release off-element.
    fireEvent.pointerDown(link, { pointerType: "mouse", button: 0 })
    fireEvent.pointerDown(link, { pointerType: "mouse", button: 0 })
    expect(onClick).toHaveBeenCalledTimes(2)

    fireEvent.pointerUp(window)
    await new Promise((resolve) => window.setTimeout(resolve, 10))

    fireEvent.click(link)
    expect(onClick).toHaveBeenCalledTimes(3)
  })

  it("does not navigate on touch pointerDown and still navigates on tap click (mobile safe)", async () => {
    const onClick = vi.fn()
    const { router } = renderLinks(
      <Link to="/health" onClick={onClick}>
        Mobile Link
      </Link>
    )

    const link = await screen.findByRole("link", { name: "Mobile Link" })

    fireEvent.pointerDown(link, { pointerType: "touch", button: 0 })
    expect(router.state.location.pathname).toBe("/")
    expect(onClick).not.toHaveBeenCalled()

    fireEvent.click(link)
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/health")
    })
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it("ignores non-primary mouse buttons, modifier keys, defaultPrevented, disabled, and external targets", async () => {
    const onClick = vi.fn()
    const { router } = renderLinks(
      <div>
        <Link to="/health" onClick={onClick}>
          Normal
        </Link>
        <Link
          to="/health"
          onPointerDown={(event) => event.preventDefault()}
          onClick={onClick}
        >
          Prevented
        </Link>
        <Link to="/health" disabled onClick={onClick}>
          Disabled
        </Link>
        <Link to="/health" target="_blank" onClick={onClick}>
          New Tab
        </Link>
      </div>
    )

    const normal = await screen.findByRole("link", { name: "Normal" })
    fireEvent.pointerDown(normal, { pointerType: "mouse", button: 2 })
    fireEvent.pointerDown(normal, {
      pointerType: "mouse",
      button: 0,
      metaKey: true,
    })
    fireEvent.pointerDown(normal, {
      pointerType: "mouse",
      button: 0,
      ctrlKey: true,
    })
    fireEvent.pointerDown(normal, {
      pointerType: "mouse",
      button: 0,
      altKey: true,
    })
    fireEvent.pointerDown(normal, {
      pointerType: "mouse",
      button: 0,
      shiftKey: true,
    })

    const prevented = screen.getByRole("link", { name: "Prevented" })
    fireEvent.pointerDown(prevented, { pointerType: "mouse", button: 0 })

    const disabled = screen.getByText("Disabled")
    fireEvent.pointerDown(disabled, { pointerType: "mouse", button: 0 })

    const newTab = screen.getByRole("link", { name: "New Tab" })
    fireEvent.pointerDown(newTab, { pointerType: "mouse", button: 0 })

    expect(router.state.location.pathname).toBe("/")
    expect(onClick).not.toHaveBeenCalled()
  })
})
