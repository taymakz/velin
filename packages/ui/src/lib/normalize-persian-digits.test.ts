import { describe, expect, test } from "bun:test"

import {
  normalizePersianDigit,
  normalizePersianDigits,
} from "./normalize-persian-digits"

describe("normalizePersianDigits", () => {
  test("converts each Persian digit ۰-۹ to its ASCII counterpart", () => {
    expect(normalizePersianDigits("۰۱۲۳۴۵۶۷۸۹")).toBe("0123456789")
  })

  test("converts Arabic-Indic digits ٠-٩ to their ASCII counterparts", () => {
    expect(normalizePersianDigits("٠١٢٣٤٥٦٧٨٩")).toBe("0123456789")
  })

  test("normalizes digits inside mixed Persian text without touching the letters", () => {
    expect(normalizePersianDigits("قیمت ۱۲۳٬۰۰۰ تومان")).toBe(
      "قیمت 123٬000 تومان"
    )
  })

  test("leaves ASCII digits, letters and other characters untouched", () => {
    expect(normalizePersianDigits("Order 42 – 5% off")).toBe(
      "Order 42 – 5% off"
    )
  })

  test("returns an empty string for empty input", () => {
    expect(normalizePersianDigits("")).toBe("")
  })

  test("is idempotent", () => {
    const once = normalizePersianDigits("۰۴۹۹۳۷۰۸۹۹")
    expect(normalizePersianDigits(once)).toBe(once)
  })

  test("keeps the Arabic decimal/thousands separators as they are", () => {
    // ٬ (U+066C) and ٫ (U+066B) are separators, not digits - only the digits map.
    expect(normalizePersianDigits("۱٬۲۳۴")).toBe("1٬234")
    expect(normalizePersianDigits("۳٫۵")).toBe("3٫5")
  })
})

describe("normalizePersianDigit", () => {
  test("maps a single Persian digit", () => {
    expect(normalizePersianDigit("۵")).toBe("5")
  })

  test("maps a single Arabic-Indic digit", () => {
    expect(normalizePersianDigit("٥")).toBe("5")
  })

  test("returns undefined for input that is not a Persian/Arabic-Indic digit", () => {
    // Documented behaviour: unlike `normalizePersianDigits`, the single-character
    // helper has no fallback - callers must treat `undefined` as "not a digit".
    expect(normalizePersianDigit("5")).toBeUndefined()
    expect(normalizePersianDigit("")).toBeUndefined()
    expect(normalizePersianDigit("ا")).toBeUndefined()
  })
})
