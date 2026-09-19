import { beforeAll, describe, expect, test } from "bun:test"

import {
  clearStoredValues,
  emitStorageEvent,
  installBrowserStorage,
  seedStoredValue,
} from "../../test/setup"

beforeAll(() => {
  installBrowserStorage()
})

describe("mock db cross-tab cache", () => {
  test("a foreign write to the DB key drops the parsed cache", async () => {
    clearStoredValues()
    // First getMockDb() registers the storage listener and caches the copy.
    const specifier = "./db?case=1"
    const { getMockDb } = (await import(specifier)) as typeof import("./db")
    seedStoredValue("velin.mock.db.v1", JSON.stringify({ marker: "first" }))
    const first = getMockDb() as unknown as { marker?: string }
    expect(first.marker).toBe("first")

    // Another tab rewrites the DB and fires the event.
    seedStoredValue("velin.mock.db.v1", JSON.stringify({ marker: "second" }))
    emitStorageEvent("velin.mock.db.v1")
    const second = getMockDb() as unknown as { marker?: string }
    expect(second.marker).toBe("second")
  })
})
