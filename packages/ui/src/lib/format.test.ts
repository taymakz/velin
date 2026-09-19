import { describe, expect, test } from "bun:test"

import {
  formatPhone,
  toEnDigits,
  toFa,
  toFaCompact,
  toFaNumber,
} from "./format"

describe("toFa", () => {
  test("converts ASCII digits in a number", () => {
    expect(toFa(123)).toBe("۱۲۳")
    expect(toFa(0)).toBe("۰")
  })

  test("converts ASCII digits in a string", () => {
    expect(toFa("2024")).toBe("۲۰۲۴")
  })

  test("keeps the sign and any non-digit characters", () => {
    expect(toFa(-5)).toBe("-۵")
    expect(toFa("۱۲")).toBe("۱۲")
  })
})

describe("toFaNumber", () => {
  test("groups with thousands separators, then Persianizes the digits", () => {
    expect(toFaNumber(1234567)).toBe("۱,۲۳۴,۵۶۷")
  })

  test("keeps the minus sign", () => {
    expect(toFaNumber(-1234)).toBe("-۱,۲۳۴")
  })

  test("handles zero and small numbers", () => {
    expect(toFaNumber(0)).toBe("۰")
    expect(toFaNumber(999)).toBe("۹۹۹")
  })

  test("documents the separator it actually uses", () => {
    // The grouping formatter is en-US, so the thousands separator is an ASCII
    // comma (U+002C) - not the Persian thousands separator ٬ (U+066C) used
    // elsewhere in the UI.
    expect(toFaNumber(1000)).toContain(",")
    expect(toFaNumber(1000)).not.toContain("٬")
  })
})

describe("toEnDigits", () => {
  test("converts Persian digits to ASCII", () => {
    expect(toEnDigits("۱۲۳")).toBe("123")
  })

  test("converts Arabic-Indic digits to ASCII", () => {
    expect(toEnDigits("٠١٢")).toBe("012")
  })

  test("leaves other characters alone", () => {
    // Despite the docstring ("strip the rest"), non-digits are preserved -
    // callers that need digits only apply their own filter.
    expect(toEnDigits("abc۱۲")).toBe("abc12")
    expect(toEnDigits("۰۹۱۲ ۱۲۳ ۴۵۶۷")).toBe("0912 123 4567")
  })
})

describe("formatPhone", () => {
  test("groups an 11-digit number as 4-3-4 in Persian digits", () => {
    expect(formatPhone("09121234567")).toBe("۰۹۱۲ ۱۲۳ ۴۵۶۷")
  })

  test("accepts +98, 98 and 0098 prefixes", () => {
    expect(formatPhone("+989121234567")).toBe("۰۹۱۲ ۱۲۳ ۴۵۶۷")
    expect(formatPhone("989121234567")).toBe("۰۹۱۲ ۱۲۳ ۴۵۶۷")
    expect(formatPhone("00989121234567")).toBe("۰۹۱۲ ۱۲۳ ۴۵۶۷")
  })

  test("accepts Persian digits and separators", () => {
    expect(formatPhone("۰۹۱۲۱۲۳۴۵۶۷")).toBe("۰۹۱۲ ۱۲۳ ۴۵۶۷")
    expect(formatPhone("+98 912 123 4567")).toBe("۰۹۱۲ ۱۲۳ ۴۵۶۷")
  })

  test("falls back to plain Persian digits for anything else", () => {
    expect(formatPhone("12345")).toBe("۱۲۳۴۵")
    expect(formatPhone("")).toBe("")
  })
})

describe("toFaCompact", () => {
  test("rounds billions to whole units", () => {
    expect(toFaCompact(6439673575)).toBe("۶ میلیارد")
    expect(toFaCompact(1500000000)).toBe("۲ میلیارد")
  })

  test("rounds millions and thousands to whole units", () => {
    expect(toFaCompact(2500000)).toBe("۳ میلیون")
    expect(toFaCompact(1400)).toBe("۱ هزار")
  })

  test("renders small numbers in full", () => {
    expect(toFaCompact(999)).toBe("۹۹۹")
    expect(toFaCompact(0)).toBe("۰")
  })

  test("keeps the sign and guards non-finite input", () => {
    expect(toFaCompact(-2500000)).toBe("-۳ میلیون")
    expect(toFaCompact(Number.NaN)).toBe("۰")
  })
})
