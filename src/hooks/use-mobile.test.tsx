import { act, renderHook } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import { useIsMobile } from "@/hooks/use-mobile"

function mockMatchMedia(initialMatches: boolean) {
  let matches = initialMatches
  const listeners = new Set<() => void>()

  const mql = {
    get matches() {
      return matches
    },
    media: "(max-width: 767px)",
    addEventListener: vi.fn((_event: string, cb: () => void) => {
      listeners.add(cb)
    }),
    removeEventListener: vi.fn((_event: string, cb: () => void) => {
      listeners.delete(cb)
    }),
  }

  vi.spyOn(window, "matchMedia").mockReturnValue(
    mql as unknown as MediaQueryList
  )

  return {
    mql,
    setMatches(next: boolean) {
      matches = next
      for (const listener of listeners) {
        listener()
      }
    },
  }
}

describe("useIsMobile", () => {
  it("tracks media query state and cleans up listener", () => {
    const { mql, setMatches } = mockMatchMedia(false)
    const { result, unmount } = renderHook(() => useIsMobile())

    expect(result.current).toBe(false)

    act(() => {
      setMatches(true)
    })
    expect(result.current).toBe(true)

    unmount()
    expect(mql.removeEventListener).toHaveBeenCalledTimes(1)
  })

  it("returns false for server snapshot", () => {
    function ServerProbe() {
      const mobile = useIsMobile()
      return <span>{String(mobile)}</span>
    }

    expect(renderToString(<ServerProbe />)).toBe("<span>false</span>")
  })
})
