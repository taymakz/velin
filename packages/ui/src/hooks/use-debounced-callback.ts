"use client"

import { useCallback, useEffect, useRef } from "react"

export type DebouncedCallback<Args extends unknown[]> = {
  /** Queue a call through the debounce pipeline (delay + optional maxWait). */
  call: (...args: Args) => void
  /** Runs any pending call immediately, discarding the remaining delay. */
  flush: () => void
  /** Drops the pending call without running it. */
  cancel: () => void
}

export type UseDebouncedCallbackOptions = {
  /** Delay between the last call and the invocation, in milliseconds. */
  delay: number
  /**
   * Upper bound on how long the invocation may be delayed, in milliseconds.
   * Continuous calls fire at most once per `maxWait` window instead of never.
   */
  maxWait?: number
}

/**
 * Returns a stable, debounced wrapper around `callback` with lodash-style
 * `maxWait` semantics: each call resets the trailing `delay` timer, but the
 * callback is guaranteed to run at least once every `maxWait` milliseconds
 * under continuous input.
 *
 * The wrapper reads the *latest* `callback` on every render, so it can be
 * recreated freely (with fresh closure values) without disturbing pending
 * timers. Use `.flush()` to submit on blur and `.cancel()` to drop a pending
 * call.
 */
export function useDebouncedCallback<Args extends unknown[]>(
  callback: (...args: Args) => void,
  { delay, maxWait }: UseDebouncedCallbackOptions
): DebouncedCallback<Args> {
  const callbackRef = useRef(callback)
  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  const delayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const maxWaitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingArgsRef = useRef<Args | null>(null)

  const clearDelay = useCallback(() => {
    if (delayTimerRef.current !== null) {
      clearTimeout(delayTimerRef.current)
      delayTimerRef.current = null
    }
  }, [])

  const clearMaxWait = useCallback(() => {
    if (maxWaitTimerRef.current !== null) {
      clearTimeout(maxWaitTimerRef.current)
      maxWaitTimerRef.current = null
    }
  }, [])

  const invoke = useCallback(() => {
    clearDelay()
    clearMaxWait()

    if (pendingArgsRef.current === null) return

    const args = pendingArgsRef.current
    pendingArgsRef.current = null
    callbackRef.current(...args)
  }, [clearDelay, clearMaxWait])

  useEffect(
    () => () => {
      clearDelay()
      clearMaxWait()
    },
    [clearDelay, clearMaxWait]
  )

  const debounced = useCallback(
    (...args: Args) => {
      pendingArgsRef.current = args

      clearDelay()
      delayTimerRef.current = setTimeout(invoke, delay)

      // Fire at least once per `maxWait` window under continuous input, like
      // lodash's debounce(maxWait). Only one cap timer is ever wired up; a
      // fresh one starts after the previous invocation settles.
      if (
        maxWait !== undefined &&
        maxWait > 0 &&
        maxWaitTimerRef.current === null
      ) {
        maxWaitTimerRef.current = setTimeout(invoke, maxWait)
      }
    },
    [clearDelay, delay, invoke, maxWait]
  )

  const flush = useCallback(() => {
    invoke()
  }, [invoke])

  const cancel = useCallback(() => {
    clearDelay()
    clearMaxWait()
    pendingArgsRef.current = null
  }, [clearDelay, clearMaxWait])

  return { call: debounced, flush, cancel }
}
