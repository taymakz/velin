"use client"

import { useEffect } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { isDataStorageEventKey } from "@/lib/cross-tab"

/** Another tab changed demo data → refetch everything this tab is showing.
    Coarse on purpose: a storage event only fires for real foreign writes. */
export function DataSync() {
  const queryClient = useQueryClient()
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (isDataStorageEventKey(event.key)) void queryClient.invalidateQueries()
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [queryClient])
  return null
}
