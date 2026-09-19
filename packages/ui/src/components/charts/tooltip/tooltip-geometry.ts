"use client"

// Pure edge geometry for the floating chart chrome (tooltip panel, date
// pill). Kept free of React/motion so it can be unit-tested directly.
//
// Every helper assumes LTR pixel space with the origin at the container's
// top-left - clamping is positional, never directional, so RTL layouts get
// the same behaviour without mirroring.

/**
 * Tooltip panel x for a cursor at `x`: flip to the cursor's left when the
 * panel would overflow the container's right edge, then clamp into
 * `[0, containerWidth - boxWidth]` so a flipped panel can never run off the
 * left edge on narrow containers (or when the box is wider than the chart).
 */
export function clampTooltipPanelX(
  x: number,
  boxWidth: number,
  containerWidth: number,
  offset = 16
): { left: number; flipped: boolean } {
  const flipped = x + boxWidth + offset > containerWidth
  const raw = flipped ? x - offset - boxWidth : x + offset
  const max = Math.max(0, containerWidth - boxWidth)
  return { left: Math.min(Math.max(raw, 0), max), flipped }
}

/**
 * Date-pill center x for a cursor at `x`: the pill is centered on the
 * cursor, so without clamping half of it hangs past the container at the
 * first/last point and gets cut by `overflow-hidden` ancestors.
 */
export function clampPillCenter(
  x: number,
  pillWidth: number,
  containerWidth: number,
  padding = 4
): number {
  const half = pillWidth / 2
  const min = half + padding
  const max = Math.max(min, containerWidth - half - padding)
  return Math.min(Math.max(x, min), max)
}
