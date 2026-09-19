import * as React from "react"

import { CircleDashedIcon } from "lucide-react"

import { cn } from "@workspace/ui/lib/utils"
import { dotChipClass } from "../_lib/dot-chip"

/** One KPI tile of a `KpiGrid`: label + tinted icon chip, big tabular value,
    and a footer row with the hint and a faint dashed circle. Shared by the
    analytics/fees/reconciliation/tax views. */
export function KpiStatCard({
  label,
  value,
  hint,
  dot,
  icon,
}: {
  label: string
  value: React.ReactNode
  /** Muted footer text, e.g. the period the value covers. */
  hint?: string
  /** Legacy status-dot class; converted to the chip tint when no `icon`
      tint is given explicitly. */
  dot?: string
  /** Optional icon rendered inside the tinted chip. */
  icon?: React.ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-2 px-4 pt-3">
        <span className="truncate text-xss text-muted-foreground">{label}</span>
        <span
          className={cn(
            "inline-flex size-6 shrink-0 items-center justify-center rounded-md [&>svg]:size-3.5",
            dotChipClass(dot)
          )}
        >
          {icon ?? (
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-current"
            />
          )}
        </span>
      </div>
      <div className="truncate px-4 text-xl leading-none font-semibold tabular-nums">
        {value}
      </div>
      <div className="flex items-center justify-between gap-2 px-4 pb-3">
        {hint ? (
          <span className="truncate text-xss text-muted-foreground">
            {hint}
          </span>
        ) : null}
        <CircleDashedIcon
          aria-hidden="true"
          className={cn("size-4 text-muted-foreground/50", !hint && "ms-auto")}
        />
      </div>
    </div>
  )
}
