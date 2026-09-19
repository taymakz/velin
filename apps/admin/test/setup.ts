/**
 * Shared test setup for `apps/admin`.
 *
 * This suite runs in plain Bun — no DOM environment. Every
 * `_data/*-store.ts` module reaches for `window.localStorage` at read/write
 * time and falls back to its seed data when `window` is undefined, so a store
 * can only be exercised end to end once `window.localStorage` exists.
 *
 * Keep this file dependency-free and under ~40 lines: it is the whole
 * environment, and a bigger one would need a real DOM (jsdom) instead.
 *
 * Import it *before* a store module, then seed the payload you want the store
 * to read:
 *
 * ```ts
 * installBrowserStorage()
 * seedStoredValue("velin.products.v1", JSON.stringify(state))
 * const store = await import("./product-store?case=1")
 * ```
 */

const entries = new Map<string, string>()

const storageListeners = new Set<(event: { key: string | null }) => void>()

/** Registry shared by the stub window and the DOM preload, so `storage`
    listeners land in one place whichever environment registered them. */
export function addStorageListener(
  listener: (event: { key: string | null }) => void
) {
  storageListeners.add(listener)
}

export function removeStorageListener(
  listener: (event: { key: string | null }) => void
) {
  storageListeners.delete(listener)
}

/** Fires a `storage` event at whatever the process has registered —
    simulates another tab writing the same key. */
export function emitStorageEvent(key: string | null) {
  for (const listener of [...storageListeners]) listener({ key })
}

/** Minimal in-memory `Storage`. */
export const localStorageStub = {
  get length() {
    return entries.size
  },
  clear() {
    entries.clear()
  },
  getItem(key: string) {
    return entries.get(key) ?? null
  },
  key(index: number) {
    return [...entries.keys()][index] ?? null
  },
  removeItem(key: string) {
    entries.delete(key)
  },
  setItem(key: string, value: string) {
    entries.set(key, String(value))
  },
} as unknown as Storage

type StorageListener = (event: { key: string | null }) => void

/** Gives the process a `window` with just enough of a DOM to run a store. */
export function installBrowserStorage() {
  if (typeof globalThis.window !== "undefined") return
  globalThis.window = {
    localStorage: localStorageStub,
    addEventListener(type: string, listener: StorageListener) {
      if (type === "storage") addStorageListener(listener)
    },
    removeEventListener(type: string, listener: StorageListener) {
      if (type === "storage") removeStorageListener(listener)
    },
    dispatchEvent(event: { key: string | null }) {
      for (const listener of [...storageListeners]) listener(event)
      return true
    },
  } as unknown as Window & typeof globalThis
}

/** Writes a raw payload the way a browser would have left it behind. */
export function seedStoredValue(key: string, raw: string) {
  localStorageStub.setItem(key, raw)
}

/** Reads back what the module under test persisted. */
export function readStoredValue(key: string) {
  return localStorageStub.getItem(key)
}

/** Clears every stored key, so one case cannot leak into the next. */
export function clearStoredValues() {
  localStorageStub.clear()
}
