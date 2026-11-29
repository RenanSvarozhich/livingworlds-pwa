import {
  RouterProvider,
  createMemoryHistory,
  createRouter,
} from "@tanstack/react-router"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { router as appRouter } from "@/router"
import { routeTree } from "@/router/route-tree.gen"

function renderRoute(initialPath: string) {
  const testRouter = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  })

  return {
    router: testRouter,
    ...render(<RouterProvider router={testRouter} />),
  }
}

describe("Application routes and AppLayout", () => {
  beforeEach(() => {
    vi.spyOn(window, "matchMedia").mockReturnValue({
      matches: false,
      media: "(max-width: 767px)",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList)
  })

  it("exports configured application router", () => {
    expect(appRouter.options.defaultPreload).toBe("intent")
  })

  it("renders the home page / with Living Worlds heading and no breadcrumb", async () => {
    renderRoute("/")

    expect(
      await screen.findByRole("heading", { level: 1, name: "Living Worlds" })
    ).toBeInTheDocument()
    expect(screen.queryByLabelText("breadcrumb")).not.toBeInTheDocument()
  })

  it("renders the /health page with Health heading, operational items, and breadcrumb", async () => {
    renderRoute("/health")

    expect(
      await screen.findByRole("heading", { level: 1, name: "Health" })
    ).toBeInTheDocument()
    expect(screen.getByText("Application")).toBeInTheDocument()
    expect(screen.getByText("Runtime")).toBeInTheDocument()
    expect(screen.getAllByText("Operational")).toHaveLength(2)
    expect(screen.getByLabelText("breadcrumb")).toBeInTheDocument()
  })

  it("renders not-found fallback on unknown routes and navigates back home", async () => {
    const user = userEvent.setup()
    renderRoute("/unknown-route")

    expect(
      await screen.findByRole("heading", { level: 1, name: "Page Not Found" })
    ).toBeInTheDocument()
    expect(screen.getByText("Page")).toBeInTheDocument()

    await user.click(
      screen.getByRole("button", { name: "Back to Living Worlds" })
    )
    expect(
      await screen.findByRole("heading", { level: 1, name: "Living Worlds" })
    ).toBeInTheDocument()
  })
})
