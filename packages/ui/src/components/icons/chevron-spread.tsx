import { cn } from "@workspace/ui/lib/utils"

/**
 * The «مشاهده همه» chevron (transitions.dev "learn more" hover): inside a
 * `group/button` root, on hover the glyph shifts in the direction it
 * points - inline-end in LTR (right), inline-start in RTL (left) - and its
 * two arms rotate apart about the apex (10, 8) so the angle opens;
 * hover-out returns. Pure CSS via Tailwind arbitrary properties, no global
 * stylesheet involved. Under RTL the root mirrors (chevron points left)
 * and the hover shift flips with `rtl:`, while the arm rotation is
 * mirrored by the scale, so one class set serves both directions.
 */
export function ChevronSpreadIcon({
  size = 16,
  className,
}: {
  size?: number | string
  className?: string
}) {
  const arm =
    "[transform-box:view-box] [transform-origin:10px_8px] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={cn(
        className,
        "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/button:translate-x-0.5 motion-reduce:transition-none rtl:-scale-x-100 rtl:group-hover/button:-translate-x-0.5"
      )}
    >
      <path
        d="M6 4L10 8"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn(arm, "group-hover/button:rotate-[8deg]")}
      />
      <path
        d="M10 8L6 12"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn(arm, "group-hover/button:rotate-[-8deg]")}
      />
    </svg>
  )
}
