// Shared motion constants for motion/react transitions - one vocabulary so
// panels, reveals and overlays across components ease identically.

export const EASE_OUT = [0.16, 1, 0.3, 1] as const

export const SPRING_PANEL = {
  type: "spring",
  stiffness: 320,
  damping: 32,
  mass: 1,
} as const
