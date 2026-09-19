import { describe, expect, test } from "bun:test"

import { DEFAULT_LATENCY_MS, resolveMockLatency } from "./latency"

describe("resolveMockLatency", () => {
  test("absent and blank values fall back to the default", () => {
    expect(resolveMockLatency(undefined)).toBe(0)
    expect(resolveMockLatency("")).toBe(0)
    expect(resolveMockLatency("  ")).toBe(0)
  })

  test("valid values are honoured and floored", () => {
    expect(resolveMockLatency("0")).toBe(0)
    expect(resolveMockLatency("250")).toBe(250)
    expect(resolveMockLatency("1500.7")).toBe(1500)
  })

  test("invalid values fall back to the default", () => {
    expect(resolveMockLatency("-5")).toBe(DEFAULT_LATENCY_MS)
    expect(resolveMockLatency("abc")).toBe(DEFAULT_LATENCY_MS)
    expect(resolveMockLatency("Infinity")).toBe(DEFAULT_LATENCY_MS)
  })
})
