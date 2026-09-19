"use client"

// Keeps the document title in sync with unread notifications: a count
// prefix like «(3) کاربران» while anything is unread, and the bare page
// title once everything is read. The base title comes from each page's
// `metadata.title` (Next applies it to document.title); this component only
// manages the prefix, re-deriving the base whenever navigation swaps titles.

import { useEffect } from "react"
import { usePathname } from "next/navigation"

import { useUnreadCount } from "@/components/layout/notification-store"

export function PageTitleSync() {
  const pathname = usePathname()
  const unread = useUnreadCount()

  useEffect(() => {
    // Strip any previous prefix, then re-apply for the current count.
    const base = document.title.replace(/^\([^)]*\)\s*/, "")
    document.title = unread > 0 ? `(${unread}) ${base}` : base
  }, [unread, pathname])

  return null
}
