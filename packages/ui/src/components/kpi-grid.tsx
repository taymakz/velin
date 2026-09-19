import * as React from "react"

import { cn } from "@workspace/ui/lib/utils"

export type KpiGridVariant = "charts" | "widgets"

/**
 * Responsive grid for KPI tiles. Supports 1-4 tiles: the column ladder
 * grows 1 → 2 → 4 across sm/xl but caps at the tile count, so no
 * empty tracks - and no orphan tile alone in a last row - ever render.
 *
 * - `charts`: detached cards with a real gap - every tile is its own
 *   `rounded-xl bg-card shadow-xs` surface, no joined panel, no `::after`
 *   dividers.
 * - `widgets`: one joined SectionCard-style `bg-card` surface with the
 *   inset `::after` hairline under every tile and an inset `::before`
 *   vertical seam on the end edge of every tile - both toggled per
 *   breakpoint through arbitrary nth-child values so only dividers
 *   between rows (horizontal) and between columns (vertical) render.
 */
const columnsByCount: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 md:grid-cols-3",
  // 4 tiles skip the 3-col step on purpose: 3+1 would strand one tile alone
  // in the last row. 2-col pairs below xl, a single row of 4 at xl.
  4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
}

const AFTER_BASE =
  "*:relative [&>*:not(:last-child)]:after:absolute [&>*:not(:last-child)]:after:inset-x-4 [&>*:not(:last-child)]:after:bottom-0 [&>*:not(:last-child)]:after:h-px [&>*:not(:last-child)]:after:bg-border/33 [&>*:not(:last-child)]:after:content-['']"

const BEFORE_BASE =
  "*:before:absolute *:before:content-[''] *:before:bg-border/33 *:before:w-px *:before:inset-e-0 *:before:inset-y-4 *:before:hidden"

const separatorsByCount: Record<number, string> = {
  1: "",
  // 2 tiles: stacked at base keeps the hairline; a single row from sm up
  // hides it and shows the column seam on tile 1 instead.
  2: `${AFTER_BASE} sm:*:after:hidden ${BEFORE_BASE} sm:[&>*:nth-child(1)]:before:block`,
  // 3 tiles: rows [1,2],[3] need no change at sm; a single row from md up
  // hides all hairlines and shows the column seams on tiles 1-2 instead.
  3: `${AFTER_BASE} md:*:after:hidden ${BEFORE_BASE} sm:[&>*:nth-child(1)]:before:block md:[&>*:nth-child(2)]:before:block`,
  // 4 tiles: 2-col pairs below xl, a single row of 4 at xl. Tile 3's
  // hairline hides from sm up to (but not including) xl; all three hide at
  // xl. Seams sit on row-start tiles (odd) from sm up, plus tile 2 at xl.
  // Show/hide ranges are max-scoped (sm:max-xl:) so at most one display
  // rule ever applies per tile - plain sm:/md:/xl: overrides lost to
  // source order in the compiled CSS (the md re-show beat the xl hide and
  // left a stray hairline under tile 3 on wide screens).
  4: `${AFTER_BASE} sm:max-xl:[&>*:nth-child(3)]:after:hidden xl:[&>*:nth-child(-n+3)]:after:hidden ${BEFORE_BASE} sm:[&>*:nth-child(odd)]:before:block xl:[&>*:nth-child(2)]:before:block`,
}

export function KpiGrid({
  children,
  variant = "charts",
  className,
}: {
  children: React.ReactNode
  variant?: KpiGridVariant
  className?: string
}) {
  const count = Math.min(Math.max(React.Children.count(children), 1), 4)
  return (
    <div
      className={cn(
        "grid",
        columnsByCount[count],
        variant === "charts"
          ? "gap-2 *:rounded-lg *:bg-card *:shadow-xs"
          : "overflow-hidden rounded-lg bg-card shadow-xs",
        variant === "widgets" && separatorsByCount[count],
        className
      )}
    >
      {children}
    </div>
  )
}
