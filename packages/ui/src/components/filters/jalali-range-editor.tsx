"use client"

import { Button } from "@workspace/ui/components/button"
import { Calendar } from "@workspace/ui/components/calendar"
import {
  formatDate,
  toggleRangeSelection,
  type DateRange,
} from "@workspace/ui/lib/persian-date"
import type { FilterEditorProps } from "@workspace/ui/components/filters/filters-types"

function toDate(value: unknown): Date | undefined {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value
  if (typeof value === "string") {
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }
  return undefined
}

/**
 * Shamsi membership-range editor for the reui filter bar. The rule value is
 * a [from, to] tuple of Dates; Apply stays disabled until both ends are set.
 */
export function JalaliRangeEditor({
  value,
  onValueChange,
  commit,
  cancel,
  back,
  host,
  labels,
}: FilterEditorProps) {
  const values = Array.isArray(value) ? value : []
  const from = toDate(values[0])
  const to = toDate(values[1])
  const range: DateRange | undefined = from ? { from, to } : undefined
  const complete = from !== undefined && to !== undefined

  return (
    // Focus is left to the popover: the calendar is pointer-driven and needs
    // no programmatic initial focus.
    <div className="flex min-w-0 flex-col">
      <Calendar
        mode="range"
        selected={range}
        onSelect={(_next, day) => {
          const next = toggleRangeSelection(
            range ?? { from: undefined, to: undefined },
            day
          )
          onValueChange([next.from ?? null, next.to ?? null])
        }}
        className="p-2"
      />
      {from ? (
        <div className="border-t px-3 py-2 text-xs text-muted-foreground tabular-nums">
          {formatDate(from, "yyyy/MM/dd")}
          {to ? ` تا ${formatDate(to, "yyyy/MM/dd")}` : " تا …"}
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-2 border-t p-2">
        {host === "create" ? (
          <Button variant="ghost" size="sm" onClick={() => back()}>
            {labels.back}
          </Button>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" onClick={() => cancel()}>
            {labels.discard}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={!complete}
            onClick={() => {
              if (complete) commit([from, to])
            }}
          >
            {labels.apply}
          </Button>
        </div>
      </div>
    </div>
  )
}
