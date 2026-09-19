"use client"

// Live notification stream - MOCK. There is no backend, so there is no
// /api/me/ws socket: the real server pushes a "notification" frame that
// invalidates the notifications query (badge + panel refetch with fresh
// data); here the same invalidation is simulated on an interval, so the
// badge and panel stay fresh against the localStorage demo DB. Toasts for
// genuinely new notifications come from the mock actions themselves.
//
// Mounted once inside the authenticated (app) subtree.

import { useEffect } from "react"
import { useQueryClient } from "@tanstack/react-query"

const POLL_INTERVAL_MS = 15_000

export function NotificationStream() {
  const queryClient = useQueryClient()

  useEffect(() => {
    const timer = setInterval(() => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] })
    }, POLL_INTERVAL_MS)

    // Refetch when the tab becomes visible again: stale while backgrounded.
    function onVisible() {
      if (document.visibilityState === "visible") {
        void queryClient.invalidateQueries({ queryKey: ["notifications"] })
      }
    }
    document.addEventListener("visibilitychange", onVisible)

    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [queryClient])

  return null
}
