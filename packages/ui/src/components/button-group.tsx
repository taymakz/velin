import * as React from "react"

import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"

import { cn } from "@workspace/ui/lib/utils"

/**
 * Joined control segments (local replacement for shadcn's button-group,
 * which this package does not vendor). Adjacent borders collapse via a
 * logical negative margin, so it stays correct in RTL.
 */
function ButtonGroup({
  className,
  orientation = "horizontal",
  shape = "joined",
  ...props
}: React.ComponentProps<"div"> & {
  orientation?: "horizontal" | "vertical"
  /**
   * `pill` rounds the wrapper's outer ends fully (for filter chips) -
   * inner segments stay square and fused, only the outer corners change.
   * Resolves after the joined radii in `cn`, so it always wins.
   */
  shape?: "joined" | "pill"
}) {
  return (
    <div
      data-slot="button-group"
      data-orientation={orientation}
      role="group"
      className={cn(
        "flex w-fit items-stretch",
        orientation === "vertical" && "flex-col",
        // Direct-children fusion (`first:`/`last:` are the valid variant
        // names - `first-child:` silently compiles to nothing). Every
        // segment square except the outer corners. Adjacent segments share
        // ONE divider line by dropping the leading border of every
        // non-first segment - no negative-margin overlap involved.
        // `!`-pinned so segment utilities always lose.
        "*:rounded-none! *:shadow-none *:focus-visible:relative *:focus-visible:z-10",
        orientation === "horizontal" &&
          "*:first:rounded-s-[8px]! *:last:rounded-e-[8px]! [&_[data-slot=button-group-text]:not(:first-child)]:border-s-0! [&_[data-slot=button]:not(:first-child)]:border-s-0!",
        orientation === "vertical" &&
          "*:first:rounded-t-[8px]! *:last:rounded-b-[8px]! [&_[data-slot=button-group-text]:not(:first-child)]:border-t-0! [&_[data-slot=button]:not(:first-child)]:border-t-0!",
        shape === "pill" &&
          orientation === "horizontal" &&
          "*:first:rounded-s-full! *:last:rounded-e-full!",
        className
      )}
      {...props}
    />
  )
}

function ButtonGroupText({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & { render?: React.ReactElement }) {
  // `render` (Base UI polymorphic prop) lets a segment render as a real
  // <button> etc. while keeping the group's fused styling + merged handlers.
  // `as`: `data-*` attributes are JSX-legal but have no index signature in
  // the props type, so the literal needs the cast to satisfy excess checks.
  const defaultProps = {
    "data-slot": "button-group-text",
    className: cn(
      "flex shrink-0 items-center gap-1 border border-input bg-muted px-2.5 text-sm text-muted-foreground",
      className
    ),
  } as React.ComponentPropsWithRef<"div">
  return useRender({
    defaultTagName: "div",
    render,
    props: mergeProps<"div">(defaultProps, props),
  })
}

export { ButtonGroup, ButtonGroupSeparator, ButtonGroupText }

function ButtonGroupSeparator({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<"span"> & {
  orientation?: "horizontal" | "vertical"
}) {
  return (
    <span
      data-slot="button-group-separator"
      role="separator"
      aria-orientation={orientation === "vertical" ? "vertical" : "horizontal"}
      className={cn(
        "shrink-0 bg-border",
        orientation === "vertical" ? "w-px self-stretch" : "h-px w-full",
        className
      )}
      {...props}
    />
  )
}
