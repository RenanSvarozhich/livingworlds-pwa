import { QueryClientProvider } from "@tanstack/react-query"
import {
  RouterProvider,
  createMemoryHistory,
  createRouter,
} from "@tanstack/react-router"
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { createQueryClient } from "@/lib/query-client"
import { router as appRouter } from "@/router"
import { routeTree } from "@/router/route-tree.gen"

function renderRoute(initialPath: string) {
  const queryClient = createQueryClient()
  const testRouter = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  })

  return {
    router: testRouter,
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={testRouter} />
      </QueryClientProvider>
    ),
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

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = String(input)
        if (url.endsWith("/api/health")) {
          return new Response(
            JSON.stringify({
              status: "ok",
              service: "livingworlds-accounts",
              timestamp: "2026-11-29T00:00:00Z",
              dependencies: {
                postgres: { status: "ok", latency_ms: 3 },
              },
            }),
            { status: 200 }
          )
        }
        return new Response(null, { status: 401 })
      })
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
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

  it("renders /health with Accounts health check across checking, operational, degraded, and unavailable states", async () => {
    let resolveHealth!: (response: Response) => void
    const pendingHealth = new Promise<Response>((resolve) => {
      resolveHealth = resolve
    })
    vi.stubGlobal(
      "fetch",
      vi.fn((input: string | URL) => {
        if (String(input).endsWith("/api/health")) {
          return pendingHealth
        }
        return Promise.resolve(new Response(null, { status: 401 }))
      })
    )

    const { unmount } = renderRoute("/health")

    expect(
      await screen.findByRole("heading", { level: 1, name: "Health" })
    ).toBeInTheDocument()
    expect(screen.getByText("Checking")).toBeInTheDocument()
    expect(screen.queryByLabelText("breadcrumb")).not.toBeInTheDocument()

    resolveHealth(
      new Response(
        JSON.stringify({
          status: "ok",
          service: "livingworlds-accounts",
          timestamp: "2026-11-29T00:00:00Z",
          dependencies: { postgres: { status: "ok", latency_ms: 7 } },
        }),
        { status: 200 }
      )
    )

    expect(
      await screen.findByText("livingworlds-accounts · Postgres 7 ms")
    ).toBeInTheDocument()
    expect(screen.getAllByText("Operational")).toHaveLength(3)
    unmount()

    // Operational without latency_ms
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        if (String(input).endsWith("/api/health")) {
          return new Response(
            JSON.stringify({
              status: "ok",
              service: "livingworlds-accounts",
              timestamp: "2026-11-29T00:00:00Z",
              dependencies: { postgres: { status: "ok" } },
            }),
            { status: 200 }
          )
        }
        return new Response(null, { status: 401 })
      })
    )
    const okNoLatency = renderRoute("/health")
    expect(await screen.findByText("livingworlds-accounts")).toBeInTheDocument()
    okNoLatency.unmount()

    // Degraded (503)
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        if (String(input).endsWith("/api/health")) {
          return new Response(
            JSON.stringify({
              status: "degraded",
              service: "livingworlds-accounts",
              timestamp: "2026-11-29T00:00:00Z",
              dependencies: { postgres: { status: "degraded" } },
            }),
            { status: 503 }
          )
        }
        return new Response(null, { status: 401 })
      })
    )
    const degraded = renderRoute("/health")
    expect(await screen.findByText("Degraded")).toBeInTheDocument()
    expect(
      screen.getByText("livingworlds-accounts · Postgres degraded")
    ).toBeInTheDocument()
    degraded.unmount()

    // Unavailable (network error)
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        if (String(input).endsWith("/api/health")) {
          throw new Error("network down")
        }
        return new Response(null, { status: 401 })
      })
    )
    renderRoute("/health")
    expect(await screen.findByText("Unavailable")).toBeInTheDocument()
    expect(
      screen.getByText("Unable to reach accounts service")
    ).toBeInTheDocument()
  })

  it("renders /accounts/settings across loading, unauthenticated, save, clear, and error states", async () => {
    // Loading -> unauthenticated
    let resolveSession!: (response: Response) => void
    const pendingSession = new Promise<Response>((resolve) => {
      resolveSession = resolve
    })
    vi.stubGlobal(
      "fetch",
      vi.fn(() => pendingSession)
    )

    const unauth = renderRoute("/accounts/settings")
    expect(await screen.findByLabelText("Loading settings")).toBeInTheDocument()
    resolveSession(new Response(null, { status: 401 }))
    expect(
      await screen.findByText("Log in to view or update your settings.")
    ).toBeInTheDocument()
    unauth.unmount()

    // Authenticated save, clear, and error
    let patchCount = 0
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL, init?: RequestInit) => {
        const url = String(input)
        if (url.endsWith("/api/oauth/token/refresh")) {
          return new Response(
            JSON.stringify({
              access_token: "jwt-settings",
              token_type: "Bearer",
              expires_in: 900,
            }),
            { status: 200 }
          )
        }
        if (url.endsWith("/api/users/me")) {
          return new Response(
            JSON.stringify({
              id: "u1",
              email: "never@example.com",
              display_name: "Ada",
              avatar_url: null,
              roles: [],
              settings: { user_id: "u1", birth_date: null },
            }),
            { status: 200 }
          )
        }
        if (
          url.endsWith("/api/users/me/settings") &&
          init?.method === "PATCH"
        ) {
          patchCount += 1
          const body = JSON.parse(String(init.body)) as {
            birth_date: string | null
          }
          if (patchCount === 2) {
            return new Response(
              JSON.stringify({
                error: {
                  code: "invalid_birth_date",
                  message: "Invalid birth date",
                },
              }),
              { status: 400 }
            )
          }
          return new Response(
            JSON.stringify({ user_id: "u1", birth_date: body.birth_date }),
            { status: 200 }
          )
        }
        return new Response(null, { status: 404 })
      })
    )

    const user = userEvent.setup()
    renderRoute("/accounts/settings")

    const input = await screen.findByLabelText("Birth date")
    expect(
      screen.getByRole("heading", { level: 1, name: "Settings" })
    ).toBeInTheDocument()
    // Neither Home nor the page itself: only "Accounts", which has no page to link to.
    const breadcrumb = screen.getByLabelText("breadcrumb")
    expect(breadcrumb).toHaveTextContent(/^Accounts$/)
    expect(breadcrumb.querySelector("a")).toBeNull()
    expect(input).toHaveValue("")
    expect(screen.queryByText("never@example.com")).not.toBeInTheDocument()

    const saveButton = screen.getByRole("button", { name: "Save" })
    expect(saveButton).toBeDisabled()

    fireEvent.change(input, { target: { value: "1995-04-12" } })
    expect(saveButton).toBeEnabled()
    await user.click(saveButton)

    expect(await screen.findByText("Birth date saved.")).toBeInTheDocument()

    // Clear and submit (returns error on 2nd PATCH)
    await user.click(screen.getByRole("button", { name: "Clear" }))
    expect(input).toHaveValue("")
    await user.click(screen.getByRole("button", { name: "Save" }))
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid birth date"
    )
  })

  it("sends the retired /auth/callback address home before rendering anything", async () => {
    const { router } = renderRoute("/auth/callback")

    expect(
      await screen.findByRole("heading", { level: 1, name: "Living Worlds" })
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/")
    expect(
      screen.queryByRole("heading", { name: "Page Not Found" })
    ).not.toBeInTheDocument()
  })

  it("asks for consent on /oauth/consent and sends the user back to the app with the decision", async () => {
    const assign = vi.fn()
    vi.stubGlobal("location", { ...window.location, assign })
    let resolvePending!: (response: Response) => void
    const decisions: string[] = []
    vi.stubGlobal(
      "fetch",
      vi.fn((input: string | URL, init?: RequestInit) => {
        const url = String(input)
        if (url.includes("/api/oauth/authorize/pending?request_id=req-1")) {
          return new Promise<Response>((resolve) => {
            resolvePending = resolve
          })
        }
        if (url.endsWith("/api/oauth/authorize/decision")) {
          const { decision } = JSON.parse(String(init?.body)) as {
            decision: string
          }
          decisions.push(decision)
          if (decisions.length === 1) {
            return Promise.resolve(
              new Response(
                JSON.stringify({
                  error: { message: "Authorization request expired" },
                }),
                { status: 400 }
              )
            )
          }
          return Promise.resolve(
            new Response(
              JSON.stringify({
                redirect_url: `http://localhost:8080/cb?${decision}=1`,
              }),
              { status: 200 }
            )
          )
        }
        return Promise.resolve(new Response(null, { status: 401 }))
      })
    )

    const user = userEvent.setup()
    renderRoute("/oauth/consent?request_id=req-1")
    expect(
      await screen.findByLabelText("Loading authorization request")
    ).toBeInTheDocument()
    resolvePending(
      new Response(
        JSON.stringify({
          request_id: "req-1",
          client_id: "http://localhost:8080",
          client_name: "Local app (localhost:8080)",
          redirect_uri: "http://localhost:8080/cb",
          scopes: ["openid", "profile", "custom"],
          resource: "https://worlds.example",
          expires_at: "2026-11-29T00:10:00Z",
        }),
        { status: 200 }
      )
    )

    expect(
      await screen.findByText("Local app (localhost:8080)")
    ).toBeInTheDocument()
    expect(screen.getByText("http://localhost:8080")).toBeInTheDocument()
    expect(screen.getByText("https://worlds.example")).toBeInTheDocument()
    expect(
      screen.getByText("Read your display name and avatar")
    ).toBeInTheDocument()
    expect(screen.getByText("custom")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Approve" }))
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Authorization request expired"
    )
    expect(assign).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Deny" }))
    await vi.waitFor(() => {
      expect(assign).toHaveBeenCalledWith("http://localhost:8080/cb?deny=1")
    })
    expect(decisions).toEqual(["approve", "deny"])
  })

  it("explains on /oauth/consent when there is no request to decide", async () => {
    const missing = renderRoute("/oauth/consent")
    expect(
      await screen.findByText("Missing authorization request.")
    ).toBeInTheDocument()
    missing.unmount()

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = String(input)
        if (url.includes("request_id=gone")) {
          return new Response(
            JSON.stringify({
              error: { message: "Authorization request not found or expired" },
            }),
            { status: 400 }
          )
        }
        if (url.includes("request_id=other")) {
          return new Response("down", { status: 502 })
        }
        return new Response(null, { status: 401 })
      })
    )
    const expired = renderRoute("/oauth/consent?request_id=gone")
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Authorization request not found or expired"
    )
    expect(
      screen.getByRole("button", { name: "Back to Living Worlds" })
    ).toHaveAttribute("href", "/")
    expired.unmount()

    const unavailable = renderRoute("/oauth/consent?request_id=other")
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Authorization request unavailable (502)"
    )
    unavailable.unmount()
  })

  it("names no target server on /oauth/consent for an app asking only about the user", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              request_id: "req-2",
              client_id: "https://app.example/oauth-client.json",
              client_name: "Example App",
              redirect_uri: "https://app.example/cb",
              scopes: ["profile"],
              expires_at: "2026-11-29T00:10:00Z",
            }),
            { status: 200 }
          )
      )
    )
    renderRoute("/oauth/consent?request_id=req-2")
    expect(await screen.findByText("Example App")).toBeInTheDocument()
    expect(screen.queryByText("Target server")).not.toBeInTheDocument()
  })

  it("renders not-found fallback on unknown routes and navigates back home", async () => {
    const user = userEvent.setup()
    renderRoute("/unknown-route")

    expect(
      await screen.findByRole("heading", { level: 1, name: "Page Not Found" })
    ).toBeInTheDocument()
    expect(screen.queryByLabelText("breadcrumb")).not.toBeInTheDocument()

    await user.click(
      screen.getByRole("button", { name: "Back to Living Worlds" })
    )
    expect(
      await screen.findByRole("heading", { level: 1, name: "Living Worlds" })
    ).toBeInTheDocument()
  })
})
