import { describe, expect, test } from "bun:test"

import {
  clearStoredValues,
  emitStorageEvent,
  installBrowserStorage,
  readStoredValue,
  seedStoredValue,
} from "../test/setup"
import { createLocalStore } from "./local-store"

interface Payload {
  value: string
}

const fallback: Payload = { value: "پیش‌فرض" }

function makeStore(key: string) {
  let parseCalls = 0
  const store = createLocalStore<Payload>({
    storageKey: key,
    parse: (raw) => {
      parseCalls += 1
      if (
        typeof raw !== "object" ||
        raw === null ||
        typeof (raw as Payload).value !== "string"
      ) {
        return null
      }
      return raw as Payload
    },
    fallback,
  })
  return { store, parseCalls: () => parseCalls }
}

describe("createLocalStore", () => {
  test("read() returns fallback when nothing is stored", () => {
    installBrowserStorage()
    clearStoredValues()
    const { store } = makeStore("k1")
    expect(store.read()).toBe(fallback)
  })

  test("read() returns fallback when the payload is not JSON", () => {
    installBrowserStorage()
    clearStoredValues()
    seedStoredValue("k2", "not json")
    const { store } = makeStore("k2")
    expect(store.read()).toBe(fallback)
  })

  test("parse runs once per revision - reads are memoised", () => {
    installBrowserStorage()
    clearStoredValues()
    seedStoredValue("k3", JSON.stringify({ value: "یک" }))
    const { store, parseCalls } = makeStore("k3")
    expect(store.read().value).toBe("یک")
    expect(store.read().value).toBe("یک")
    expect(parseCalls()).toBe(1)
  })

  test("write() persists and notifies exactly once", () => {
    installBrowserStorage()
    clearStoredValues()
    const { store } = makeStore("k4")
    let notifications = 0
    const unsubscribe = store.subscribe(() => {
      notifications += 1
    })
    store.write({ value: "دو" })
    expect(readStoredValue("k4")).toBe(JSON.stringify({ value: "دو" }))
    expect(notifications).toBe(1)
    unsubscribe()
  })

  test("getSnapshot is stable across reads and changes on write/refresh", () => {
    installBrowserStorage()
    clearStoredValues()
    seedStoredValue("k5", JSON.stringify({ value: "سه" }))
    const { store } = makeStore("k5")
    const first = store.getSnapshot()
    expect(store.getSnapshot()).toBe(first)
    store.write({ value: "چهار" })
    expect(store.getSnapshot()).not.toBe(first)
    // Another tab rewrites the key, then fires the storage event.
    seedStoredValue("k5", JSON.stringify({ value: "پنج" }))
    store.getSnapshot() // cache the pre-refresh value
    emitStorageEvent("k5")
    expect(store.getSnapshot()).toBe(JSON.stringify({ value: "پنج" }))
  })

  test("a foreign key does not notify; null key refreshes", () => {
    installBrowserStorage()
    clearStoredValues()
    const { store } = makeStore("k6")
    let notifications = 0
    const unsubscribe = store.subscribe(() => {
      notifications += 1
    })
    emitStorageEvent("some-other-key")
    expect(notifications).toBe(0)
    emitStorageEvent(null)
    expect(notifications).toBe(1)
    unsubscribe()
  })

  test("a throwing setItem still leaves the new value readable", () => {
    installBrowserStorage()
    clearStoredValues()
    const { store } = makeStore("k7")
    const stub = window.localStorage as unknown as {
      setItem: (key: string, value: string) => void
    }
    const original = stub.setItem
    stub.setItem = () => {
      throw new Error("quota exceeded")
    }
    try {
      store.write({ value: "شش" })
    } finally {
      stub.setItem = original
    }
    expect(store.read().value).toBe("شش")
  })
})
