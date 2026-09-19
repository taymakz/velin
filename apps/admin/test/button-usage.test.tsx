// Rendering test for the migrated Button API (leadingIcon/trailingIcon) against
// the two shapes that motivated it: a sortable table header (text + trailing
// sort icon) and a clear-filters empty-state button (leading X + text). It pins
// the contract the migration relies on: exactly ONE visible svg per button in
// every state, and a spinner swap that keeps the label alive in the invisible
// width-preserving copy (so loading can never change the button's width).
import { describe, expect, test } from "bun:test"
import * as React from "react"
import { createRoot } from "react-dom/client"

import { ArrowUpDownIcon } from "lucide-react"
import { Xmark } from "reicon-react"

import { Button } from "@workspace/ui/components/button"

// react-dom's act() refuses to run unless the test env declares itself.
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

// happy-dom has no matchMedia; motion's useReducedMotion reads it.
if (!window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia
}

async function render(jsx: React.ReactNode) {
  const container = document.createElement("div")
  document.body.appendChild(container)
  const root = createRoot(container)
  await React.act(async () => {
    root.render(jsx)
  })
  return {
    button: container.querySelector("button") as HTMLButtonElement,
    unmount: async () => {
      await React.act(async () => root.unmount())
      container.remove()
    },
  }
}

/** The visible (non width-preserving-copy) svg count inside the button. */
const visibleIcons = (button: HTMLButtonElement) =>
  [...button.querySelectorAll("span > svg")].filter(
    (svg) => !svg.closest("span.invisible")
  ).length

describe("Button leadingIcon/trailingIcon migration shapes", () => {
  test("sort header: text + trailingIcon renders exactly one visible icon", async () => {
    const { button, unmount } = await render(
      <Button variant="ghost" onClick={() => {}} trailingIcon={ArrowUpDownIcon}>
        نظر
      </Button>
    )
    expect(button.textContent).toContain("نظر")
    expect(visibleIcons(button)).toBe(1)
    await unmount()
  })

  test("clear filters: leadingIcon + text renders exactly one visible icon", async () => {
    const { button, unmount } = await render(
      <Button variant="outline" size="sm" leadingIcon={Xmark}>
        پاک کردن فیلترها
      </Button>
    )
    expect(button.textContent).toContain("پاک کردن فیلترها")
    expect(visibleIcons(button)).toBe(1)
    await unmount()
  })

  test("loading swaps the icon for a spinner, keeping the label alive", async () => {
    const idle = await render(
      <Button variant="ghost" trailingIcon={ArrowUpDownIcon}>
        نظر
      </Button>
    )
    expect(visibleIcons(idle.button)).toBe(1)
    await idle.unmount()

    // Fresh root for the loading state: unmounting below clears the delayed
    // hide timeout the Button schedules when loading turns false.
    const loading = await render(
      <Button loading variant="ghost" trailingIcon={ArrowUpDownIcon}>
        نظر
      </Button>
    )
    expect(loading.button.disabled).toBe(true)
    expect(loading.button.getAttribute("data-loading")).not.toBeNull()
    expect(loading.button.getAttribute("aria-busy")).toBe("true")
    // One visible svg (the spinner); the invisible copy still holds the
    // trailing icon so the button's width is unchanged by the swap.
    expect(visibleIcons(loading.button)).toBe(1)
    expect(loading.button.querySelector("span.invisible svg")).not.toBeNull()
    await loading.unmount()
  })
})
