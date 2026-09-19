"use client"

import * as React from "react"
import { useSyncExternalStore } from "react"

import { Badge } from "@workspace/ui/components/badge"
import { Switch } from "@workspace/ui/components/switch"
import { toastManager } from "@workspace/ui/components/toast"

import { SectionCard, SectionRow } from "@/components/section"

/** Push notifications are a browser capability; the opt-in state persists
    in localStorage while the actual permission lives with the browser. */
const PUSH_KEY = "push-notifications-enabled"

const listeners = new Set<() => void>()

/* Last written value - same session-only fallback as lib/preferences:
   guarantees the toggle flips even when localStorage throws on read. */
let memoryPush: boolean | null = null

function readPushEnabled(): boolean {
  if (typeof window === "undefined") return false
  try {
    const raw = window.localStorage.getItem(PUSH_KEY)
    if (raw === null) return memoryPush ?? false
    return raw === "1"
  } catch {
    // Storage unavailable - fall back to the session value.
    return memoryPush ?? false
  }
}

function savePushEnabled(enabled: boolean) {
  memoryPush = enabled
  try {
    if (enabled) {
      window.localStorage.setItem(PUSH_KEY, "1")
    } else {
      window.localStorage.removeItem(PUSH_KEY)
    }
  } catch {
    // Storage unavailable - state stays in-memory for this session.
  }
  for (const listener of listeners) {
    listener()
  }
}

function usePushEnabled(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => readPushEnabled(),
    () => false
  )
}

/** Never fires - only provides the stable subscribe reference
    useSyncExternalStore requires. */
const subscribeNoop = () => () => {}

/** Browser capability as store state: server snapshot is false (matching
    SSR), the client snapshot reads the real value after hydration - so the
    branch never differs between server render and hydration. */
function useNotificationSupported(): boolean {
  return useSyncExternalStore(
    subscribeNoop,
    () => typeof window !== "undefined" && "Notification" in window,
    () => false
  )
}

export function PushNotificationsCard() {
  const supported = useNotificationSupported()

  const enabled = usePushEnabled()
  const [pending, setPending] = React.useState(false)

  const toggle = async (checked: boolean) => {
    if (checked) {
      setPending(true)
      try {
        const permission = await Notification.requestPermission()
        if (permission !== "granted") {
          toastManager.add({
            id: "push-permission-error",
            title: "اجازه اعلان مرورگر داده نشد",
            type: "error",
          })
          return
        }
        savePushEnabled(true)
      } finally {
        setPending(false)
      }
    } else {
      savePushEnabled(false)
    }
  }

  if (!supported) {
    return (
      <SectionCard>
        <SectionRow
          label="اعلان مرورگر"
          badge={<Badge variant="secondary">پشتیبانی نمی‌شود</Badge>}
          description="مرورگر شما از اعلان‌های فشاری پشتیبانی نمی‌کند."
        />
      </SectionCard>
    )
  }

  return (
    <SectionCard>
      <SectionRow
        label="اعلان مرورگر"
        badge={
          enabled && Notification.permission === "denied" ? (
            <Badge variant="destructive">مسدود شده</Badge>
          ) : null
        }
      >
        <Switch
          checked={enabled}
          disabled={pending}
          onCheckedChange={(checked) => void toggle(checked === true)}
        />
      </SectionRow>
    </SectionCard>
  )
}
