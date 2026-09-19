import { describe, expect, test } from "bun:test"

import { escapeCsvCell, toCsv } from "./csv"

describe("escapeCsvCell", () => {
  test("a plain value is unchanged", () => {
    expect(escapeCsvCell("مهدی رضایی")).toBe("مهدی رضایی")
  })

  test("a value with a comma is quoted", () => {
    expect(escapeCsvCell("a,b")).toBe('"a,b"')
  })

  test("a value with a double quote is quoted and doubled", () => {
    expect(escapeCsvCell('a"b')).toBe('"a""b"')
  })

  test("a value with a newline is quoted", () => {
    expect(escapeCsvCell("a\nb")).toBe('"a\nb"')
  })

  test.each(["=1+1", "+1", "-1", "@SUM(A1)", "\tcmd"])(
    "formula leader %j is neutralised",
    (value) => {
      expect(escapeCsvCell(value).startsWith("'")).toBe(true)
    }
  )

  test("a leading CR is quoted around the apostrophe prefix", () => {
    // CR also triggers quoting, so the apostrophe lands inside the quotes -
    // the cell content still starts with `'` and stays text in Excel.
    expect(escapeCsvCell("\rcmd")).toBe('"\'\rcmd"')
  })

  test("HTML is not altered - this is CSV, not HTML", () => {
    expect(escapeCsvCell("<script>alert(1)</script>")).toBe(
      "<script>alert(1)</script>"
    )
  })
})

describe("toCsv", () => {
  const columns = [
    { key: "name", label: "نام" },
    { key: "total", label: "مبلغ" },
  ]

  test("byte-identical output for formula-leader-free data", () => {
    const rows = [
      { name: "مهدی رضایی", total: "۱۲٬۰۰۰" },
      { name: "نگار سلطانی", total: "۹۵۰" },
    ]
    expect(toCsv(columns, rows)).toBe(
      "\ufeffنام,مبلغ\nمهدی رضایی,۱۲٬۰۰۰\nنگار سلطانی,۹۵۰"
    )
  })

  test("starts with the BOM, one line per row", () => {
    const csv = toCsv(columns, [
      { name: "a,b", total: "=1" },
      { name: "c", total: "2" },
    ])
    expect(csv.startsWith("\ufeff")).toBe(true)
    expect(csv.split("\n")).toHaveLength(3)
  })

  test("an empty rows array yields just the BOM + header", () => {
    expect(toCsv(columns, [])).toBe("\ufeffنام,مبلغ")
  })
})
