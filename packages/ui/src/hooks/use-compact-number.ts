"use client"

import * as React from "react"

import { toFaCompact, toFaNumber } from "@workspace/ui/lib/format"

/**
 * Compact Persian number for dense KPI cells: `6439673575` becomes
 * `۶ میلیارد`. Memoized; also reports the full grouped digits and whether
 * anything was actually compacted, so callers can tooltip the exact value.
 */
export function useCompactNumber(value: number): {
  /** Display text - compact units above a thousand, full digits below. */
  text: string
  /** Full grouped Persian digits, for tooltips. */
  full: string
  /** True when `text` is a rounded unit rather than the exact value. */
  compacted: boolean
} {
  return React.useMemo(() => {
    const full = toFaNumber(value)
    const text = toFaCompact(value)
    return { text, full, compacted: text !== full }
  }, [value])
}
