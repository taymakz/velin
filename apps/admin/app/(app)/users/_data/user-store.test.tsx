// Reactivity contract for the user store: `patchUser` must wake `useUser`
// readers in the same tick. Regression test - patching used to mutate the
// live object and emit before the revision cache invalidated, so subscribers
// re-read a stale snapshot and never re-rendered (role/status selects on
// the security tab stayed put).
import { describe, expect, test } from "bun:test"
import * as React from "react"
import { createRoot } from "react-dom/client"

import {
  clearStoredValues,
  installBrowserStorage,
} from "../../../../test/setup"

import type { User } from "./users"

type StoreModule = typeof import("./user-store")

let caseId = 0

async function freshStore(): Promise<StoreModule> {
  installBrowserStorage()
  clearStoredValues()
  caseId += 1
  const specifier = `./user-store?case=${caseId}`
  return (await import(specifier)) as StoreModule
}

;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

describe("user store reactivity", () => {
  test("patchUser re-renders useUser readers", async () => {
    const store = await freshStore()
    const seen: (string | undefined)[] = []

    function Reader({ id, initial }: { id: string; initial: User }) {
      const user = store.useUser(id, initial)
      seen.push(user?.status)
      return null
    }

    const initial = store.findStoredUserById("usr-9001")
    expect(initial?.status).toBe("active")

    const container = document.createElement("div")
    document.body.appendChild(container)
    const root = createRoot(container)
    try {
      await React.act(async () => {
        root.render(<Reader id="usr-9001" initial={initial!} />)
      })
      expect(seen.at(-1)).toBe("active")
      await React.act(async () => {
        store.patchUser("usr-9001", { status: "blocked" })
      })
      expect(seen.at(-1)).toBe("blocked")
      expect(store.findStoredUserById("usr-9001")?.status).toBe("blocked")
    } finally {
      await React.act(async () => root.unmount())
      container.remove()
    }
  })
})
