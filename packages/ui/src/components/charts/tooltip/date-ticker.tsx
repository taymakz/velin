"use client"

import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useSpring,
} from "motion/react"
import { memo, useEffect, useMemo, useRef } from "react"

const TICKER_ITEM_HEIGHT = 24
/** Full scroll stacks are skipped above this count - single label + instant updates. */
const COMPACT_TICKER_THRESHOLD = 60

const TICKER_SHELL_CLASS =
  "overflow-hidden rounded-full bg-zinc-900 px-4 py-1 text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900"

export interface DateTickerProps {
  currentIndex: number
  labels: string[]
  visible: boolean
}

/**
 * Decides whether a label set can be split into two independently animated
 * stacks - the "month stays put while the day rolls" date behaviour.
 *
 * Only a genuinely repeating pair qualifies: every label is exactly two
 * whitespace-separated tokens and one of those positions holds still across
 * consecutive rows (the month in "Sep 12" / "۱۲ شهریور"). Anything else must
 * be rendered whole - splitting an arbitrary label like "لپتاپ و کامپیوتر"
 * into word columns drops the third word, and strands short words such as "و"
 * in a column sized by its widest sibling, which reads as a huge gap.
 */
function splitRepeatingLabels(labels: string[]) {
  if (labels.length < 3) {
    return null
  }

  const tokens = labels.map((label) => label.trim().split(/\s+/))
  if (tokens.some((parts) => parts.length !== 2)) {
    return null
  }

  const countRuns = (position: 0 | 1) => {
    let runs = 0
    let previous: string | null = null
    for (const parts of tokens) {
      const value = parts[position] ?? ""
      if (value !== previous) {
        runs += 1
        previous = value
      }
    }
    return runs
  }

  const runsAtFirst = countRuns(0)
  const runsAtSecond = countRuns(1)
  const stableIndex = runsAtFirst <= runsAtSecond ? 0 : 1
  const stableRuns = Math.min(runsAtFirst, runsAtSecond)

  // With dates the stable token spans a whole run of rows; two tokens that
  // merely happen to be present in every label (distinct names, say) do not.
  if (stableRuns > Math.max(2, Math.floor(tokens.length / 3))) {
    return null
  }

  return {
    tokens,
    stableIndex,
    rollingIndex: (stableIndex === 0 ? 1 : 0) as 0 | 1,
  }
}

const DateTickerCompact = memo(function DateTickerCompact({
  currentIndex,
  labels,
}: Omit<DateTickerProps, "visible">) {
  const label = labels[currentIndex] ?? labels[0] ?? ""

  return (
    <div className={TICKER_SHELL_CLASS}>
      <div className="flex h-6 items-center justify-center">
        <span className="text-sm font-medium whitespace-nowrap">{label}</span>
      </div>
    </div>
  )
})

/**
 * Whole-label ticker for arbitrary labels (category names, stores, …). The
 * pill hugs the label exactly, so nothing is ever padded out to the width of
 * a longer sibling, and the only motion is a short vertical slide on change.
 */
