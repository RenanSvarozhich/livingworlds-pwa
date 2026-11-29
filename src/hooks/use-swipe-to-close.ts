import * as React from "react"

export function useSwipeToClose(close: () => void, side: "left" | "right") {
  const drag = React.useRef<{
    x: number
    y: number
    time: number
    active: boolean
  } | null>(null)

  function release(panel: HTMLElement) {
    panel.style.transition = ""
    panel.style.translate = ""
    drag.current = null
  }

  return {
    onTouchStart(event: React.TouchEvent<HTMLElement>) {
      if (event.touches.length !== 1) {
        drag.current = null
        return
      }
      const { clientX: x, clientY: y } = event.touches[0]
      drag.current = { x, y, time: event.timeStamp, active: false }
    },
    onTouchMove(event: React.TouchEvent<HTMLElement>) {
      const start = drag.current
      if (!start) return
      if (event.touches.length !== 1) {
        release(event.currentTarget)
        return
      }
      const dx = event.touches[0].clientX - start.x
      const dy = event.touches[0].clientY - start.y
      const closeDx = side === "left" ? -dx : dx
      if (!start.active) {
        if (Math.abs(dy) > Math.abs(dx)) drag.current = null
        if (Math.abs(dx) < 8 || !drag.current) return
        if (closeDx <= 0) {
          drag.current = null
          return
        }
        start.active = true
      }
      event.currentTarget.style.transition = "none"
      const clampedDx = side === "left" ? Math.min(0, dx) : Math.max(0, dx)
      event.currentTarget.style.translate = `${clampedDx}px 0`
    },
    onTouchEnd(event: React.TouchEvent<HTMLElement>) {
      const start = drag.current
      const panel = event.currentTarget
      release(panel)
      if (!start?.active) return
      const dx = event.changedTouches[0].clientX - start.x
      const closeDx = side === "left" ? -dx : dx
      const flicked = closeDx / Math.max(1, event.timeStamp - start.time) > 0.5
      if (closeDx > panel.offsetWidth / 3 || (flicked && closeDx > 24)) close()
    },
    onTouchCancel(event: React.TouchEvent<HTMLElement>) {
      release(event.currentTarget)
    },
  }
}
