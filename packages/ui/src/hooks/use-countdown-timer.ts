"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { toFa } from "@workspace/ui/lib/format"

type UseCountdownTimerOptions = {
  onComplete?: () => void
}

/**
 * Countdown timer for OTP/resend flows, with two usage styles:
 *
 * 1. Keyed/auto-start: `useCountdownTimer(120, key)` starts a 120s countdown
 *    and restarts it whenever `key` changes. `durationSeconds === 0` keeps
 *    the timer idle.
 * 2. Imperative: `useCountdownTimer()` returns `start/stop/reset` to drive
 *    the countdown manually.
 */
export function useCountdownTimer(
  durationSeconds?: number,
  restartKey?: string | number,
  { onComplete }: UseCountdownTimerOptions = {}
) {
  const intervalRef = useRef<number | null>(null)
  // Single source of truth: the epoch-ms deadline. Everything else
  // (secondsLeft, isRunning, formatted) derives from it, so no prop-change
  // state syncing and no duplicate state to keep in step.
  const [deadline, setDeadline] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  const clearTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const stop = useCallback(() => {
    clearTimer()
    setDeadline(null)
  }, [clearTimer])

  const start = useCallback(
    (duration: number, onCompleteOverride?: () => void) => {
      const nextSeconds = Math.max(0, Math.floor(duration))

      clearTimer()
      if (nextSeconds <= 0) {
        setDeadline(null)
        ;(onCompleteOverride ?? onCompleteRef.current)?.()
        return
      }

      const nextDeadline = Date.now() + nextSeconds * 1000
      setNow(Date.now())
      setDeadline(nextDeadline)

      const tick = () => {
        const current = Date.now()
        setNow(current)
        if (current >= nextDeadline) {
          clearTimer()
          setDeadline(null)
          ;(onCompleteOverride ?? onCompleteRef.current)?.()
        }
      }

      tick()
      intervalRef.current = window.setInterval(tick, 1000)
    },
    [clearTimer]
  )

  const reset = useCallback(() => {
    stop()
  }, [stop])

  // Keyed mode: (re)start whenever the duration or key changes. A duration
  // of 0 means "no active challenge" - keep the timer idle.
  useEffect(() => {
    if (durationSeconds === undefined) return
    if (durationSeconds > 0) {
      start(durationSeconds)
    } else {
      stop()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationSeconds, restartKey])

  useEffect(() => () => clearTimer(), [clearTimer])

  const secondsLeft =
    deadline === null ? 0 : Math.max(0, Math.ceil((deadline - now) / 1000))
  const isRunning = deadline !== null

  /** Remaining time as m:ss, Persian digits (e.g. «۱:۵۹»). */
  const formatted = toFa(
    `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`
  )

  return {
    secondsLeft,
    isRunning,
    /** Alias of `isRunning` used by the OTP/resend UIs. */
    running: isRunning,
    formatted,
    start,
    reset,
    stop,
  }
}
