import * as React from "react"
import { createLink } from "@tanstack/react-router"

type PressAnchorProps = React.ComponentPropsWithRef<"a"> & {
  disabled?: boolean
}

/**
 * Internal anchor that activates on primary unmodified mouse press for instant desktop
 * navigation while leaving touch, pen, keyboard, and modifier clicks on normal `click`
 * semantics so mobile scrolling and swipe gestures stay unaffected.
 */
function PressAnchor({
  disabled,
  onClick,
  onPointerDown,
  target,
  ...props
}: PressAnchorProps) {
  const suppressNextClickRef = React.useRef(false)
  const cleanupRef = React.useRef<AbortController | null>(null)

  React.useEffect(() => {
    return () => {
      cleanupRef.current?.abort()
    }
  }, [])

  const handlePointerDown: React.PointerEventHandler<HTMLAnchorElement> = (
    event
  ) => {
    onPointerDown?.(event)
    if (
      event.defaultPrevented ||
      event.pointerType !== "mouse" ||
      event.button !== 0 ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey ||
      disabled ||
      (target && target !== "_self")
    ) {
      return
    }

    // The click carries the press's own pointer details. A bare `.click()` has none, which
    // reads as a keyboard or screen-reader activation: a menu closed by it would hand focus
    // back to its trigger with a visible focus ring.
    suppressNextClickRef.current = false
    event.currentTarget.dispatchEvent(
      new PointerEvent("click", {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        detail: 1,
        button: 0,
        pointerId: event.pointerId,
        pointerType: event.pointerType,
        clientX: event.clientX,
        clientY: event.clientY,
        screenX: event.screenX,
        screenY: event.screenY,
      })
    )
    suppressNextClickRef.current = true

    cleanupRef.current?.abort()
    const controller = new AbortController()
    cleanupRef.current = controller
    const clear = () => {
      controller.abort()
      window.setTimeout(() => {
        suppressNextClickRef.current = false
      }, 0)
    }
    window.addEventListener("pointerup", clear, {
      once: true,
      signal: controller.signal,
    })
    window.addEventListener("pointercancel", clear, {
      once: true,
      signal: controller.signal,
    })
  }

  const handleClick: React.MouseEventHandler<HTMLAnchorElement> = (event) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false
      cleanupRef.current?.abort()
      event.preventDefault()
      event.stopPropagation()
      return
    }
    onClick?.(event)
  }

  return (
    <a
      {...props}
      target={target}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
    />
  )
}

export const Link = createLink(PressAnchor)
