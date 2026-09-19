import * as React from "react"

/**
 * Smooth-scrolls `targetRef` into view (top edge) immediately whenever the
 * page index or size actually changes - value-compared, so StrictMode's
 * dev double-effect and the initial render never yank the scroll (mount
 * stays put; page changes only). Honors `prefers-reduced-motion`. Pair
 * with `scroll-mt-*` on the target so sticky chrome (e.g. the page
 * header) doesn't cover it.
 *
 * Plus a guarded backup: submitting while the keyboard is still animating
 * in (notably the instant single-digit jump) resizes the viewport
 * mid-flight and aborts the smooth scroll. Shortly after - once layout
 * settles - re-assert, unless already parked at the target (within a few
 * px of the scroll-mt offset).
 */

// Long enough to outlast keyboard open/dismiss animations (~300ms), short
// enough to feel instant. Tune here if devices disagree.
const SETTLE_MS = 350
export function useScrollToTopOnPageChange<T extends HTMLElement>(
  targetRef: React.RefObject<T | null>,
  pageIndex: number,
  pageSize: number
) {
  const prevRef = React.useRef({ pageIndex, pageSize })
  // Backup timer lives outside the effect cleanup cycle: tying it to the
  // effect would drop it on StrictMode's dev remount (cleanup runs, effect
  // early-returns on unchanged deps). Cleared on unmount only.
  const backupRef = React.useRef<number | null>(null)
  React.useEffect(
    () => () => {
      if (backupRef.current) window.clearTimeout(backupRef.current)
    },
    []
  )
  React.useEffect(() => {
    const prev = prevRef.current
    if (prev.pageIndex === pageIndex && prev.pageSize === pageSize) {
      return
    }
    prevRef.current = { pageIndex, pageSize }
    const behavior =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth"
    targetRef.current?.scrollIntoView({ behavior, block: "start" })
    if (backupRef.current) window.clearTimeout(backupRef.current)
    backupRef.current = window.setTimeout(() => {
      const el = targetRef.current
      if (!el || typeof window === "undefined") return
      // scroll-mt-16 parks the target ~64px below the viewport top; anything
      // else means the smooth attempt died mid-flight - finish the job.
      if (Math.abs(el.getBoundingClientRect().top - 64) > 8) {
        el.scrollIntoView({ behavior, block: "start" })
      }
    }, SETTLE_MS)
  }, [targetRef, pageIndex, pageSize])
}
