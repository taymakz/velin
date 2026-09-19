"use client"

import * as React from "react"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

function getPromptEvent(): BeforeInstallPromptEvent | null {
  return (
    (window as unknown as { __velinInstallPrompt?: BeforeInstallPromptEvent })
      .__velinInstallPrompt ?? null
  )
}

/** Captures `beforeinstallprompt` once per session. The install menu item
    reads this - it only renders while installation is actually available. */

// There is NO service worker in this template (plans/026, Path A): the old
// `public/sw.js` advertised offline support it never provided and cached
// static chunks in front of the HTTP cache's year-long immutable headers.
// This component therefore does two things only:
//   1. captures `beforeinstallprompt` (the install affordance - Chromium
//      fires it for manifest+HTTPS without a worker on current versions),
//   2. unregisters any worker left over from a browser that visited a build
//      that still had one, so stale caches can never serve pages.
// The template has no offline support; adding a worker again is a deliberate
// decision (see plans/026 - Path B or a toolkit such as Serwist).
export function PwaRegister() {
  React.useEffect(() => {
    if (!("serviceWorker" in navigator)) return
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      ;(
        window as unknown as { __velinInstallPrompt?: BeforeInstallPromptEvent }
      ).__velinInstallPrompt = event as BeforeInstallPromptEvent
      window.dispatchEvent(new Event("velin:installable"))
    }
    const onAppInstalled = () => {
      const w = window as unknown as {
        __velinInstallPrompt?: BeforeInstallPromptEvent
      }
      w.__velinInstallPrompt = undefined
      window.dispatchEvent(new Event("velin:installable"))
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt)
    window.addEventListener("appinstalled", onAppInstalled)
    let cancelled = false
    // Remove any leftover worker from a previous build of this template so
    // its caches can never serve stale pages.
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        if (cancelled) return
        return Promise.all(registrations.map((r) => r.unregister()))
      })
      .catch(() => {})
    return () => {
      cancelled = true
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt)
      window.removeEventListener("appinstalled", onAppInstalled)
    }
  }, [])

  return null
}

export function usePwaInstall(): {
  canInstall: boolean
  install: () => void
} {
  const [canInstall, setCanInstall] = React.useState(false)

  React.useEffect(() => {
    const sync = () => setCanInstall(getPromptEvent() !== null)
    sync()
    window.addEventListener("velin:installable", sync)
    return () => window.removeEventListener("velin:installable", sync)
  }, [])

  const install = React.useCallback(() => {
    void getPromptEvent()?.prompt()
  }, [])

  return { canInstall, install }
}
