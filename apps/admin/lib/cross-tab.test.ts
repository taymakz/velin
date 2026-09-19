import { describe, expect, test } from "bun:test"

import { isDataStorageEventKey } from "./cross-tab"

describe("isDataStorageEventKey", () => {
  test("a full clear invalidates everything", () => {
    expect(isDataStorageEventKey(null)).toBe(true)
  })

  test("domain registries are data", () => {
    expect(isDataStorageEventKey("velin.products.v1")).toBe(true)
  })

  test("unprefixed settings modules are data", () => {
    expect(isDataStorageEventKey("platform-settings")).toBe(true)
    expect(isDataStorageEventKey("delivery-settings")).toBe(true)
    expect(isDataStorageEventKey("interface-preferences")).toBe(true)
  })

  test("the session marker is not data", () => {
    expect(isDataStorageEventKey("velin_session")).toBe(false)
  })

  test("unrelated keys are not data", () => {
    expect(isDataStorageEventKey("some-unrelated-key")).toBe(false)
  })
})
