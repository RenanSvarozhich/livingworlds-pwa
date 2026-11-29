import { createFileRoute, redirect } from "@tanstack/react-router"

/**
 * Sign-in used to end on this page. It now returns straight to the page it started from,
 * so this only serves accounts servers still configured with this path as their default
 * return address: it goes home before anything renders.
 */
export const Route = createFileRoute("/auth/callback")({
  beforeLoad: () => {
    throw redirect({ to: "/", replace: true })
  },
})
