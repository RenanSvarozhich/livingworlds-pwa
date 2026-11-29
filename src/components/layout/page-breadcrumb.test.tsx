import { useState } from "react"
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import {
  BreadcrumbProvider,
  BreadcrumbSlot,
  PageBreadcrumb,
  type PageBreadcrumbItem,
} from "@/components/layout/page-breadcrumb"

function renderWithRouter(ui: React.ReactNode) {
  const rootRoute = createRootRoute({
    component: () => ui,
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
  const router = createRouter({
    routeTree: rootRoute.addChildren([homeRoute, healthRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  })
  return render(<RouterProvider router={router} />)
}

describe("PageBreadcrumb", () => {
  it("supports dynamic labels, multi-level trails, non-link ancestors, and clears on unmount", async () => {
    const user = userEvent.setup()

    function Harness() {
      const [items, setItems] = useState<readonly PageBreadcrumbItem[]>([
        { label: "Loading..." },
      ])
      const [visible, setVisible] = useState(true)
      const [tick, setTick] = useState(0)

      return (
        <BreadcrumbProvider>
          <BreadcrumbSlot />
          {visible ? <PageBreadcrumb items={items} /> : null}
          <button
            type="button"
            onClick={() =>
              setItems([
                { label: "Health", to: "/health" },
                { label: "Region" },
                { label: "Eldoria" },
              ])
            }
          >
            Rename
          </button>
          <button
            type="button"
            onClick={() => setItems([{ label: "Loading..." }])}
          >
            Same
          </button>
          <button
            type="button"
            onClick={() =>
              setItems([
                { label: "Region" },
                { label: "Health", to: "/health" },
              ])
            }
          >
            Parent
          </button>
          <button type="button" onClick={() => setTick((n) => n + 1)}>
            Rerender {tick}
          </button>
          <button type="button" onClick={() => setVisible(false)}>
            Hide
          </button>
        </BreadcrumbProvider>
      )
    }

    renderWithRouter(<Harness />)

    expect(await screen.findByLabelText("breadcrumb")).toBeInTheDocument()
    expect(screen.getByText("Loading...")).toBeInTheDocument()

    // Setting an equivalent array keeps state stable.
    await user.click(screen.getByRole("button", { name: "Same" }))
    await user.click(screen.getByRole("button", { name: /Rerender/i }))
    expect(screen.getByText("Loading...")).toBeInTheDocument()

    // Dynamic update with linked and unlinked ancestors, shown as declared: no Home.
    await user.click(screen.getByRole("button", { name: "Rename" }))
    const breadcrumb = screen.getByLabelText("breadcrumb")
    expect(breadcrumb).toHaveTextContent(/^HealthRegionEldoria$/)
    expect(screen.getAllByRole("link")).toHaveLength(1)
    expect(screen.getByRole("link", { name: "Health" })).toHaveAttribute(
      "href",
      "/health"
    )
    expect(
      breadcrumb.querySelectorAll('[data-slot="breadcrumb-separator"]')
    ).toHaveLength(2)

    // The nearest ancestor, when it has a page, is the back link on small screens.
    await user.click(screen.getByRole("button", { name: "Parent" }))
    const parent = screen.getByRole("link", { name: "Health" })
    expect(parent.querySelector("svg")).not.toBeNull()
    expect(parent.closest("li")).not.toHaveClass("max-md:hidden")
    expect(screen.getByText("Region").closest("li")).toHaveClass(
      "max-md:hidden"
    )

    // Unmounting clears the breadcrumb slot.
    await user.click(screen.getByRole("button", { name: "Hide" }))
    expect(screen.queryByLabelText("breadcrumb")).not.toBeInTheDocument()
  })

  it("renders safely without a BreadcrumbProvider", () => {
    const { container } = render(
      <>
        <BreadcrumbSlot />
        <PageBreadcrumb items={[{ label: "Orphan" }]} />
      </>
    )
    expect(container).toBeEmptyDOMElement()
  })
})
