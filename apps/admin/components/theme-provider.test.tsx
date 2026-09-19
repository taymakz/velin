// First DOM component test (plan 022) - proves the harness and pins the
// theme hotkey's guard rules. next-themes / next-navigation are mocked at
// their public module API (no internals): useTheme yields a spy setTheme,
// usePathname returns a value the test controls. Renders through a real
// react-dom root into the happy-dom document.
import { beforeEach, describe, expect, mock, test } from "bun:test"
import * as React from "react"
import { createRoot } from "react-dom/client"

const setTheme = mock(() => {})
let mockPathname = "/"
let mockResolvedTheme = "light"

mock.module("next-themes", () => ({
  ThemeProvider: ({ children }: { children: React.ReactNode }) => children,
  useTheme: () => ({ resolvedTheme: mockResolvedTheme, setTheme }),
}))

mock.module("next/navigation", () => ({
  usePathname: () => mockPathname,
}))

const { ThemeProvider } = await import("./theme-provider")

function press(
  keyInit: Partial<KeyboardEvent> & { key?: string; code?: string },
  target: EventTarget = window
) {
  // Real keydowns target the focused element and bubble to window - dispatch
  // from the target so `event.target` behaves like the browser's.
  target.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "d",
      code: "KeyD",
      bubbles: true,
      ...keyInit,
    })
  )
}

async function renderHotkey() {
  const container = document.createElement("div")
  document.body.appendChild(container)
  const root = createRoot(container)
  await React.act(async () => {
    root.render(<ThemeProvider>child</ThemeProvider>)
  })
  return {
    unmount: async () => {
      await React.act(async () => root.unmount())
      container.remove()
    },
  }
}

beforeEach(() => {
  setTheme.mockClear()
  mockPathname = "/"
  mockResolvedTheme = "light"
})

describe("theme hotkey", () => {
  test("pressing d toggles the theme", async () => {
    const session = await renderHotkey()
    press({ key: "d", code: "KeyD" })
    expect(setTheme).toHaveBeenCalledWith("dark")
    await session.unmount()
  })

  test("d while typing in an input does nothing", async () => {
    const session = await renderHotkey()
    const input = document.createElement("input")
    document.body.appendChild(input)
    input.focus()
    press({ key: "d", code: "KeyD" }, input)
    expect(setTheme).not.toHaveBeenCalled()
    input.remove()
    await session.unmount()
  })

  test("d with a modifier held does nothing", async () => {
    const session = await renderHotkey()
    press({ key: "d", code: "KeyD", ctrlKey: true })
    press({ key: "d", code: "KeyD", metaKey: true })
    press({ key: "d", code: "KeyD", altKey: true })
    expect(setTheme).not.toHaveBeenCalled()
    await session.unmount()
  })

  test("an event without a key does not throw", async () => {
    const session = await renderHotkey()
    expect(() => press({ key: undefined, code: undefined })).not.toThrow()
    expect(setTheme).not.toHaveBeenCalled()
    await session.unmount()
  })

  test("the toggle never fires on /auth", async () => {
    mockPathname = "/auth"
    const session = await renderHotkey()
    press({ key: "d", code: "KeyD" })
    expect(setTheme).not.toHaveBeenCalled()
    await session.unmount()
  })
})
