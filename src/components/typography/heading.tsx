import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

export const APP_NAME = "Living Worlds"

const headingVariants = cva(
  "font-heading text-balance [overflow-wrap:break-word] hyphens-auto text-foreground",
  {
    variants: {
      size: {
        page: "type-large-title",
        section: "type-title-2",
        subsection: "type-headline",
      },
    },
    defaultVariants: {
      size: "page",
    },
  }
)

type HeadingElement = "h1" | "h2" | "h3" | "h4"

type HeadingProps = React.ComponentPropsWithoutRef<"header"> &
  VariantProps<typeof headingVariants> & {
    as?: HeadingElement
    documentTitle?: string
    eyebrow?: React.ReactNode
    description?: React.ReactNode
    actions?: React.ReactNode
    headingClassName?: string
  }

function Heading({
  as: Component = "h1",
  size = "page",
  documentTitle,
  eyebrow,
  description,
  actions,
  children,
  className,
  headingClassName,
  ...props
}: HeadingProps) {
  const named =
    Component === "h1"
      ? (documentTitle ?? (typeof children === "string" ? children : undefined))
      : undefined

  return (
    <>
      {named !== undefined ? (
        <title>
          {named === APP_NAME ? APP_NAME : `${named} · ${APP_NAME}`}
        </title>
      ) : null}
      <header
        data-slot="page-heading"
        className={cn(
          "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
          className
        )}
        {...props}
      >
        <div className="min-w-0 space-y-1.5">
          {eyebrow ? (
            <p className="type-footnote font-medium text-muted-foreground">
              {eyebrow}
            </p>
          ) : null}
          <Component
            className={cn(headingVariants({ size }), headingClassName)}
          >
            {children}
          </Component>
          {description ? (
            <p className="max-w-2xl type-subheadline text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        ) : null}
      </header>
    </>
  )
}

export { Heading, headingVariants }
export type { HeadingProps }
