import * as React from "react"

// Safari and Chrome on iOS reserve the outer ~24-30px of the screen edges for native
// Back/Forward swipe navigation. Starting recognition past 36px leaves browser gestures
// completely intact while allowing an effortless mid-screen horizontal swipe to open the menu.
const BROWSER_EDGE_EXCLUSION_PX = 36
const AXIS_LOCK_SLOP_PX = 12
const HORIZONTAL_RATIO = 1.5
const OPEN_DISTANCE_PX = 64
const FLICK_MIN_DISTANCE_PX = 32
const FLICK_VELOCITY_PX_MS = 0.45

const INTERACTIVE_SELECTOR = [
  "input",
  "textarea",
  "select",
  "option",
  "[contenteditable='true']",
  "[contenteditable='']",
  "[role='slider']",
  "[role='dialog']",
  "[data-no-swipe]",
].join(", ")

function shouldIgnoreTarget(
  target: EventTarget | null,
  side: "left" | "right"
) {
  if (!(target instanceof Element)) {
    return true
  }

  if (target.closest(INTERACTIVE_SELECTOR)) {
    return true
  }

  const selection = window.getSelection()
  if (selection && selection.toString().length > 0) {
    return true
  }

  // Respect horizontally scrollable regions (tables, code blocks, carousels) that can still
  // scroll in the direction the finger is dragging.
  let current: Element | null = target
  while (current && current !== document.documentElement) {
    if (current instanceof HTMLElement) {
      const style = window.getComputedStyle(current)
      const overflowX = style.overflowX
      if (
        (overflowX === "auto" || overflowX === "scroll") &&
        current.scrollWidth > current.clientWidth + 1
      ) {
        const canScrollTowardOpen =
          side === "left"
            ? current.scrollLeft > 0
            : current.scrollLeft + current.clientWidth < current.scrollWidth - 1

        if (canScrollTowardOpen) {
          return true
        }
      }
    }
    current = current.parentElement
  }

  return false
}

export function useSwipeToOpen({
  enabled,
  side = "left",
  onOpen,
}: {
  enabled: boolean
  side?: "left" | "right"
  onOpen: () => void
}) {
  const onOpenRef = React.useRef(onOpen)

  React.useEffect(() => {
    onOpenRef.current = onOpen
  }, [onOpen])

  React.useEffect(() => {
    if (!enabled) {
      return undefined
    }

    let gesture: {
      startX: number
      startY: number
      startTime: number
      locked: boolean
    } | null = null

    const handleTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        gesture = null
        return
      }

      const touch = event.touches[0]
      const x = touch.clientX
      const viewportWidth = window.innerWidth

      // Leave both edges clear for iOS Safari / Chrome Back & Forward gestures.
      if (
        x < BROWSER_EDGE_EXCLUSION_PX ||
        x > viewportWidth - BROWSER_EDGE_EXCLUSION_PX
      ) {
        gesture = null
        return
      }

      if (
        document.querySelector(
          "[role='dialog'], [role='menu'], [role='listbox']"
        )
      ) {
        gesture = null
        return
      }

      if (shouldIgnoreTarget(event.target, side)) {
        gesture = null
        return
      }

      gesture = {
        startX: x,
        startY: touch.clientY,
        startTime: event.timeStamp,
        locked: false,
      }
    }

    const handleTouchMove = (event: TouchEvent) => {
      if (!gesture) {
        return
      }

      if (event.touches.length !== 1) {
        gesture = null
        return
      }

      const touch = event.touches[0]
      const dx = touch.clientX - gesture.startX
      const dy = touch.clientY - gesture.startY
      const signedDx = side === "left" ? dx : -dx
      const absDy = Math.abs(dy)

      if (!gesture.locked) {
        if (Math.hypot(dx, dy) < AXIS_LOCK_SLOP_PX) {
          return
        }

        // Cancel immediately on vertical scroll or wrong horizontal direction.
        if (signedDx <= 0 || signedDx < absDy * HORIZONTAL_RATIO) {
          gesture = null
          return
        }

        gesture.locked = true
      }

      if (
        signedDx >= OPEN_DISTANCE_PX &&
        signedDx >= absDy * HORIZONTAL_RATIO
      ) {
        gesture = null
        onOpenRef.current()
      }
    }

    const handleTouchEnd = (event: TouchEvent) => {
      if (!gesture) {
        return
      }

      const current = gesture
      gesture = null

      const touch = event.changedTouches[0]
      if (!touch) {
        return
      }

      const dx = touch.clientX - current.startX
      const dy = touch.clientY - current.startY
      const signedDx = side === "left" ? dx : -dx
      const absDy = Math.abs(dy)
      const dt = Math.max(1, event.timeStamp - current.startTime)
      const velocity = signedDx / dt

      if (
        signedDx >= FLICK_MIN_DISTANCE_PX &&
        signedDx >= absDy * HORIZONTAL_RATIO &&
        (signedDx >= OPEN_DISTANCE_PX || velocity >= FLICK_VELOCITY_PX_MS)
      ) {
        onOpenRef.current()
      }
    }

    const handleTouchCancel = () => {
      gesture = null
    }

    window.addEventListener("touchstart", handleTouchStart, { passive: true })
    window.addEventListener("touchmove", handleTouchMove, { passive: true })
    window.addEventListener("touchend", handleTouchEnd, { passive: true })
    window.addEventListener("touchcancel", handleTouchCancel, { passive: true })

    return () => {
      window.removeEventListener("touchstart", handleTouchStart)
      window.removeEventListener("touchmove", handleTouchMove)
      window.removeEventListener("touchend", handleTouchEnd)
      window.removeEventListener("touchcancel", handleTouchCancel)
    }
  }, [enabled, side])
}
