import { describe, expect, it, vi } from "vitest"

const renderMock = vi.fn()
const createRootMock = vi.fn(() => ({ render: renderMock }))

vi.mock("react-dom/client", () => ({
  createRoot: createRootMock,
}))

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>()
  return {
    ...actual,
    RouterProvider: () => null,
  }
})

describe("main entrypoint", () => {
  it("mounts RouterProvider into #root", async () => {
    document.body.innerHTML = '<div id="root"></div>'
    await import("@/main")

    expect(createRootMock).toHaveBeenCalledWith(document.getElementById("root"))
    expect(renderMock).toHaveBeenCalledTimes(1)
  })
})
