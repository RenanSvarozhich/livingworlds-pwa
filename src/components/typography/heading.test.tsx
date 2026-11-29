import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { APP_NAME, Heading } from "@/components/typography/heading"

describe("Heading", () => {
  it("renders h1 page heading and sets document title", () => {
    const { rerender } = render(<Heading>{APP_NAME}</Heading>)

    expect(
      screen.getByRole("heading", { level: 1, name: "Living Worlds" })
    ).toBeInTheDocument()
    expect(document.title).toBe("Living Worlds")

    rerender(<Heading>Health</Heading>)
    expect(
      screen.getByRole("heading", { level: 1, name: "Health" })
    ).toBeInTheDocument()
    expect(document.title).toBe("Health · Living Worlds")

    rerender(
      <Heading documentTitle="Status">
        <span>Custom Node</span>
      </Heading>
    )
    expect(document.title).toBe("Status · Living Worlds")
  })

  it("supports eyebrow, description, actions, non-string children, and section levels", () => {
    const { rerender } = render(
      <Heading
        eyebrow="System Status"
        description="Operational details"
        actions={<button type="button">Refresh</button>}
      >
        <span>Rich Heading</span>
      </Heading>
    )

    expect(screen.getByText("System Status")).toBeInTheDocument()
    expect(screen.getByText("Operational details")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Refresh" })).toBeInTheDocument()

    rerender(
      <Heading as="h2" size="section">
        Section Title
      </Heading>
    )
    expect(
      screen.getByRole("heading", { level: 2, name: "Section Title" })
    ).toBeInTheDocument()
  })
})
