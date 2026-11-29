import { useId } from "react"

import grainUrl from "@/assets/grain.webp"
import { cn } from "@/lib/utils"

/*
 * The tab's shape, drawn in one <svg> as wide as the tab, in CSS pixels from the page's
 * top-right corner. The page's outline is a 1px inset ring (see <SidebarInset>), so its
 * middle runs half a pixel inside the page's edge, and so does the tab's:
 *
 *   slope   the page's top edge turns down through a 60 degree arc, runs straight at that
 *           slant, and turns back through the same arc into the tab's bottom edge, 36px
 *           lower. Both arcs have the radius of the page's corners (`rounded-2xl`, 18px).
 *   bottom  a straight line, as long as the content needs.
 *   corner  the bottom edge turns down into the page's right edge, which gives the page
 *           its top-right corner back, one tab-height lower.
 */

const RADIUS = 18
const HEIGHT = 36

const ARC_ACROSS = RADIUS * Math.sin(Math.PI / 3)
const ARC_DOWN = RADIUS / 2
const RUN_ACROSS = (HEIGHT - 2 * ARC_DOWN) / Math.tan(Math.PI / 3)
const SLOPE_WIDTH = 2 * ARC_ACROSS + RUN_ACROSS

const n = (value: number) => Number(value.toFixed(3))

const slope = [
  `A${RADIUS} ${RADIUS} 0 0 1 ${n(ARC_ACROSS)} ${n(0.5 + ARC_DOWN)}`,
  `L${n(ARC_ACROSS + RUN_ACROSS)} ${n(0.5 + HEIGHT - ARC_DOWN)}`,
  `A${RADIUS} ${RADIUS} 0 0 0 ${n(SLOPE_WIDTH)} ${HEIGHT + 0.5}`,
].join("")

const SLOPE_END = Math.ceil(SLOPE_WIDTH) + 2
const CORNER_START = -(RADIUS + 2)
const BLEED = 2
const GRAIN_SIZE = 96

const corner = `A${RADIUS - 0.5} ${RADIUS - 0.5} 0 0 1 -.5 ${HEIGHT + RADIUS}`

/**
 * A tab of the sidebar's color hanging from the top-right corner of the inset page, holding
 * the button that toggles the sidebar. It reads as part of the frame around the page: the
 * page's outline runs down its slanted left edge, along its bottom, and back into the
 * page's right edge.
 *
 * Place it inside <SidebarInset>, which is `relative` and draws the outline the tab joins.
 */
export function CornerTab({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  const grainId = useId()

  return (
    <div
      data-slot="corner-tab"
      className={cn("absolute top-0 right-0 z-10 flex h-9", className)}
    >
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full overflow-visible"
      >
        <defs>
          <pattern
            id={grainId}
            patternUnits="userSpaceOnUse"
            width={GRAIN_SIZE}
            height={GRAIN_SIZE}
          >
            <rect
              width={GRAIN_SIZE}
              height={GRAIN_SIZE}
              className="fill-sidebar"
            />
            <image href={grainUrl} width={GRAIN_SIZE} height={GRAIN_SIZE} />
            <image
              href={grainUrl}
              width={GRAIN_SIZE}
              height={GRAIN_SIZE}
              transform={`rotate(90 ${GRAIN_SIZE / 2} ${GRAIN_SIZE / 2})`}
            />
          </pattern>
        </defs>
        <g fill={`url(#${grainId})`} className="max-md:fill-sidebar">
          <path d={`M0 ${-BLEED}V.5${slope}H${SLOPE_END}V${-BLEED}Z`} />
          <line
            x1={SLOPE_END - 2 + RADIUS}
            x2="100%"
            y1={(HEIGHT + 0.5 - BLEED) / 2}
            y2={(HEIGHT + 0.5 - BLEED) / 2}
            strokeWidth={HEIGHT + 0.5 + BLEED}
            transform={`translate(${-RADIUS})`}
            stroke={`url(#${grainId})`}
            className="max-md:stroke-sidebar"
          />
          <svg x="100%" className="overflow-visible">
            <path
              d={`M${CORNER_START} ${-BLEED}H${BLEED}V${HEIGHT + RADIUS}H-.5A${RADIUS - 0.5} ${RADIUS - 0.5} 0 0 0 ${-RADIUS} ${HEIGHT + 0.5}H${CORNER_START}Z`}
            />
          </svg>
        </g>
        <g fill="none" className="stroke-inset-border">
          <path d={`M-8 .5H0${slope}H${SLOPE_END}`} />
          <line
            x1={SLOPE_END - 2 + RADIUS}
            x2="100%"
            y1={HEIGHT + 0.5}
            y2={HEIGHT + 0.5}
            transform={`translate(${-RADIUS})`}
          />
          <svg x="100%" className="overflow-visible">
            <path
              d={`M${CORNER_START} ${HEIGHT + 0.5}H${-RADIUS}${corner}V${HEIGHT + RADIUS + 8}`}
            />
          </svg>
        </g>
      </svg>
      <div className="relative flex items-center gap-1.5 pr-1 pl-9 text-sm text-muted-foreground">
        {children}
      </div>
    </div>
  )
}
