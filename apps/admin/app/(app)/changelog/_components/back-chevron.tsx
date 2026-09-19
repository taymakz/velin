"use client"

import { ChevronSpreadIcon } from "@workspace/ui/components/button-link"
import { cn } from "@workspace/ui/lib/utils"

/** Back chevron: the dashboard's animated chevron mirrored to point
    backward (the icon itself points forward; one more RTL mirror turns it
    around, hover shift included). Lives in a client module so it can be
    passed as `leadingIcon` - server components cannot pass inline
    functions to client components. */
export function BackChevron({
  size = 16,
  className,
}: {
  size?: number | string
  className?: string
}) {
  return (
    <span className={cn("inline-flex rtl:-scale-x-100", className)}>
      <ChevronSpreadIcon size={size} />
    </span>
  )
}
