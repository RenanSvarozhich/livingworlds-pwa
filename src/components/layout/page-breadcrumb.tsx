import * as React from "react"
import type { LinkProps } from "@tanstack/react-router"
import { ChevronLeftIcon } from "lucide-react"

import { Link } from "@/components/link"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

export type PageBreadcrumbItem = {
  label: string
  to?: LinkProps["to"]
}

type BreadcrumbContextValue = {
  items: readonly PageBreadcrumbItem[]
  setItems: (items: readonly PageBreadcrumbItem[]) => void
}

const BreadcrumbContext = React.createContext<BreadcrumbContextValue | null>(
  null
)

function areItemsEqual(
  a: readonly PageBreadcrumbItem[],
  b: readonly PageBreadcrumbItem[]
): boolean {
  return (
    a.length === b.length &&
    a.every((item, index) => {
      const other = b[index]
      return item.label === other.label && item.to === other.to
    })
  )
}

export function BreadcrumbProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [items, setItemsState] = React.useState<readonly PageBreadcrumbItem[]>(
    []
  )

  const setItems = React.useCallback((next: readonly PageBreadcrumbItem[]) => {
    setItemsState((previous) =>
      areItemsEqual(previous, next) ? previous : next
    )
  }, [])

  const value = React.useMemo(() => ({ items, setItems }), [items, setItems])

  return (
    <BreadcrumbContext.Provider value={value}>
      {children}
    </BreadcrumbContext.Provider>
  )
}

/**
 * Declares the breadcrumb trail above the active page: its ancestors, without Home and
 * without the page itself (its heading already names it). Labels may be dynamic (e.g. names
 * loaded asynchronously); an item links only when it has a page of its own (`to`).
 */
export function PageBreadcrumb({
  items,
}: {
  items: readonly PageBreadcrumbItem[]
}) {
  const context = React.useContext(BreadcrumbContext)

  React.useLayoutEffect(() => {
    context?.setItems(items)
  }, [context, items])

  React.useLayoutEffect(() => {
    return () => {
      context?.setItems([])
    }
  }, [context])

  return null
}

/**
 * Renders the active page's breadcrumb inside the layout header. On small screens only the
 * nearest ancestor shows, as a back link when it has a page.
 */
export function BreadcrumbSlot() {
  const context = React.useContext(BreadcrumbContext)
  const items = context?.items ?? []

  if (items.length === 0) {
    return null
  }

  const nearest = items.length - 1

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap gap-1 type-subheadline sm:gap-1 md:text-sm">
        {items.map((item, index) => {
          const isNearest = index === nearest
          return (
            <React.Fragment key={`${item.label}-${index}`}>
              {index > 0 ? (
                <BreadcrumbSeparator className="text-muted-foreground/60 max-md:hidden [&>svg]:size-3" />
              ) : null}
              <BreadcrumbItem
                className={
                  isNearest
                    ? "min-w-0 shrink-0"
                    : "min-w-0 shrink-0 max-md:hidden"
                }
              >
                {item.to ? (
                  <BreadcrumbLink
                    render={<Link to={item.to} />}
                    className={
                      isNearest
                        ? "relative flex min-w-0 items-center rounded-sm focus-ring max-md:-ms-1.5 max-md:text-link max-md:after:absolute max-md:after:-inset-x-2 max-md:after:-inset-y-3 max-md:hover:text-link"
                        : "flex min-w-0 items-center rounded-sm focus-ring"
                    }
                  >
                    {isNearest ? (
                      <ChevronLeftIcon
                        aria-hidden
                        className="size-5 shrink-0 md:hidden"
                      />
                    ) : null}
                    <span className="truncate">{item.label}</span>
                  </BreadcrumbLink>
                ) : (
                  <span className="truncate text-muted-foreground">
                    {item.label}
                  </span>
                )}
              </BreadcrumbItem>
            </React.Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
