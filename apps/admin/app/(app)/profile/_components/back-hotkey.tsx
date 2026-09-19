"use client"

import { useRouter } from "next/navigation"

import { useHotkeys } from "@workspace/ui/hooks/use-hotkey"

/** Profile-area "back to app" shortcut (advertised on the sidebar back
    button): `Ctrl+Esc`, plus plain `Esc` when nothing else can consume it.
    Note: Windows reserves Ctrl+Esc for the Start menu, so the OS swallows
    that chord there - plain Esc is the reliable path on Windows. */
export function ProfileBackHotkey() {
  const router = useRouter()

  useHotkeys([
    {
      keys: ["escape"],
      handler: () => router.push("/"),
      skipWhenOverlayOpen: true,
      shouldFire: (event) => !event.metaKey,
    },
  ])

  return null
}
