import { renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { useSwipeToOpen } from "@/hooks/use-swipe-to-open"

type TouchPoint = { clientX: number; clientY: number }

function dispatchTouch(
  type: "touchstart" | "touchmove" | "touchend" | "touchcancel",
  {
    target = document.body,
    touches = [],
    changedTouches = touches,
    timeStamp = 0,
  }: {
    target?: EventTarget
    touches?: TouchPoint[]
    changedTouches?: TouchPoint[]
    timeStamp?: number
  } = {}
) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, "touches", { value: touches })
  Object.defineProperty(event, "changedTouches", { value: changedTouches })
  Object.defineProperty(event, "timeStamp", { value: timeStamp })
  target.dispatchEvent(event)
}

describe("useSwipeToOpen", () => {
  beforeEach(() => {
    Object.defineProperty(window, "innerWidth", {
      value: 390,
      configurable: true,
    })
    document.body.innerHTML = ""
  })

  it("does nothing when disabled", () => {
    const onOpen = vi.fn()
    renderHook(() => useSwipeToOpen({ enabled: false, onOpen }))

    dispatchTouch("touchstart", { touches: [{ clientX: 80, clientY: 200 }] })
    dispatchTouch("touchmove", { touches: [{ clientX: 160, clientY: 200 }] })

    expect(onOpen).not.toHaveBeenCalled()
  })

  it("opens on mid-screen rightward drag and ignores browser edge zones", () => {
    const onOpen = vi.fn()
    renderHook(() => useSwipeToOpen({ enabled: true, onOpen }))

    // Left edge zone (< 36px) reserved for Safari/Chrome Back gesture
    dispatchTouch("touchstart", { touches: [{ clientX: 16, clientY: 200 }] })
    dispatchTouch("touchmove", { touches: [{ clientX: 120, clientY: 200 }] })
    expect(onOpen).not.toHaveBeenCalled()

    // Right edge zone (> innerWidth - 36px) reserved for Forward gesture
    dispatchTouch("touchstart", { touches: [{ clientX: 370, clientY: 200 }] })
    dispatchTouch("touchmove", { touches: [{ clientX: 250, clientY: 200 }] })
    expect(onOpen).not.toHaveBeenCalled()

    // Mid-screen rightward drag: slop -> lock -> immediate open at >= 64px
    dispatchTouch("touchstart", {
      touches: [{ clientX: 80, clientY: 200 }],
      timeStamp: 100,
    })
    dispatchTouch("touchmove", {
      touches: [{ clientX: 86, clientY: 200 }],
      timeStamp: 110,
    })
    expect(onOpen).not.toHaveBeenCalled()
    dispatchTouch("touchmove", {
      touches: [{ clientX: 110, clientY: 205 }],
      timeStamp: 120,
    })
    expect(onOpen).not.toHaveBeenCalled()
    dispatchTouch("touchmove", {
      touches: [{ clientX: 150, clientY: 205 }],
      timeStamp: 130,
    })
    // Non-HTMLElement SVG target (e.g. an icon) walks up without failing
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
    document.body.appendChild(svg)
    dispatchTouch("touchstart", {
      target: svg,
      touches: [{ clientX: 80, clientY: 200 }],
      timeStamp: 200,
    })
    dispatchTouch("touchmove", {
      touches: [{ clientX: 150, clientY: 200 }],
      timeStamp: 220,
    })
    expect(onOpen).toHaveBeenCalledTimes(2)
  })

  it("opens on quick rightward flick and supports right-side drawers", () => {
    const onOpenLeft = vi.fn()
    const { unmount } = renderHook(() =>
      useSwipeToOpen({ enabled: true, side: "left", onOpen: onOpenLeft })
    )

    // Fast flick (>= 32px, velocity >= 0.45px/ms)
    dispatchTouch("touchstart", {
      touches: [{ clientX: 100, clientY: 200 }],
      timeStamp: 100,
    })
    dispatchTouch("touchend", {
      touches: [],
      changedTouches: [{ clientX: 140, clientY: 202 }],
      timeStamp: 150,
    })
    expect(onOpenLeft).toHaveBeenCalledTimes(1)

    // Slow short drag does not open
    dispatchTouch("touchstart", {
      touches: [{ clientX: 100, clientY: 200 }],
      timeStamp: 100,
    })
    dispatchTouch("touchend", {
      touches: [],
      changedTouches: [{ clientX: 140, clientY: 200 }],
      timeStamp: 500,
    })
    expect(onOpenLeft).toHaveBeenCalledTimes(1)

    // Missing changedTouches is ignored
    dispatchTouch("touchstart", {
      touches: [{ clientX: 100, clientY: 200 }],
      timeStamp: 100,
    })
    dispatchTouch("touchend", { touches: [], changedTouches: [] })
    expect(onOpenLeft).toHaveBeenCalledTimes(1)

    // Touch cancel clears active gesture
    dispatchTouch("touchstart", {
      touches: [{ clientX: 100, clientY: 200 }],
      timeStamp: 100,
    })
    dispatchTouch("touchcancel")
    dispatchTouch("touchend", {
      touches: [],
      changedTouches: [{ clientX: 200, clientY: 200 }],
      timeStamp: 120,
    })
    expect(onOpenLeft).toHaveBeenCalledTimes(1)

    unmount()

    // Right-side drawer opens on leftward drag & flick
    const onOpenRight = vi.fn()
    renderHook(() =>
      useSwipeToOpen({ enabled: true, side: "right", onOpen: onOpenRight })
    )
    dispatchTouch("touchstart", {
      touches: [{ clientX: 260, clientY: 200 }],
      timeStamp: 100,
    })
    dispatchTouch("touchmove", {
      touches: [{ clientX: 190, clientY: 200 }],
      timeStamp: 120,
    })
    expect(onOpenRight).toHaveBeenCalledTimes(1)

    dispatchTouch("touchstart", {
      touches: [{ clientX: 260, clientY: 200 }],
      timeStamp: 100,
    })
    dispatchTouch("touchend", {
      touches: [],
      changedTouches: [{ clientX: 180, clientY: 200 }],
      timeStamp: 400,
    })
    expect(onOpenRight).toHaveBeenCalledTimes(2)
  })

  it("cancels on multi-touch, vertical scroll, wrong direction, overlays, interactive controls, and text selection", () => {
    const onOpen = vi.fn()
    renderHook(() => useSwipeToOpen({ enabled: true, onOpen }))

    // Multi-touch on start
    dispatchTouch("touchstart", {
      touches: [
        { clientX: 100, clientY: 200 },
        { clientX: 140, clientY: 200 },
      ],
    })
    dispatchTouch("touchmove", { touches: [{ clientX: 220, clientY: 200 }] })
    expect(onOpen).not.toHaveBeenCalled()

    // Multi-touch during move
    dispatchTouch("touchstart", { touches: [{ clientX: 100, clientY: 200 }] })
    dispatchTouch("touchmove", {
      touches: [
        { clientX: 140, clientY: 200 },
        { clientX: 160, clientY: 200 },
      ],
    })
    expect(onOpen).not.toHaveBeenCalled()

    // Vertical scroll cancels
    dispatchTouch("touchstart", { touches: [{ clientX: 100, clientY: 200 }] })
    dispatchTouch("touchmove", { touches: [{ clientX: 104, clientY: 230 }] })
    dispatchTouch("touchmove", { touches: [{ clientX: 200, clientY: 230 }] })
    expect(onOpen).not.toHaveBeenCalled()

    // Wrong direction cancels
    dispatchTouch("touchstart", { touches: [{ clientX: 150, clientY: 200 }] })
    dispatchTouch("touchmove", { touches: [{ clientX: 120, clientY: 200 }] })
    dispatchTouch("touchmove", { touches: [{ clientX: 250, clientY: 200 }] })
    expect(onOpen).not.toHaveBeenCalled()

    // Non-Element target (window)
    dispatchTouch("touchstart", {
      target: window,
      touches: [{ clientX: 100, clientY: 200 }],
    })
    dispatchTouch("touchmove", { touches: [{ clientX: 200, clientY: 200 }] })
    expect(onOpen).not.toHaveBeenCalled()

    // Interactive input target
    const input = document.createElement("input")
    document.body.appendChild(input)
    dispatchTouch("touchstart", {
      target: input,
      touches: [{ clientX: 100, clientY: 200 }],
    })
    dispatchTouch("touchmove", { touches: [{ clientX: 200, clientY: 200 }] })
    expect(onOpen).not.toHaveBeenCalled()

    // Open dialog overlay blocks gesture
    const dialog = document.createElement("div")
    dialog.setAttribute("role", "dialog")
    document.body.appendChild(dialog)
    dispatchTouch("touchstart", { touches: [{ clientX: 100, clientY: 200 }] })
    dispatchTouch("touchmove", { touches: [{ clientX: 200, clientY: 200 }] })
    expect(onOpen).not.toHaveBeenCalled()
    dialog.remove()

    // Active text selection blocks gesture
    vi.spyOn(window, "getSelection").mockReturnValue({
      toString: () => "selected text",
    } as Selection)
    dispatchTouch("touchstart", { touches: [{ clientX: 100, clientY: 200 }] })
    dispatchTouch("touchmove", { touches: [{ clientX: 200, clientY: 200 }] })
    expect(onOpen).not.toHaveBeenCalled()
  })

  it("yields to horizontally scrollable ancestors that can still scroll", () => {
    const scroller = document.createElement("div")
    scroller.style.overflowX = "auto"
    Object.defineProperty(scroller, "scrollWidth", {
      value: 500,
      configurable: true,
    })
    Object.defineProperty(scroller, "clientWidth", {
      value: 200,
      configurable: true,
    })
    let scrollLeft = 40
    Object.defineProperty(scroller, "scrollLeft", {
      get: () => scrollLeft,
      configurable: true,
    })
    const child = document.createElement("span")
    scroller.appendChild(child)
    document.body.appendChild(scroller)

    const onOpenLeft = vi.fn()
    const { unmount } = renderHook(() =>
      useSwipeToOpen({ enabled: true, side: "left", onOpen: onOpenLeft })
    )

    // scrollLeft > 0 -> container can scroll left on rightward drag, so yield
    dispatchTouch("touchstart", {
      target: child,
      touches: [{ clientX: 100, clientY: 200 }],
    })
    dispatchTouch("touchmove", { touches: [{ clientX: 200, clientY: 200 }] })
    expect(onOpenLeft).not.toHaveBeenCalled()

    // scrollLeft === 0 -> at start of scroll container, allow swipe to open
    scrollLeft = 0
    dispatchTouch("touchstart", {
      target: child,
      touches: [{ clientX: 100, clientY: 200 }],
    })
    dispatchTouch("touchmove", { touches: [{ clientX: 200, clientY: 200 }] })
    expect(onOpenLeft).toHaveBeenCalledTimes(1)

    unmount()

    // Right-side drawer checks remaining right scroll room
    const onOpenRight = vi.fn()
    renderHook(() =>
      useSwipeToOpen({ enabled: true, side: "right", onOpen: onOpenRight })
    )
    scrollLeft = 100
    dispatchTouch("touchstart", {
      target: child,
      touches: [{ clientX: 260, clientY: 200 }],
    })
    dispatchTouch("touchmove", { touches: [{ clientX: 180, clientY: 200 }] })
    expect(onOpenRight).not.toHaveBeenCalled()

    scrollLeft = 300
    dispatchTouch("touchstart", {
      target: child,
      touches: [{ clientX: 260, clientY: 200 }],
    })
    dispatchTouch("touchmove", { touches: [{ clientX: 180, clientY: 200 }] })
    expect(onOpenRight).toHaveBeenCalledTimes(1)
  })
})
