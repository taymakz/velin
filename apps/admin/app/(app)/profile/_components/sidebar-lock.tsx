"use client"

import * as React from "react"

import { useSidebar } from "@workspace/ui/components/sidebar"

/** Profile section pins the sidebar open on desktop (lg+): collapse
    attempts (Ctrl+B, rail, trigger, peek clone) are no-ops while the lock
    is registered, and the rail is hidden via the `sidebar-locked` class on
    <html> (see ui globals.css). Mobile keeps the normal Sheet flow. */
export function ProfileSidebarLock() {
  const { isMobile, open, setOpen, setLocked } = useSidebar()

  // Register the lock with the sidebar context so toggle attempts are
  // blocked at the source instead of animating out and being re-armed.
  React.useEffect(() => {
    setLocked(!isMobile)
    return () => setLocked(false)
  }, [isMobile, setLocked])

  // Safety net for arriving with a persisted collapsed state (cookie): the
  // lock alone can't open it - this re-arms once on entry.
  React.useEffect(() => {
    if (!isMobile && !open) setOpen(true)
  }, [isMobile, open, setOpen])

  React.useEffect(() => {
    document.documentElement.classList.add("sidebar-locked")
    return () => document.documentElement.classList.remove("sidebar-locked")
  }, [])

  return null
}
