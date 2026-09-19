import * as React from "react"

import { SidebarToggle } from "@/components/layout/sidebar-toggle"
import { TodayDate } from "@/components/layout/today-date"
import { cn } from "@workspace/ui/lib/utils"

/** Sticky toolbar at the top of the page content: sidebar toggle, title,
    then optional page-specific actions passed as children on the end side. */
export function PageHeader({
  title,
  children,
  className,
  showDate = false,
}: {
  title: string
  children?: React.ReactNode
  className?: string
  /** Only the dashboard shows the date chip. */
  showDate?: boolean
}) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-11 shrink-0 items-center border-b border-border/60 bg-background-2 px-2",
        className
      )}
    >
      <div className="flex min-w-0 grow items-center">
        <SidebarToggle />
        <div className="flex min-w-0 items-center ps-2.5 pe-1">
          <h2 className="min-w-0 shrink truncate text-sm leading-normal font-medium">
            {title}
          </h2>
          {showDate && (
            <TodayDate className="ms-3 hidden shrink-0 text-xs text-muted-foreground md:inline" />
          )}
        </div>
      </div>
      {children && (
        <div className="flex shrink-0 items-center gap-1">{children}</div>
      )}
    </header>
  )
}
