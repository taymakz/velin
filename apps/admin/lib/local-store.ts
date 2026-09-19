/* One localStorage store core for the settings modules: memory copy,
   pub-sub, revision-cached JSON snapshots and cross-tab `storage` sync.
   Modules keep their exported names and delegate here (plan 007). */

export type LocalStore<T> = {
  /** Parsed value: memory copy, else storage, else `fallback`. Memoised. */
  read: () => T
  /** Persist + keep the memory copy + notify subscribers. */
  write: (value: T) => void
  subscribe: (listener: () => void) => () => void
  /** Revision-cached JSON, stable between writes. */
  getSnapshot: () => string
  getServerSnapshot: () => string
  /** Drop the memo, re-read storage, notify. Used by cross-tab sync + resets. */
  refresh: () => void
}

let storageListenerInstalled = false
const registry = new Map<string, { refresh: () => void }>()

function installStorageListener() {
  if (storageListenerInstalled) return
  if (typeof window === "undefined" || !window.addEventListener) return
  storageListenerInstalled = true
  window.addEventListener("storage", (event: StorageEvent) => {
    const key = event.key
    if (key === null) {
      // Another tab called localStorage.clear() - refresh every store.
      for (const entry of registry.values()) entry.refresh()
      return
    }
    registry.get(key)?.refresh()
  })
}

export function createLocalStore<T>(config: {
  storageKey: string
  /** Parsed value from a raw JSON payload; null when absent/garbage. */
  parse: (raw: unknown) => T | null
  fallback: T
}): LocalStore<T> {
  const listeners = new Set<() => void>()
  let memory: T | null = null
  let loaded = false
  let cached: string | null = null

  function readFromStorage(): T | null {
    if (typeof window === "undefined") return null
    try {
      const raw = window.localStorage.getItem(config.storageKey)
      if (raw === null) return null
      return config.parse(JSON.parse(raw))
    } catch {
      return null // corrupt payload or blocked storage
    }
  }

  function read(): T {
    if (!loaded) {
      memory = readFromStorage() ?? config.fallback
      loaded = true
    }
    return memory as T
  }

  function notify() {
    for (const listener of [...listeners]) listener()
  }

  function refresh() {
    loaded = false
    cached = null
    notify()
  }

  const store: LocalStore<T> = {
    read,
    write(value) {
      memory = value
      loaded = true
      cached = null
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(config.storageKey, JSON.stringify(value))
        } catch {
          // Quota/private mode - the memory copy keeps the UI truthful.
        }
      }
      notify()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getSnapshot() {
      if (cached === null) cached = JSON.stringify(read())
      return cached
    },
    getServerSnapshot() {
      return JSON.stringify(config.fallback)
    },
    refresh,
  }

  installStorageListener()
  registry.set(config.storageKey, store)
  return store
}
