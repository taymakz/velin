import { describe, expect, test } from "bun:test"

import {
  isValidIranPhone,
  maskIranPhone,
  normalizeIranPhone,
} from "./iranian-mobile"

describe("normalizeIranPhone", () => {
  test("keeps an already-canonical 09xxxxxxxxx value", () => {
    expect(normalizeIranPhone("09121234567")).toBe("09121234567")
  })

  test("accepts the +98 prefix", () => {
    expect(normalizeIranPhone("+989121234567")).toBe("09121234567")
  })

  test("accepts the 98 prefix", () => {
    expect(normalizeIranPhone("989121234567")).toBe("09121234567")
  })

  test("accepts the 0098 prefix", () => {
    expect(normalizeIranPhone("00989121234567")).toBe("09121234567")
  })

  test("accepts the national form without the leading zero", () => {
    expect(normalizeIranPhone("9121234567")).toBe("09121234567")
  })

  test("accepts Persian digits", () => {
    expect(normalizeIranPhone("۰۹۱۲۱۲۳۴۵۶۷")).toBe("09121234567")
  })

  test("ignores spaces, dashes, dots and parentheses", () => {
    expect(normalizeIranPhone("0912 123 4567")).toBe("09121234567")
    expect(normalizeIranPhone("0912-123-4567")).toBe("09121234567")
    expect(normalizeIranPhone("(0912) 123.4567")).toBe("09121234567")
    expect(normalizeIranPhone("+98 (912) 123-4567")).toBe("09121234567")
  })

  test("trims surrounding whitespace", () => {
    expect(normalizeIranPhone("  09121234567  ")).toBe("09121234567")
  })

  test("is idempotent", () => {
    for (const input of [
      "+98 912 123 4567",
      "00989121234567",
      "۰۹۱۲۱۲۳۴۵۶۷",
      "9121234567",
    ]) {
      const once = normalizeIranPhone(input)
      expect(normalizeIranPhone(once)).toBe(once)
    }
  })

  test("falls back to the cleaned digits when the value cannot be shaped", () => {
    expect(normalizeIranPhone("12345")).toBe("12345")
    expect(normalizeIranPhone("08121234567")).toBe("08121234567")
  })

  test("returns an empty string for null/undefined", () => {
    expect(normalizeIranPhone(null)).toBe("")
    expect(normalizeIranPhone(undefined)).toBe("")
  })
})

describe("isValidIranPhone", () => {
  test("accepts every supported input shape", () => {
    for (const input of [
      "09121234567",
      "+989121234567",
      "989121234567",
      "00989121234567",
      "9121234567",
      "۰۹۱۲۱۲۳۴۵۶۷",
      "0912 123 4567",
    ]) {
      expect(isValidIranPhone(input)).toBe(true)
    }
  })

  test("rejects wrong lengths", () => {
    expect(isValidIranPhone("0912123456")).toBe(false)
    expect(isValidIranPhone("091212345678")).toBe(false)
  })

  test("rejects numbers that are not mobile prefixes", () => {
    expect(isValidIranPhone("08121234567")).toBe(false)
  })

  test("rejects null, undefined and empty input", () => {
    expect(isValidIranPhone(null)).toBe(false)
    expect(isValidIranPhone(undefined)).toBe(false)
    expect(isValidIranPhone("")).toBe(false)
  })
})

describe("maskIranPhone", () => {
  test("shows the first three and last four digits", () => {
    expect(maskIranPhone("09121234567")).toBe("091***4567")
  })

  test("masks whatever shape it was given", () => {
    expect(maskIranPhone("+98 912 123 4567")).toBe("091***4567")
    expect(maskIranPhone("۰۹۱۲۱۲۳۴۵۶۷")).toBe("091***4567")
  })

  test("returns an empty string for null/undefined/empty", () => {
    expect(maskIranPhone(null)).toBe("")
    expect(maskIranPhone(undefined)).toBe("")
    expect(maskIranPhone("")).toBe("")
  })

  test("documents the short-input quirk: both slices come from the same digits", () => {
    expect(maskIranPhone("123")).toBe("123***123")
  })
})
