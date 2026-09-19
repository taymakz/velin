"use client"

import * as React from "react"

import { applyPreferences, readPreferences } from "@/lib/preferences"

/** Re-applies the stored interface preferences on the client after
    hydration. The blocking script in the root layout already set them
    pre-paint; this covers hydration re-renders wiping dataset changes. */
export function PreferencesSync() {
  React.useEffect(() => {
    applyPreferences(readPreferences())
  }, [])

  return null
}
