import { describe, expect, test } from "bun:test"

import { clampPillCenter, clampTooltipPanelX } from "./tooltip-geometry"

describe("clampTooltipPanelX", () => {
  test("sits right of the cursor with room to spare", () => {
    expect(clampTooltipPanelX(100, 180, 800)).toEqual({
      left: 116,
      flipped: false,
    })
  })

  test("flips left of the cursor near the right edge", () => {
    expect(clampTooltipPanelX(700, 180, 800)).toEqual({
      left: 504,
      flipped: true,
    })
  })

  test("a flipped panel never runs off the left edge", () => {
    // Narrow container: flipping is required, but there is no room on the
    // left either - the panel pins to x=0 instead of rendering half outside.
    expect(clampTooltipPanelX(120, 200, 300)).toEqual({
      left: 0,
      flipped: true,
    })
  })

  test("a panel wider than the chart pins to the left edge", () => {
    expect(clampTooltipPanelX(50, 500, 300)).toEqual({
      left: 0,
      flipped: true,
    })
  })
})

describe("clampPillCenter", () => {
  test("a centered pill is untouched", () => {
    expect(clampPillCenter(400, 110, 800)).toBe(400)
  })

  test("the first point keeps the whole pill inside", () => {
    expect(clampPillCenter(32, 110, 800)).toBe(59)
  })

  test("the last point keeps the whole pill inside", () => {
    expect(clampPillCenter(768, 110, 800)).toBe(741)
  })

  test("an unmeasured pill still stays off the very edge", () => {
    expect(clampPillCenter(0, 0, 800)).toBe(4)
  })
})
