import { cn } from "../lib/utils"

/** Vertical spacing primitive sized on the type scale. */
const sizes: Record<number, string> = {
  0: "h-0",
  1: "h-1",
  2: "h-2",
  3: "h-3",
  4: "h-4",
  5: "h-5",
  6: "h-6",
  8: "h-8",
  10: "h-10",
  12: "h-12",
}

export function Spacer({
  className,
  size = 4,
  height,
}: {
  className?: string
  size?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12
  /** Explicit pixel height; overrides `size` when set. */
  height?: number
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(sizes[size], className)}
      style={height !== undefined ? { height } : undefined}
    />
  )
}
