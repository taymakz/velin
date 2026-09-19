"use client"

import * as React from "react"

/**
 * Tracks whether a horizontal scroller has content cut off at its start or
 * end edge, so an edge fade can be applied *only* where something is actually
 * hidden - a strip that fully fits (or is scrolled to one end) stays crisp
 * instead of dimming both sides unconditionally.
 *
 * Returns the ref to attach to the scrollable element plus `start`/`end`
 * flags for the `scroll-fade-start` / `scroll-fade-end` mask utilities
 * (RTL-aware: "start" is the right edge in RTL layouts). Re-measures on
 * scroll, resize and content-width changes.
 */
export function useEdgeFade<Element extends HTMLElement = HTMLDivElement>(): [
  React.RefObject<Element | null>,
  { start: boolean; end: boolean },
] {
  const ref = React.useRef<Element | null>(null)
  const [fades, setFades] = React.useState({ start: false, end: false })

  React.useEffect(() => {
    const element = ref.current
    if (!element) return

    const measure = () => {
      // RTL scrollers report negative scrollLeft ranges; normalizing through
      // Math.abs makes both directions read identically.
      const distance = Math.abs(element.scrollLeft)
      const max = element.scrollWidth - element.clientWidth
      const overflowEnd = max > 1 && distance < max - 1
      const overflowStart = max > 1 && distance > 1
      setFades((prev) =>
        prev.start === overflowStart && prev.end === overflowEnd
          ? prev
          : { start: overflowStart, end: overflowEnd }
      )
    }

    measure()
    element.addEventListener("scroll", measure, { passive: true })
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    // Content width changes (tab label fonts, tabs added) also move the edges.
    for (const child of element.children) {
      observer.observe(child)
    }
    return () => {
      element.removeEventListener("scroll", measure)
      observer.disconnect()
    }
  }, [])

  return [ref, fades]
}
