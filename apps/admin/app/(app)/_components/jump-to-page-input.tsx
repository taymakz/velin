"use client"

import * as React from "react"

import { Input } from "@workspace/ui/components/input"
import { toFa } from "@workspace/ui/lib/format"

/** Jump-to-page numeric input for paginated views. Persian (and Latin)
    digits are accepted; submitting clamps to [1, pageCount]. Commits on
    Enter, on blur, immediately when the range is a single digit (1–9
    pages - one keystroke is the whole answer), or automatically after
    `delayMs` of inactivity so the user can just type and wait. */
export function JumpToPageInput({
  page,
  pageCount,
  onGoToPage,
  delayMs = 1000,
}: {
  /** Current page, 1-based - shown as the placeholder. */
  page: number
  pageCount: number
  onGoToPage: (page: number) => void
  delayMs?: number
}) {
  const [jump, setJump] = React.useState<string>("")
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const clearTimer = React.useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  // A pending debounce must not fire after unmount.
  React.useEffect(() => clearTimer, [clearTimer])

  const parsePage = (value: string): number | null => {
    const latin = value.replace(/[۰-۹]/g, (d) =>
      String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    )
    const n = Number.parseInt(latin, 10)
    return Number.isFinite(n) ? n : null
  }

  const commit = (value: string) => {
    clearTimer()
    const n = parsePage(value)
    if (n !== null) {
      onGoToPage(Math.min(Math.max(1, n), Math.max(1, pageCount)))
      // Release focus right away so the browser stops pinning the input
      // in view; the page-change hook re-asserts the table-top scroll
      // after layout settles if the smooth attempt got aborted.
      inputRef.current?.blur()
    }
    setJump("")
  }

  const handleChange = (value: string) => {
    setJump(value)
    clearTimer()
    // Only arm the auto-submit for something that parses - deleting text
    // mid-edit shouldn't wipe the field after a second. The typed value is
    // passed explicitly: the timer would otherwise see a stale `jump`.
    if (parsePage(value) === null) return
    // Single-digit ranges need no wait: the first keystroke is already a
    // complete page number, so submit (and blur) right away.
    if (pageCount < 10) {
      commit(value)
      return
    }
    timerRef.current = setTimeout(() => commit(value), delayMs)
  }

  return (
    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
      پرش به
      <Input
        ref={inputRef}
        value={jump}
        onChange={(e) => handleChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit(jump)
        }}
        onBlur={() => {
          if (jump) commit(jump)
        }}
        inputMode="numeric"
        aria-label="شماره صفحه"
        placeholder={toFa(page)}
        className="h-8 w-16 text-center tabular-nums"
      />
    </span>
  )
}
