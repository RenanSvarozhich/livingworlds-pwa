import { fireEvent, render } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { useSwipeToClose } from "@/hooks/use-swipe-to-close"

function SwipePanel({
  onClose,
  side = "left",
}: {
  onClose: () => void
  side?: "left" | "right"
}) {
  const handlers = useSwipeToClose(onClose, side)
  return <div data-testid="panel" {...handlers} />
}

function setOffsetWidth(el: HTMLElement, width: number) {
  Object.defineProperty(el, "offsetWidth", { value: width, configurable: true })
}

describe("useSwipeToClose", () => {
  it("closes a left drawer on drag past one-third width or fast flick", () => {
    const onClose = vi.fn()
    const { getByTestId } = render(<SwipePanel onClose={onClose} side="left" />)
    const panel = getByTestId("panel")
    setOffsetWidth(panel, 300)

    // Drag > 1/3 width (120px > 100px)
    fireEvent.touchStart(panel, {
      touches: [{ clientX: 200, clientY: 100 }],
      timeStamp: 100,
    })
    fireEvent.touchMove(panel, {
      touches: [{ clientX: 196, clientY: 100 }],
      timeStamp: 110,
    })
    fireEvent.touchMove(panel, {
      touches: [{ clientX: 80, clientY: 102 }],
      timeStamp: 300,
    })
    expect(panel.style.translate).toBe("-120px 0")
    fireEvent.touchEnd(panel, {
      changedTouches: [{ clientX: 80, clientY: 102 }],
      timeStamp: 400,
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(panel.style.translate).toBe("")

    // Fast flick (> 24px and > 0.5px/ms)
    fireEvent.touchStart(panel, {
      touches: [{ clientX: 200, clientY: 100 }],
      timeStamp: 100,
    })
    fireEvent.touchMove(panel, {
      touches: [{ clientX: 160, clientY: 100 }],
      timeStamp: 130,
    })
    fireEvent.touchEnd(panel, {
      changedTouches: [{ clientX: 160, clientY: 100 }],
      timeStamp: 140,
    })
    expect(onClose).toHaveBeenCalledTimes(2)

    // Short slow drag does not close
    fireEvent.touchStart(panel, {
      touches: [{ clientX: 200, clientY: 100 }],
      timeStamp: 100,
    })
    fireEvent.touchMove(panel, {
      touches: [{ clientX: 180, clientY: 100 }],
      timeStamp: 500,
    })
    fireEvent.touchEnd(panel, {
      changedTouches: [{ clientX: 180, clientY: 100 }],
      timeStamp: 600,
    })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it("supports right-side drawers and ignores vertical, wrong-direction, multi-touch, and cancelled gestures", () => {
    const onClose = vi.fn()
    const { getByTestId } = render(
      <SwipePanel onClose={onClose} side="right" />
    )
    const panel = getByTestId("panel")
    setOffsetWidth(panel, 300)

    // Multi-touch on start
    fireEvent.touchStart(panel, {
      touches: [
        { clientX: 100, clientY: 100 },
        { clientX: 120, clientY: 100 },
      ],
    })
    fireEvent.touchMove(panel, { touches: [{ clientX: 240, clientY: 100 }] })
    fireEvent.touchEnd(panel, {
      changedTouches: [{ clientX: 240, clientY: 100 }],
    })
    expect(onClose).not.toHaveBeenCalled()

    // Multi-touch on move cancels and releases
    fireEvent.touchStart(panel, { touches: [{ clientX: 100, clientY: 100 }] })
    fireEvent.touchMove(panel, {
      touches: [
        { clientX: 140, clientY: 100 },
        { clientX: 150, clientY: 100 },
      ],
    })
    expect(onClose).not.toHaveBeenCalled()

    // Vertical scroll cancels
    fireEvent.touchStart(panel, { touches: [{ clientX: 100, clientY: 100 }] })
    fireEvent.touchMove(panel, { touches: [{ clientX: 102, clientY: 140 }] })
    fireEvent.touchEnd(panel, {
      changedTouches: [{ clientX: 240, clientY: 140 }],
    })
    expect(onClose).not.toHaveBeenCalled()

    // Wrong direction cancels (leftward drag on right-side panel)
    fireEvent.touchStart(panel, { touches: [{ clientX: 200, clientY: 100 }] })
    fireEvent.touchMove(panel, { touches: [{ clientX: 150, clientY: 100 }] })
    fireEvent.touchEnd(panel, {
      changedTouches: [{ clientX: 150, clientY: 100 }],
    })
    expect(onClose).not.toHaveBeenCalled()

    // Touch cancel resets translate
    fireEvent.touchStart(panel, { touches: [{ clientX: 100, clientY: 100 }] })
    fireEvent.touchMove(panel, { touches: [{ clientX: 140, clientY: 100 }] })
    expect(panel.style.translate).toBe("40px 0")
    fireEvent.touchCancel(panel)
    expect(panel.style.translate).toBe("")

    // Rightward drag closes right-side drawer
    fireEvent.touchStart(panel, {
      touches: [{ clientX: 100, clientY: 100 }],
      timeStamp: 100,
    })
    fireEvent.touchMove(panel, {
      touches: [{ clientX: 230, clientY: 100 }],
      timeStamp: 200,
    })
    fireEvent.touchEnd(panel, {
      changedTouches: [{ clientX: 230, clientY: 100 }],
      timeStamp: 250,
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
