"use client"

import { TriangleAlert } from "lucide-react"

/** One-line fallback for a dashboard section whose query failed, so a broken
    endpoint retries visibly instead of leaving a skeleton shimmering forever. */
export function DashboardSectionError({ label }: { label: string }) {
  return (
    <p className="flex items-center gap-2 px-1 py-2 text-xs text-muted-foreground">
      <TriangleAlert
        aria-hidden="true"
        className="size-3.5 shrink-0 text-destructive"
      />
      {label} بارگذاری نشد.
    </p>
  )
}
