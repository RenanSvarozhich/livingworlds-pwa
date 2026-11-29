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

import { LoginErrorNotice } from "@/modules/accounts/oauth/login-error-notice"
import { getLoginUrl } from "@/modules/accounts/oauth/session"

function renderAt(entry: string) {
  const rootRoute = createRootRoute({ component: LoginErrorNotice })
  const pageRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/worlds",
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([pageRoute]),
    history: createMemoryHistory({ initialEntries: [entry] }),
  })
  return { router, ...render(<RouterProvider router={router} />) }
}

describe("LoginErrorNotice", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("says why the sign-in did not complete, whatever reason the accounts server gives", async () => {
    for (const [reason, message] of [
      ["cancelled", "Sign-in was cancelled."],
      ["expired", "That sign-in took too long or was already used."],
      [
        "not_allowed",
        "That Google account can't be used to sign in. Check that its email address is verified.",
      ],
      ["failed", "Sign-in could not be completed."],
      ["something_new", "Sign-in could not be completed."],
    ]) {
      const view = renderAt(`/worlds?login_error=${reason}`)
      expect(await screen.findByRole("alert")).toHaveTextContent(message)
      view.unmount()
    }
  })

  it("takes the reason out of the address, keeping the rest, and still shows it", async () => {
    const { router } = renderAt("/worlds?tab=map&login_error=cancelled#lakes")

    expect(await screen.findByRole("alert")).toBeInTheDocument()
    await waitFor(() => {
      expect(router.state.location.href).toBe("/worlds?tab=map#lakes")
    })
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Sign-in was cancelled."
    )

    // With nothing else in the query, no stray `?` is left behind.
    const bare = renderAt("/worlds?login_error=failed")
    await waitFor(() => {
      expect(bare.router.state.location.href).toBe("/worlds")
    })
  })

  it("offers to try again from the same page, and can be dismissed", async () => {
    const assign = vi.fn()
    vi.stubGlobal("location", {
      origin: "https://app.example",
      pathname: "/worlds",
      search: "",
      hash: "",
      assign,
    })
    const user = userEvent.setup()
    renderAt("/worlds?login_error=cancelled")

    await user.click(await screen.findByRole("button", { name: "Try again" }))
    expect(assign).toHaveBeenCalledWith(
      getLoginUrl("https://app.example", "/worlds")
    )

    await user.click(screen.getByRole("button", { name: "Dismiss" }))
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("stays out of the way when the sign-in did not fail", async () => {
    const { router, container } = renderAt("/worlds?tab=map")

    await waitFor(() => {
      expect(router.state.status).toBe("idle")
    })
    expect(container).toBeEmptyDOMElement()
    expect(router.state.location.href).toBe("/worlds?tab=map")
  })
})
