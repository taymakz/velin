"use client"

import * as React from "react"
import { useSyncExternalStore } from "react"

import {
  defaultPlatformSettings,
  getPlatformSettingsSnapshot,
  getServerPlatformSettingsSnapshot,
  savePlatformSettings,
  subscribePlatformSettings,
  type PlatformSettings,
} from "@/lib/platform-settings"

/** Live platform settings (server snapshot = defaults, so no hydration
    mismatch); `update` persists a patch and re-renders every subscriber. */
export function usePlatformSettings(): [
  PlatformSettings,
  (patch: Partial<PlatformSettings>) => void,
] {
  const snapshot = useSyncExternalStore(
    subscribePlatformSettings,
    getPlatformSettingsSnapshot,
    getServerPlatformSettingsSnapshot
  )
  const settings = React.useMemo(
    (): PlatformSettings => ({
      ...defaultPlatformSettings,
      ...(JSON.parse(snapshot) as Partial<PlatformSettings>),
    }),
    [snapshot]
  )
  return [settings, savePlatformSettings]
}
