import type * as React from "react"

import { cn } from "@workspace/ui/lib/utils"

/** Keyboard shortcuts are always Latin characters, so they read left-to-right in Geist Mono even inside an RTL page. */
function Kbd({
  size = "default",
  className,
  ...props
}: React.ComponentProps<"kbd"> & { size?: "default" | "sm" | "xs" }) {
  return (
    <kbd
      data-slot="kbd"
      data-size={size}
      dir="ltr"
      className={cn(
        "pointer-events-none inline-flex w-fit items-center justify-center gap-1 rounded-sm bg-muted font-(family-name:--font-geist-mono) font-medium text-muted-foreground select-none",
        size === "default" && "h-5 min-w-5 px-1 text-xss",
        size === "sm" && "h-4 min-w-4 px-1 text-[10px] leading-none",
        size === "xs" &&
          "h-3.5 min-w-3.5 rounded-[3px] px-0.5 text-[9px] leading-none",
        className
      )}
      {...props}
    />
  )
}

export { Kbd }
