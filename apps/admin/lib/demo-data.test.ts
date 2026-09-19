import { describe, expect, test } from "bun:test"

import {
  clearStoredValues,
  installBrowserStorage,
  localStorageStub,
  seedStoredValue,
} from "../test/setup"
import { demoDataKeys, isDemoDataKey } from "./demo-data"

describe("isDemoDataKey", () => {
  test("registry and mock keys are demo data", () => {
    expect(isDemoDataKey("velin.products.v1")).toBe(true)
    expect(isDemoDataKey("velin.mock.db.v1")).toBe(true)
    expect(isDemoDataKey("velin-api-keys")).toBe(true)
    expect(isDemoDataKey("velin-billing")).toBe(true)
    expect(isDemoDataKey("velin.blog.autosave.v1")).toBe(true)
  })

  test("the session and preference keys are not demo data", () => {
    expect(isDemoDataKey("velin_session")).toBe(false)
    expect(isDemoDataKey("platform-settings")).toBe(false)
    expect(isDemoDataKey("interface-preferences")).toBe(false)
    expect(isDemoDataKey("delivery-settings")).toBe(false)
    expect(isDemoDataKey("push-notifications-enabled")).toBe(false)
  })

  test("unrelated keys are not demo data", () => {
    expect(isDemoDataKey("theme")).toBe(false)
    expect(isDemoDataKey("some-key")).toBe(false)
  })
})

describe("demoDataKeys", () => {
  test("returns exactly the demo keys currently in storage", () => {
    installBrowserStorage()
    clearStoredValues()
    seedStoredValue("velin.products.v1", "{}")
    seedStoredValue("velin.orders.v1", "{}")
    seedStoredValue("velin-api-keys", "[]")
    seedStoredValue("velin_session", "demo:09121234567")
    seedStoredValue("platform-settings", "{}")

    const keys = demoDataKeys(localStorageStub)
    expect(keys.sort()).toEqual([
      "velin-api-keys",
      "velin.orders.v1",
      "velin.products.v1",
    ])
  })
})
