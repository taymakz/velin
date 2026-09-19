"use client"

import {
  DirectionProvider,
  useDirection,
} from "@base-ui/react/direction-provider"
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"
import * as React from "react"

import { cn } from "@workspace/ui/lib/utils"

function TooltipProvider({
  delay = 600,
  // Dismissal has no grace period: leaving the trigger closes the tip at
  // once (the exit animation still plays).
  closeDelay = 0,
  ...props
}: TooltipPrimitive.Provider.Props) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delay={delay}
      closeDelay={closeDelay}
      {...props}
    />
  )
}

/**
 * TooltipContent renders through a Portal, so it doesn't inherit `dir` from a
 * nearby wrapper (only from document.documentElement). TooltipTrigger
 * measures the ambient direction where it's actually rendered and pushes it
 * here so TooltipContent can apply it explicitly to the portaled popup.
 *
 * The DOM `dir` attribute alone isn't enough: Base UI resolves logical
 * `side="inline-start"/"inline-end"` values through its own internal
 * DirectionContext, not from CSS/DOM `dir`, so the tree is also wrapped in
 * Base UI's own DirectionProvider.
 */
const TooltipDirContext = React.createContext<{
  dir: "ltr" | "rtl"
  setDir: (dir: "ltr" | "rtl") => void
}>({ dir: "ltr", setDir: () => {} })

function Tooltip({
  // Tips are never hoverable: sliding off the trigger dismisses at once
  // instead of lingering while the pointer crosses the popup. Content must
  // stay non-interactive (no links or buttons inside).
  disableHoverablePopup = true,
  ...props
}: TooltipPrimitive.Root.Props) {
  // Seed from the ambient Base UI direction - same rationale as the
  // dropdown-menu wrapper: a trigger whose measurement never runs still
  // portals with the app's direction.
  const [dir, setDir] = React.useState<"ltr" | "rtl">(useDirection())
  const contextValue = React.useMemo(() => ({ dir, setDir }), [dir])

  return (
    <TooltipDirContext.Provider value={contextValue}>
      <DirectionProvider direction={dir}>
        <TooltipPrimitive.Root
          data-slot="tooltip"
          disableHoverablePopup={disableHoverablePopup}
          {...props}
        />
      </DirectionProvider>
    </TooltipDirContext.Provider>
  )
}

function TooltipTrigger({ ...props }: TooltipPrimitive.Trigger.Props) {
  const ref = React.useRef<HTMLButtonElement>(null)
  const { setDir } = React.useContext(TooltipDirContext)

  React.useEffect(() => {
    function update() {
      if (!ref.current) return
      setDir(getComputedStyle(ref.current).direction === "rtl" ? "rtl" : "ltr")
    }

    update()

    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["dir"],
      subtree: true,
    })

    return () => observer.disconnect()
  }, [setDir])

  return (
    <TooltipPrimitive.Trigger
      ref={ref}
      data-slot="tooltip-trigger"
      {...props}
    />
  )
}

function TooltipContent({
  className,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  showArrow = false,
  children,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<
    TooltipPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  > & {
    showArrow?: boolean
  }) {
  const { dir } = React.useContext(TooltipDirContext)

  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        dir={dir}
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          className={cn(
            "z-50 inline-flex w-fit max-w-xs origin-(--transform-origin) items-center gap-1.5 rounded-md border border-border bg-popover px-3 pt-1.5 pb-2 text-xs leading-5 text-popover-foreground shadow-md data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-start-2 data-[side=inline-start]:slide-in-from-end-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          {...props}
        >
          {children}
          {showArrow && (
            <TooltipPrimitive.Arrow className="z-50 size-2.5 translate-y-[calc(-50%-2px)] rotate-45 rounded-xs bg-popover fill-popover data-[side=bottom]:top-1 data-[side=inline-end]:-inset-s-1 data-[side=inline-end]:top-1/2! data-[side=inline-end]:-translate-y-1/2 data-[side=inline-start]:-inset-e-1 data-[side=inline-start]:top-1/2! data-[side=inline-start]:-translate-y-1/2 data-[side=left]:top-1/2! data-[side=left]:-right-1 data-[side=left]:-translate-y-1/2 data-[side=right]:top-1/2! data-[side=right]:-left-1 data-[side=right]:-translate-y-1/2 data-[side=top]:-bottom-2.5 rtl:data-[side=inline-end]:-right-1 rtl:data-[side=inline-end]:left-auto rtl:data-[side=inline-start]:right-auto rtl:data-[side=inline-start]:-left-1" />
          )}
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}

/**
 * Tooltip for a control that has no room for a visible label - an icon button,
 * a chip, a status dot.
 *
 * The child *is* the trigger: Base UI clones it and merges its own props, so no
 * wrapper element lands in the layout. That matters inside flex/grid rows and
 * `ButtonGroup`, where an extra `<span>` would change `:first-child` matching.
 * (The merge also replaces the child's `data-slot` with `tooltip-trigger`, so
 * group styling keyed on `data-slot="button"` must be restated on the child.)
 *
 * No provider required: the tip carries its own 300ms open delay. Wrapping the
 * screen in a `TooltipProvider` is still worthwhile where tips sit shoulder to
 * shoulder - it adds the group's "adjacent tip opens instantly" phase.
 */
function Tip({
  label,
  side = "top",
  align = "center",
  sideOffset = 4,
  delay = 300,
  contentClassName,
  children,
}: {
  /** Tip text - plain text, or more markup for a richer card. */
  label: React.ReactNode
  side?: "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"
  align?: "start" | "center" | "end"
  sideOffset?: number
  /** How long to wait before opening, in ms. */
  delay?: number
  /** When the tip carries more than a line, e.g. a stacked option list. */
  contentClassName?: string
  /** Exactly one element - the control that owns the hover. */
  children: React.ReactElement
}) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} delay={delay} />
      <TooltipContent
        side={side}
        align={align}
        sideOffset={sideOffset}
        className={contentClassName}
      >
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

export { Tip, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger }
