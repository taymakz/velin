import { describe, expect, test } from "bun:test"

import { sanitizeDownloadName } from "./download-name"

describe("sanitizeDownloadName", () => {
  test("a normal order id round-trips unchanged", () => {
    expect(sanitizeDownloadName("ord-0042")).toBe("ord-0042")
  })

  test("path traversal is reduced to safe characters", () => {
    const out = sanitizeDownloadName("ord/../../etc/passwd")
    expect(out).toBe("ord....etcpasswd")
    expect(out).not.toContain("/")
  })

  test("quotes and newlines are stripped", () => {
    expect(sanitizeDownloadName('a"b\nc')).toBe("abc")
  })

  test("an empty value falls back", () => {
    expect(sanitizeDownloadName("", "order")).toBe("order")
  })

  test("a long value is truncated to 60 characters", () => {
    expect(sanitizeDownloadName("a".repeat(200))).toHaveLength(60)
  })
})
