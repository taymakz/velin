import { describe, expect, test } from "bun:test"

import { validateEnv } from "./env"

describe("validateEnv", () => {
  test("unset and empty are legal (documented fallback applies)", () => {
    expect(validateEnv({})).toEqual([])
    expect(validateEnv({ NEXT_PUBLIC_STOREFRONT_URL: undefined })).toEqual([])
    expect(validateEnv({ NEXT_PUBLIC_STOREFRONT_URL: "  " })).toEqual([])
  })

  test("a valid http(s) URL passes", () => {
    expect(
      validateEnv({ NEXT_PUBLIC_STOREFRONT_URL: "https://velin.shop" })
    ).toEqual([])
    expect(
      validateEnv({ NEXT_PUBLIC_STOREFRONT_URL: "http://localhost:3000" })
    ).toEqual([])
  })

  test("a malformed URL is a structured issue", () => {
    const issues = validateEnv({
      NEXT_PUBLIC_STOREFRONT_URL: "not-a-url",
    })
    expect(issues).toHaveLength(1)
    expect(issues[0]!.variable).toBe("NEXT_PUBLIC_STOREFRONT_URL")
    expect(issues[0]!.problem).toContain("not a valid URL")
  })

  test("a wrong protocol is a structured issue", () => {
    const issues = validateEnv({
      NEXT_PUBLIC_STOREFRONT_URL: "ftp://velin.shop",
    })
    expect(issues).toHaveLength(1)
    expect(issues[0]!.problem).toContain("http(s)")
  })
})
