import { describe, expect, test } from "bun:test"

import { toLatinSlug, toPersianSlug } from "./persian-slug"

describe("toPersianSlug", () => {
  test("keeps Persian script and joins words with a dash", () => {
    expect(toPersianSlug("راهنمای خرید گوشی موبایل")).toBe(
      "راهنمای-خرید-گوشی-موبایل"
    )
  })

  test("drops the zero-width non-joiner rather than treating it as a separator", () => {
    expect(toPersianSlug("بهترین لپ‌تاپ های Gaming 2024")).toBe(
      "بهترین-لپتاپ-های-gaming-2024"
    )
  })

  test("converts Persian digits to ASCII", () => {
    expect(toPersianSlug("مقاله ۱۲۳")).toBe("مقاله-123")
  })

  test("lowercases the Latin portion", () => {
    expect(toPersianSlug("Gaming LAPTOP")).toBe("gaming-laptop")
  })

  test("collapses whitespace runs and trims", () => {
    expect(toPersianSlug("  چطور   کیک، بپزیم؟!  ")).toBe("چطور-کیک-بپزیم")
  })

  test("strips punctuation that has no place in a URL", () => {
    // The em dash and the parentheses are dropped; the surrounding spaces are
    // already separators, so the result does not gain extra dashes.
    expect(toPersianSlug("قیمت (تومان) - ۱۲٪ تخفیف")).toBe(
      "قیمت-تومان-12-تخفیف"
    )
  })

  test("folds Arabic-form characters to their Persian forms", () => {
    expect(toPersianSlug("كتاب")).toBe("کتاب")
    expect(toPersianSlug("يك")).toBe("یک")
  })

  test("collapses repeated separators, including underscores in the input", () => {
    expect(toPersianSlug("a---b")).toBe("a-b")
    expect(toPersianSlug("a___b")).toBe("a-b")
    expect(toPersianSlug("-a-")).toBe("a")
  })

  test("supports a custom separator", () => {
    expect(toPersianSlug("سلام دنیا", { separator: "_" })).toBe("سلام_دنیا")
  })

  test("keeps Persian digits when normalizeDigits is false", () => {
    expect(toPersianSlug("مقاله ۱۲۳", { normalizeDigits: false })).toBe(
      "مقاله-۱۲۳"
    )
  })

  test("is idempotent", () => {
    for (const input of [
      "راهنمای خرید گوشی موبایل",
      "بهترین لپ‌تاپ های Gaming 2024",
      "  چطور   کیک، بپزیم؟!  ",
      "مقاله ۱۲۳",
    ]) {
      const once = toPersianSlug(input)
      expect(toPersianSlug(once)).toBe(once)
    }
  })

  test("returns an empty string when nothing slug-worthy is left", () => {
    expect(toPersianSlug("")).toBe("")
    expect(toPersianSlug("   ")).toBe("")
    expect(toPersianSlug("؟!،…")).toBe("")
  })
})

describe("toLatinSlug", () => {
  test("transliterates Persian to ASCII", () => {
    expect(toLatinSlug("سلام دنیا")).toBe("slam-dnya")
  })

  test("produces only ASCII characters", () => {
    const slug = toLatinSlug("راهنمای خرید گوشی موبایل ۱۲۳")
    expect(slug).toMatch(/^[a-z0-9-]+$/)
  })

  test("accepts the same options as toPersianSlug", () => {
    expect(toLatinSlug("سلام دنیا", { separator: "_" })).toBe("slam_dnya")
  })
})
