"use client"

import * as React from "react"

import type { MediaItem } from "../_data/media"

/** Warm the browser cache with the first screenful of thumbs during idle
    time (see body). Extracted from MediaGallery to keep the component
    readable. */
export function useThumbWarmup(items: MediaItem[]) {
  React.useEffect(() => {
    // Effects never run on the server, so no SSR guard is needed here.
    const connection =
      "connection" in navigator
        ? (navigator.connection as
            { saveData?: boolean; effectiveType?: string } | undefined)
        : undefined
    if (
      connection?.saveData ||
      connection?.effectiveType === "slow-2g" ||
      connection?.effectiveType === "2g"
    ) {
      return () => {}
    }
    let cancelled = false
    let index = 0
    let idleId = 0
    let timeoutId: number | undefined
    const targets = items.slice(0, 24)
    const warm = (deadline?: IdleDeadline) => {
      if (cancelled) return
      const step = deadline && !deadline.didTimeout ? 6 : 2
      for (let i = 0; i < step && index < targets.length; i++, index++) {
        const img = new window.Image()
        img.decoding = "async"
        img.src = targets[index]!.thumb
      }
      if (index < targets.length) schedule()
    }
    const schedule = () => {
      if (cancelled) return
      const requestIdle = window.requestIdleCallback as
        typeof window.requestIdleCallback | undefined
      if (requestIdle) {
        idleId = requestIdle(warm, { timeout: 2000 })
      } else {
        timeoutId = window.setTimeout(() => warm(), 200)
      }
    }
    schedule()
    return () => {
      cancelled = true
      window.cancelIdleCallback?.(idleId)
      window.clearTimeout(timeoutId)
    }
  }, [items])
}
