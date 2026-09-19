"use client"

import * as React from "react"

import type { MediaItem } from "../_data/media"

// Layout effects must run before paint to avoid a shifted first frame, but
// they warn during SSR - this picks the right hook per environment.
const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

export const MASONRY = { minColumnWidth: 208, maxColumns: 5, gap: 12 } as const

/** The app's main scroll container. */
export function useAppScrollParent() {
  const [scroller, setScroller] = React.useState<HTMLElement | null>(null)
  useIsomorphicLayoutEffect(() => {
    setScroller(document.querySelector<HTMLElement>("main.content-scroll"))
  }, [])
  return scroller
}

/** Column layout for the media masonry: measures the container, derives the
    column count and per-cell width, and exposes a stable size estimator for
    the virtualizer. Re-measures when `measureKey` changes - the Filters bar
    above can grow/shrink (chips wrap) without resizing this container, so its
    own observer would never refire - yet every virtual offset and the content
    height depend on this margin. */
export function useMasonryLayout({
  scrollParent,
  measureKey,
}: {
  scrollParent: HTMLElement | null
  measureKey: string
}) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [layout, setLayout] = React.useState({
    width: 0,
    scrollMargin: 0,
    measured: false,
  })

  // Measure in a layout effect (before paint) so the virtualizer mounts with
  // the real column count and offset. Mounting first with a 1-column guess /
  // margin 0 and correcting after paint is a visible layout shift. Reads are
  // batched (no interleaved writes); follow-up resizes are rAF-throttled and
  // sub-pixel noise is ignored so the virtualizer isn't thrashed.
  useIsomorphicLayoutEffect(() => {
    const el = containerRef.current
    if (!el) return
    let frame = 0
    const apply = () => {
      const width = el.getBoundingClientRect().width
      // Distance from the scroller's content top to the masonry - the
      // virtualizer maps its virtual offsets onto the shared content shell
      // via scrollMargin.
      const top = scrollParent
        ? el.getBoundingClientRect().top -
          scrollParent.getBoundingClientRect().top +
          scrollParent.scrollTop
        : 0
      setLayout((prev) => {
        if (
          prev.measured &&
          Math.abs(prev.width - width) < 1 &&
          Math.abs(prev.scrollMargin - top) < 1
        ) {
          return prev
        }
        return { width, scrollMargin: top, measured: true }
      })
    }
    // First measure runs synchronously so the commit before paint already
    // has real numbers; only subsequent resizes go through rAF.
    apply()
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(apply)
    })
    observer.observe(el)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [scrollParent, measureKey])

  const columns =
    !layout.measured || layout.width === 0
      ? 0
      : Math.min(
          MASONRY.maxColumns,
          Math.max(
            1,
            Math.floor(
              (layout.width + MASONRY.gap) /
                (MASONRY.minColumnWidth + MASONRY.gap)
            )
          )
        )
  const cellWidth =
    columns > 0
      ? (layout.width - MASONRY.gap * (columns - 1)) / columns
      : MASONRY.minColumnWidth

  // Stable estimate callback - a fresh closure every render would make the
  // virtualizer recompute its layout every render.
  const estimateSize = React.useCallback(
    (item: MediaItem) => (cellWidth * item.height) / item.width,
    [cellWidth]
  )

  return {
    containerRef,
    columns,
    estimateSize,
    scrollMargin: layout.scrollMargin,
  }
}
