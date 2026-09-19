// DOM preload for bun test (plan 022) — registered via apps/admin/bunfig.toml
// `[test] preload`, so it runs before any test file's module code.
//
// happy-dom's GlobalRegistrator was chosen over jsdom for speed; it provides
// document/window/localStorage. One adjustment on top of it: the repo's store
// tests seed through test/setup.ts's Map-backed `localStorageStub`, so the
// registrator's own localStorage is REPLACED with that stub — DOM tests and
// plain store tests then read the same storage and stay interoperable.
// This is the only global the harness owns beyond the DOM itself; anything
// else a test needs (fetch, matchMedia, observers), it stubs locally.
import { GlobalRegistrator } from "@happy-dom/global-registrator"

import {
  addStorageListener,
  localStorageStub,
  removeStorageListener,
} from "./setup"

GlobalRegistrator.register()

Object.defineProperty(globalThis, "localStorage", {
  value: localStorageStub,
  configurable: true,
})

// Route `storage` listeners through the shared stub registry (see above), so
// `emitStorageEvent` reaches stores whether the environment is the stub
// window or the DOM.
type StorageListener = Parameters<typeof addStorageListener>[0]

Object.defineProperty(globalThis.window, "addEventListener", {
  value(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions
  ) {
    if (type === "storage") {
      addStorageListener(listener as unknown as StorageListener)
      return
    }
    EventTarget.prototype.addEventListener.call(
      globalThis.window,
      type,
      listener,
      options
    )
  },
  configurable: true,
})
Object.defineProperty(globalThis.window, "removeEventListener", {
  value(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions
  ) {
    if (type === "storage") {
      removeStorageListener(listener as unknown as StorageListener)
      return
    }
    EventTarget.prototype.removeEventListener.call(
      globalThis.window,
      type,
      listener,
      options
    )
  },
  configurable: true,
})