const DateTickerRolling = memo(function DateTickerRolling({
  currentIndex,
  labels,
}: Omit<DateTickerProps, "visible">) {
  const lastIndex = Math.max(labels.length - 1, 0)
  const index = Math.min(Math.max(currentIndex, 0), lastIndex)
  const label = labels[index] ?? labels[0] ?? ""
  const reduceMotion = useReducedMotion()

  return (
    <div className={TICKER_SHELL_CLASS}>
      <div className="relative h-6 overflow-hidden">
        {reduceMotion ? (
          <div className="flex h-6 items-center justify-center">
            <span className="text-sm font-medium whitespace-nowrap">
              {label}
            </span>
          </div>
        ) : (
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="flex h-6 items-center justify-center"
              exit={{ opacity: 0, y: -TICKER_ITEM_HEIGHT }}
              initial={{ opacity: 0, y: TICKER_ITEM_HEIGHT }}
              key={`${label}::${index}`}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              <span className="text-sm font-medium whitespace-nowrap">
                {label}
              </span>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  )
})

const DateTickerInner = memo(function DateTickerInner({
  currentIndex,
  split,
}: Omit<DateTickerProps, "visible" | "labels"> & {
  split: NonNullable<ReturnType<typeof splitRepeatingLabels>>
}) {
  const { tokens, stableIndex, rollingIndex } = split

  const rollingValues = useMemo(
    () => tokens.map((parts) => parts[rollingIndex] ?? ""),
    [tokens, rollingIndex]
  )

  // Stable segments: one entry per consecutive run (month → next month → …),
  // keyed by the index the run starts at.
  const stableSegments = useMemo(() => {
    const segments: { value: string; key: string; startIndex: number }[] = []

    tokens.forEach((parts, index) => {
      const value = parts[stableIndex] ?? ""
      const previous = segments.at(-1)
      if (!previous || previous.value !== value) {
        segments.push({ value, key: `${value}-${index}`, startIndex: index })
      }
    })

    return segments
  }, [tokens, stableIndex])

  // Index into stableSegments for the current data point.
  const currentSegmentIndex = useMemo(() => {
    if (currentIndex < 0 || currentIndex >= rollingValues.length) {
      return 0
    }
    for (let i = stableSegments.length - 1; i >= 0; i--) {
      const segment = stableSegments[i]
      if (segment && segment.startIndex <= currentIndex) {
        return i
      }
    }
    return 0
  }, [currentIndex, rollingValues.length, stableSegments])

  const rollingY = useSpring(0, { stiffness: 400, damping: 35 })
  const stableY = useSpring(0, { stiffness: 400, damping: 35 })

  rollingY.set(-currentIndex * TICKER_ITEM_HEIGHT)

  // The stable stack parks on the run that contains the current row and only
  // springs to the next one when that run changes (a new month, say) - so it
  // holds still while the rolling stack moves row by row. First placement
  // jumps rather than animating through every earlier run.
  const hasPlacedStableRef = useRef(false)
  useEffect(() => {
    const target = -currentSegmentIndex * TICKER_ITEM_HEIGHT
    if (!hasPlacedStableRef.current) {
      hasPlacedStableRef.current = true
      stableY.jump(target)
      return
    }
    stableY.set(target)
  }, [stableY, currentSegmentIndex])

  // The token that holds still across a run (the month in "Sep 12" /
  // "۱۲ شهریور").
  const stableColumn = (
    <div className="relative h-6 overflow-hidden">
      <motion.div className="flex flex-col" style={{ y: stableY }}>
        {stableSegments.map((segment) => (
          <div
            className="flex h-6 shrink-0 items-center justify-center"
            key={segment.key}
          >
            <span className="text-sm font-medium whitespace-nowrap">
              {segment.value}
            </span>
          </div>
        ))}
      </motion.div>
    </div>
  )

  // The token that changes on every row (the day).
  const rollingColumn = (
    <div className="relative h-6 overflow-hidden">
      <motion.div className="flex flex-col" style={{ y: rollingY }}>
        {rollingValues.map((value, index) => (
          <div
            className="flex h-6 shrink-0 items-center justify-center"
            key={`${value}::${index}`}
          >
            <span className="text-sm font-medium whitespace-nowrap">
              {value}
            </span>
          </div>
        ))}
      </motion.div>
    </div>
  )

  return (
    <div className={TICKER_SHELL_CLASS}>
      <div className="relative h-6 overflow-hidden">
        {/* Keep the label's own token order - Persian dates read day first
            ("۱۲ شهریور"), month-first formats read the other way round. */}
        <div className="flex items-center justify-center gap-1">
          {stableIndex === 0 ? (
            <>
              {stableColumn}
              {rollingColumn}
            </>
          ) : (
            <>
              {rollingColumn}
              {stableColumn}
            </>
          )}
        </div>
      </div>
    </div>
  )
})

export function DateTicker({ currentIndex, labels, visible }: DateTickerProps) {
  if (!visible || labels.length === 0) {
    return null
  }

  if (labels.length > COMPACT_TICKER_THRESHOLD) {
    return <DateTickerCompact currentIndex={currentIndex} labels={labels} />
  }

  const split = splitRepeatingLabels(labels)

  return split ? (
    <DateTickerInner currentIndex={currentIndex} split={split} />
  ) : (
    <DateTickerRolling currentIndex={currentIndex} labels={labels} />
  )
}

DateTicker.displayName = "DateTicker"

export default DateTicker
