"use client"

import * as React from "react"
import { useSyncExternalStore } from "react"

import {
  defaultDeliverySettings,
  getDeliverySettingsSnapshot,
  getServerDeliverySettingsSnapshot,
  saveDeliverySettings,
  subscribeDeliverySettings,
  type DeliverySettings,
} from "@/lib/delivery-settings"

/** Live delivery settings (server snapshot = defaults, so no hydration
    mismatch); `save` persists and re-renders every subscriber. */
export function useDeliverySettings(): [
  DeliverySettings,
  (settings: DeliverySettings) => void,
] {
  const snapshot = useSyncExternalStore(
    subscribeDeliverySettings,
    getDeliverySettingsSnapshot,
    getServerDeliverySettingsSnapshot
  )
  const settings = React.useMemo(
    (): DeliverySettings => ({
      ...defaultDeliverySettings,
      ...(JSON.parse(snapshot) as Partial<DeliverySettings>),
    }),
    [snapshot]
  )
  return [settings, saveDeliverySettings]
}
