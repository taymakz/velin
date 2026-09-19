import { resetMockDb } from "@/lib/mock/db"

/** The mock session marker - the visitor stays signed in across a reset. */
export const SESSION_STORAGE_KEY = "velin_session"

/**
 * Demo data is everything the app persists under `velin-*` / `velin.*`,
 * except the session marker. UI preferences (`platform-settings`,
 * `delivery-settings`, `interface-preferences`) are deliberately preserved:
 * they belong to the person, not to the demo dataset. The push-permission
 * mirror (`push-notifications-enabled`) matches neither, so it survives too.
 */
export function isDemoDataKey(key: string): boolean {
  return /^velin[.-]/.test(key) && key !== SESSION_STORAGE_KEY
}

/** Every demo-data key currently in storage (order is not significant). */
export function demoDataKeys(storage: Storage): string[] {
  const keys: string[] = []
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index)
    if (key !== null && isDemoDataKey(key)) keys.push(key)
  }
  return keys
}

/**
 * Wipes local demo data and reseeds the mock DB, then reloads: every store
 * memoises its state for the tab's lifetime, so a reload is the honest way to
 * show the pristine demo (and it also clears the react-query cache).
 */
export function resetDemoData(): void {
  if (typeof window === "undefined") return
  for (const key of demoDataKeys(window.localStorage)) {
    try {
      window.localStorage.removeItem(key)
    } catch {
      // Blocked storage: nothing to clear.
    }
  }
  resetMockDb()
  window.location.reload()
}
