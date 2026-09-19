"use client"

import * as React from "react"

import { useEdgeFade } from "@workspace/ui/hooks/use-edge-fade"
import { cn } from "@workspace/ui/lib/utils"

/**
 * Horizontal scroller with scroll-aware edge fades: a fade appears on an
 * edge only while content is hidden behind it - a strip whose items all fit
 * is never dimmed (unlike the static `scroll-fade-x` utility). RTL-aware via
 * `useEdgeFade`'s normalized scrollLeft.
 */
export function ScrollFadeBox({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  const [ref, fades] = useEdgeFade<HTMLDivElement>()

  return (
    <div
      ref={ref}
      className={cn(
        "no-scrollbar w-full min-w-0 overflow-x-auto",
        fades.start && fades.end && "scroll-fade-x",
        fades.start && !fades.end && "scroll-fade-start",
        !fades.start && fades.end && "scroll-fade-end",
        className
      )}
    >
      {children}
    </div>
  )
}
