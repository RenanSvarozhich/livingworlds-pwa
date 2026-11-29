import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { CornerTab } from "@/components/layout/corner-tab"

describe("CornerTab", () => {
  it("renders children inside the corner tab with grain pattern svg", () => {
    const { container } = render(
      <CornerTab className="custom-tab">
        <button type="button">Toggle</button>
      </CornerTab>
    )

    expect(screen.getByRole("button", { name: "Toggle" })).toBeInTheDocument()
    const tab = container.querySelector('[data-slot="corner-tab"]')
    expect(tab).toHaveClass("custom-tab")
    expect(container.querySelector("pattern")).toBeInTheDocument()
  })
})
