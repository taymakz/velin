"use client"

import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva } from "class-variance-authority"
import { PanelLeftIcon } from "lucide-react"
import { domAnimation, LazyMotion, m as motion } from "motion/react"
import * as React from "react"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Kbd } from "@workspace/ui/components/kbd"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { Separator } from "@workspace/ui/components/separator"
import { Skeleton } from "@workspace/ui/components/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { useControllableState } from "@workspace/ui/hooks/use-controllable-state"
import { useMediaQuery } from "@workspace/ui/hooks/use-media-query"
import { matchesKey } from "@workspace/ui/lib/keyboard"
import { useSidebarPeekStore } from "@workspace/ui/lib/sidebar-peek-store"
import { cn } from "@workspace/ui/lib/utils"

const SIDEBAR_WIDTH = "16rem"
const SIDEBAR_WIDTH_MOBILE = "18rem"
const SIDEBAR_WIDTH_ICON = "3rem"
const SIDEBAR_KEYBOARD_SHORTCUT = "b"

// One speed for every sidebar motion - panel slide, gap ghost, pin morph,
// skin fade, footer/menu transitions, toggle collapse. The provider exposes
// it to CSS as --sidebar-duration / --sidebar-ease; these JS values (motion
// transitions can't read CSS vars) and the trailing-timeout margin must
// match. Change all three together.
const SIDEBAR_DURATION_S = 0.4
const SIDEBAR_DURATION_CSS = "400ms"
const SIDEBAR_TRAIL_MS = SIDEBAR_DURATION_S * 1000 + 20
const IS_MAC =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/i.test(navigator.platform)

type SidebarContextProps = {
  state: "expanded" | "collapsed"
  open: boolean
  setOpen: (open: boolean) => void
  openMobile: boolean
  setOpenMobile: (open: boolean) => void
  isMobile: boolean
  toggleSidebar: () => void
  /** Sections that pin the sidebar open (e.g. /profile) set this: every
      collapse attempt - shortcut, rail, trigger, peek clone - becomes a
      no-op instead of animating out and being re-armed back. */
  locked: boolean
  setLocked: (locked: boolean) => void
}

const SidebarContext = React.createContext<SidebarContextProps | null>(null)

function useSidebar() {
  const context = React.useContext(SidebarContext)
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.")
  }

  return context
}

function SidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange: onOpenChangeProp,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  // Mobile behavior runs below lg: the desktop panel (`lg:block`), the
  // rail (`lg:flex`) and the drawer's close button (`lg:hidden`) are all
  // lg-gated, so the drawer must own everything under 1024px - the shared
  // `useIsMobile` (800px) left 800–1024 with no sidebar at all.
  const isMobile = useMediaQuery("max-lg")
  const [open, setOpen] = useControllableState({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChangeProp,
  })
  const [openMobile, setOpenMobile] = React.useState(false)
  const [locked, setLocked] = React.useState(false)

  const toggleSidebar = React.useCallback(() => {
    if (isMobile) setOpenMobile((open) => !open)
    else if (!locked) setOpen((open) => !open)
  }, [isMobile, locked, setOpen, setOpenMobile])

  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        matchesKey(event, SIDEBAR_KEYBOARD_SHORTCUT) &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault()
        toggleSidebar()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [toggleSidebar])

  const contextValue = React.useMemo(
    () => ({
      state: open ? ("expanded" as const) : ("collapsed" as const),
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
      locked,
      setLocked,
    }),
    [open, setOpen, isMobile, openMobile, setOpenMobile, toggleSidebar, locked]
  )

  return (
    <SidebarContext.Provider value={contextValue}>
      <TooltipProvider delay={1000}>
        <div
          data-slot="sidebar-wrapper"
          style={
            {
              "--sidebar-width": SIDEBAR_WIDTH,
              "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
              "--sidebar-duration": SIDEBAR_DURATION_CSS,
              "--sidebar-ease": "cubic-bezier(0.22, 1, 0.36, 1)",
              ...style,
            } as React.CSSProperties
          }
          className={cn(
            "group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar",
            className
          )}
          {...props}
        >
          {children}
        </div>
      </TooltipProvider>
    </SidebarContext.Provider>
  )
}

// eslint-disable-next-line react-doctor/no-high-complexity-react-function -- vendored PersianLabs registry component; kept verbatim for upstream updates
function Sidebar({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  className,
  mobileClassName,
  style,
  children,
  dir = "rtl",
  ...props
}: React.ComponentProps<"div"> & {
  side?: "left" | "right"
  variant?: "sidebar" | "floating" | "inset"
  collapsible?: "offcanvas" | "icon" | "none"
  /** Extra classes for the mobile drawer only - the desktop panel keeps
      using `className`. Lets an app scope mobile width/rounding without
      touching the shared desktop look. */
  mobileClassName?: string
}) {
  const { isMobile, state, openMobile, setOpenMobile } = useSidebar()
  const peeking = useSidebarPeekStore((s) => s.peeking)
  const setPeeking = useSidebarPeekStore((s) => s.setPeeking)

  const collapsedOffcanvas =
    state === "collapsed" && collapsible === "offcanvas"
  // Hover-preview mode: the same single panel undocks into a floating card.
  const floating = collapsedOffcanvas && peeking
  // Card look lingers through the close flight: un-hovering drops `floating`
  // instantly while the slide-out still runs, so this trailing flag keeps
  // everything card-like applied until the panel is fully out. Gated on
  // `collapsedOffcanvas` so pinning (which leaves offcanvas mode) switches
  // straight to the docked silhouette - the skin layer and the motion-driven
  // padding then animate that transition instead of snapping it.
  const [cardHold, setCardHold] = React.useState(false)
  if (floating && !cardHold) setCardHold(true)
  const showCard = floating || (cardHold && collapsedOffcanvas)
  React.useEffect(() => {
    if (floating || !cardHold) return
    const t = window.setTimeout(() => setCardHold(false), SIDEBAR_TRAIL_MS)
    return () => window.clearTimeout(t)
  }, [floating, cardHold])

  // Pinning out of the peek card: the expanded state lands while the peek
  // dim (z-40) is still fading, so hold the floating panel's z-50 for the
  // length of the dock morph - the panel docks above the dim instead of
  // dipping under it. (peeking is still true on the pin commit - the
  // dismiss effect runs after it - cardHold covers any path where it
  // already cleared.)
  const [docking, setDocking] = React.useState(false)
  if ((peeking || cardHold) && !collapsedOffcanvas && !docking) {
    setDocking(true)
  }
  React.useEffect(() => {
    if (!docking) return
    const t = window.setTimeout(() => setDocking(false), SIDEBAR_TRAIL_MS)
    return () => window.clearTimeout(t)
  }, [docking])

  // Strip handlers whose div types clash with motion's own prop signatures.
  const containerProps = props as Omit<
    typeof props,
    | "onDrag"
    | "onDragStart"
    | "onDragEnd"
    | "onAnimationStart"
    | "onAnimationEnd"
    | "onAnimationIteration"
  >

  if (collapsible === "none") {
    return (
      <div
        data-slot="sidebar"
        data-sidebar="sidebar"
        data-variant={variant}
        dir={dir}
        className={cn(
          "flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground",
          className
        )}
        style={style}
        {...props}
      >
        {children}
      </div>
    )
  }

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent
          dir={dir}
          data-sidebar="sidebar"
          data-slot="sidebar"
          data-mobile="true"
          side={side}
          showCloseButton={false}
          className={cn(
            "w-(--sidebar-width) bg-secondary p-0 text-sidebar-foreground shadow-xl ring-1 ring-border/60",
            mobileClassName
          )}
          style={
            {
              "--sidebar-width": SIDEBAR_WIDTH_MOBILE,
              ...style,
            } as React.CSSProperties
          }
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Sidebar</SheetTitle>
            <SheetDescription>Displays the mobile sidebar.</SheetDescription>
          </SheetHeader>
          <div className="flex h-full w-full flex-col">{children}</div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <div
      data-slot="sidebar"
      data-sidebar="sidebar"
      className="group peer hidden text-sidebar-foreground lg:block"
      data-state={state}
      data-collapsible={state === "collapsed" ? collapsible : ""}
      data-variant={variant}
      data-side={side}
    >
      {/* Gap ghost on the layout flow so main content reserves the panel's
          width while the real panel below is fixed-positioned. */}
      <div
        data-slot="sidebar-gap"
        className="relative w-(--sidebar-width) bg-transparent transition-[width] duration-(--sidebar-duration) ease-(--sidebar-ease) group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[collapsible=offcanvas]:w-0 group-data-[side=right]:rotate-180"
      />
      {/* Single panel, three modes driven by state + hover intent:
          docked (open), floating card (collapsed + peek), or slid out.
          The container is the hover hit area (full height, flush to the
          edge) and carries the gap paddings; the visual card is an inner
          element, so the surrounding gaps never trigger a close and the
          slide-out hides everything completely. Hiding slides away through
          the docked physical edge (side-based sign: left docks slide -,
          right docks slide +), so RTL right-docked panels travel right to
          hide and left to preview. */}
      <LazyMotion features={domAnimation} strict>
        <motion.div
          data-slot="sidebar-container"
          data-side={side}
          initial={false}
          animate={{
            x:
              collapsedOffcanvas && !floating
                ? side === "left"
                  ? "-105%"
                  : "105%"
                : "0%",
            // The peek card's top gap is motion-driven rather than a pt-12
            // class: the pin flips showCard and the value in the same commit,
            // and a CSS transition newly introduced with the change never
            // runs (the same reason the width branch below uses
            // transition-none while floating). Motion animates it, so the
            // card's top edge glides into the docked silhouette.
            paddingTop: showCard
              ? "3rem"
              : variant === "floating" || variant === "inset"
                ? "0.5rem"
                : "0rem",
          }}
          transition={{
            duration: SIDEBAR_DURATION_S,
            // --sidebar-ease, mirrored here because motion can't read CSS vars.
            ease: [0.22, 1, 0.36, 1],
            // Asymmetric dock morph: the card look snaps in on hover (the
            // preview must appear fully formed) and glides out on pin - only
            // the dock direction animates the top gap.
            ...(showCard ? { paddingTop: { duration: 0 } } : null),
          }}
          onMouseLeave={
            collapsedOffcanvas
              ? (event) => {
                  // Keep the preview alive when the pointer moves onto the
                  // portaled toggle clone or its tooltip -- only a real exit
                  // (page content, screen edge) dismisses it.
                  const next = event.relatedTarget
                  if (
                    next instanceof Element &&
                    next.closest("[data-peek-anchor]")
                  )
                    return
                  setPeeking(false)
                }
              : undefined
          }
          className={cn(
            // Above the peek dim overlay: while previewing, nav items stay
            // hoverable and clickable instead of being blocked by the dim.
            "fixed inset-y-0 hidden h-svh data-[side=left]:left-0 data-[side=right]:right-0 md:flex",
            // Width transitions only while docked: the hover preview snaps to
            // its card look instantly. (A newly introduced transition-property
            // doesn't animate its same-commit value change, so the boundary
            // switch is instant in both directions, while icon-mode collapse
            // keeps gliding. The pin morph is unaffected - width is identical
            // on both sides; its motion is the padding above and the skin.)
            floating
              ? "transition-none"
              : "transition-[left,right,width] duration-(--sidebar-duration) ease-(--sidebar-ease) motion-reduce:transition-none",
            // Docked sits above the app shell's content column (z-auto) and
            // its sticky page header (z-30): during the pin morph the gap
            // spacer is still animating, so the content card's background
            // would otherwise paint over the panel's corner once the docking
            // trail hands off from z-50.
            showCard || docking ? "z-50" : "z-40",
            showCard
              ? // Peek matches the docked width exactly (16rem), so pinning
                // changes only the top gap (motion-driven above) and the skin
                // chrome below - the card glides into the docked panel
                // instead of snapping.
                "w-(--sidebar-width) flex-col"
              : cn(
                  "w-(--sidebar-width)",
                  variant === "floating" || variant === "inset"
                    ? "p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
                    : "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-e group-data-[side=right]:border-s",
                  variant === "floating" && "rounded-[8px] border shadow-sm"
                ),
            className
          )}
          {...containerProps}
        >
          <div
            data-sidebar="sidebar-inner"
            data-slot="sidebar-inner"
            dir={dir}
            className={cn(
              // isolate scopes the skin's negative z-index (above the page,
              // under the panel content); relative makes the inner box the
              // skin's positioning box, so the padding morph above carries
              // the skin's top edge along for free.
              "relative isolate flex h-full w-full flex-col",
              showCard ? "overflow-hidden rounded-e-xl" : null,
              variant === "floating" &&
                "overflow-hidden rounded-[8px] bg-sidebar text-sidebar-foreground",
              variant === "inset" && "bg-sidebar text-sidebar-foreground",
              // The default variant's docked panel carries its own opaque
              // background: the peek card's skin fades out over the dock
              // morph, and without this the panel goes transparent mid-morph
              // (the content column's background shows straight through it).
              // During the peek the fully-opaque skin paints over it.
              // bg-background-1 matches the page base (body); the theme has
              // no bare `background` token, only --background-1/--background-2.
              variant === "sidebar" && "bg-background-1"
            )}
          >
            {/* Card skin: the peek card's chrome as its own layer, so pinning
              crossfades the whole look - background, border, rounded
              corners, shadow - into the flat docked panel instead of
              snapping class-swapped properties. */}
            <div
              aria-hidden="true"
              data-slot="sidebar-skin"
              className={cn(
                "pointer-events-none absolute inset-0 -z-10 rounded-e-xl border-e border-t border-border/60 bg-background-2 shadow-xl transition-opacity ease-(--sidebar-ease)",
                // Asymmetric like the padding: the skin snaps on when the
                // preview opens (the destination state's duration applies at
                // change time) and fades out over the sidebar duration when
                // the card docks.
                showCard
                  ? "opacity-100 duration-[0ms]"
                  : "opacity-0 duration-(--sidebar-duration)"
              )}
            />
            {children}
          </div>
        </motion.div>
      </LazyMotion>
    </div>
  )
}

function SidebarTrigger({
  className,
  onClick,
  ...props
}: React.ComponentProps<typeof Button>) {
  const { toggleSidebar } = useSidebar()

  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon"
      className={cn("size-7", className)}
      onClick={(event) => {
        onClick?.(event)
        toggleSidebar()
      }}
      {...props}
    >
      <PanelLeftIcon className="rtl:rotate-180" />
      <span className="sr-only">Toggle Sidebar</span>
    </Button>
  )
}

function SidebarRail({
  className,
  onClick,
  ...props
}: React.ComponentProps<"button">) {
  const { state, toggleSidebar } = useSidebar()
  // Hidden while the hover preview is open - the peek clone owns toggling
  // there, and the rail would sit under the floating panel.
  const peeking = useSidebarPeekStore((s) => s.peeking)

  if (peeking) return null

  return (
    <Tooltip trackCursorAxis="y">
      <TooltipTrigger
        render={
          <button
            data-sidebar="rail"
            data-slot="sidebar-rail"
            aria-label="Toggle Sidebar"
            tabIndex={-1}
            className={cn(
              // Grab line on the content-side edge: -inset-e-4 centers the 1rem rail
              // on the divider for both LTR+left and RTL+right docks (logical
              // `end` auto-mirrors), with the half-width translate pulling it
              // onto the edge. Unlike the reference this stays interactive in
              // offcanvas mode: it is the visible toggle line between content
              // and sidebar. The 3px gradient nub only lights up on hover.
              "absolute inset-y-0 z-20 hidden w-4 transition-transform ease-linear group-data-[side=left]:-inset-e-4 group-data-[side=right]:-inset-e-4 hover:cursor-col-resize lg:flex ltr:-translate-x-1/2 rtl:translate-x-1/2",
              "after:pointer-events-none after:absolute after:inset-s-1/2 after:top-3.5 after:bottom-10 after:w-px after:-translate-x-1/2 after:rounded-full after:bg-linear-to-b after:from-transparent after:via-foreground/0 after:to-transparent after:transition-colors hover:after:via-foreground/65",
              className
            )}
            onClick={(event) => {
              onClick?.(event)
              toggleSidebar()
            }}
            {...props}
          />
        }
      />
      <TooltipContent side="inline-end" align="center">
        {state === "collapsed" ? "کلیک برای باز کردن" : "کلیک برای بستن"}
        <span dir="ltr" className="inline-flex items-center gap-0.5">
          <Kbd>{IS_MAC ? "⌘" : "Ctrl"}</Kbd>
          <Kbd>B</Kbd>
        </span>
      </TooltipContent>
    </Tooltip>
  )
}

function SidebarInset({ className, ...props }: React.ComponentProps<"main">) {
  return (
    <main
      data-slot="sidebar-inset"
      className={cn(
        "bg-background-1 relative flex w-full flex-1 flex-col md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ms-0 md:peer-data-[variant=inset]:rounded-[8px] md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ms-2",
        className
      )}
      {...props}
    />
  )
}

function SidebarInput({
  className,
  ...props
}: React.ComponentProps<typeof Input>) {
  return (
    <Input
      data-slot="sidebar-input"
      data-sidebar="input"
      className={cn("bg-background-1 h-8 w-full shadow-none", className)}
      {...props}
    />
  )
}

function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-header"
      data-sidebar="header"
      className={cn("flex flex-col gap-2 p-2", className)}
      {...props}
    />
  )
}

function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-footer"
      data-sidebar="footer"
      className={cn("flex flex-col gap-2 p-2", className)}
      {...props}
    />
  )
}

function SidebarSeparator({
  className,
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="sidebar-separator"
      data-sidebar="separator"
      className={cn("mx-2 w-auto bg-sidebar-border", className)}
      {...props}
    />
  )
}

function SidebarContent({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-content"
      data-sidebar="content"
      className={cn("flex min-h-0 flex-1 flex-col gap-2", className)}
      {...props}
    >
      {/* min-h-0 lets the ScrollArea root shrink below its content size --
          without it the expanded menus overflow over the footer instead of
          scrolling. */}
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex w-full flex-col gap-2">{children}</div>
      </ScrollArea>
    </div>
  )
}

function SidebarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group"
      data-sidebar="group"
      className={cn("relative flex w-full min-w-0 flex-col p-2", className)}
      {...props}
    />
  )
}

function SidebarGroupLabel({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(
          "flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/70 ring-sidebar-ring outline-hidden transition-[margin,opacity] duration-(--sidebar-duration) ease-(--sidebar-ease) focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
          "group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0",
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "sidebar-group-label", sidebar: "group-label" },
  })
}

function SidebarGroupAction({
  className,
  render,
  ...props
}: useRender.ComponentProps<"button">) {
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(
          "absolute inset-e-2 top-3.5 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform after:absolute after:-inset-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0",
          "group-data-[collapsible=icon]:hidden",
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "sidebar-group-action", sidebar: "group-action" },
  })
}

function SidebarGroupContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group-content"
      data-sidebar="group-content"
      className={cn("w-full text-sm", className)}
      {...props}
    />
  )
}

function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      className={cn("flex w-full min-w-0 flex-col gap-px", className)}
      {...props}
    />
  )
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      className={cn("group/menu-item relative", className)}
      {...props}
    />
  )
}

const sidebarMenuButtonVariants = cva(
  "peer/menu-button flex w-full items-center gap-2 overflow-hidden rounded-[8px] p-2 text-start text-sm ring-sidebar-ring outline-hidden transition-[width,height,padding] duration-(--sidebar-duration) ease-(--sidebar-ease) group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[active=false]:hover:bg-sidebar-accent/40 data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground data-[state=open]:data-[active=false]:hover:bg-sidebar-accent/40 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&>span:last-child]:truncate",
  {
    variants: {
      variant: {
        default: "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        outline:
          "bg-background-1 shadow-[0_0_0_1px_hsl(var(--sidebar-border))] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_hsl(var(--sidebar-accent))]",
      },
      size: {
        default: "h-8 text-sm",
        sm: "h-7 text-xs",
        lg: "h-12 text-sm group-data-[collapsible=icon]:p-0!",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function SidebarMenuButton({
  isActive = false,
  variant = "default",
  size = "default",
  tooltip,
  className,
  render,
  ...props
}: useRender.ComponentProps<"button"> & {
  isActive?: boolean
  variant?: "default" | "outline"
  size?: "default" | "sm" | "lg"
  tooltip?: string | React.ComponentProps<typeof TooltipContent>
}) {
  const { isMobile, state } = useSidebar()

  const commonProps = {
    "data-sidebar": "menu-button",
    "data-size": size,
    "data-active": isActive,
    className: cn(sidebarMenuButtonVariants({ variant, size }), className),
  } as React.ComponentPropsWithoutRef<"button">

  const button = useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(commonProps, props),
    render,
    state: { slot: "sidebar-menu-button" },
  })

  if (!tooltip) {
    return button
  }

  const tooltipProps =
    typeof tooltip === "string" ? { children: tooltip } : tooltip

  return (
    <Tooltip>
      <TooltipTrigger render={button} />
      <TooltipContent
        side="inline-end"
        align="center"
        hidden={state !== "collapsed" || isMobile}
        {...tooltipProps}
      />
    </Tooltip>
  )
}

function SidebarMenuAction({
  showOnHover = false,
  className,
  render,
  ...props
}: useRender.ComponentProps<"button"> & {
  showOnHover?: boolean
}) {
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(
          "absolute inset-e-1 top-1 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform peer-hover/menu-button:text-sidebar-accent-foreground after:absolute after:-inset-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0",
          "group-data-[collapsible=icon]:hidden peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1",
          showOnHover &&
            "group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-[active=true]/menu-button:text-sidebar-accent-foreground data-[state=open]:opacity-100 md:opacity-0",
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "sidebar-menu-action", sidebar: "menu-action" },
  })
}

function SidebarMenuBadge({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(
          "pointer-events-none absolute inset-e-1.5 flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-xs font-medium text-sidebar-foreground tabular-nums select-none",
          "peer-data-[active=true]/menu-button:text-sidebar-accent-foreground peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1",
          "outline-hidden peer-focus-visible/menu-button:ring-2 peer-focus-visible/menu-button:ring-sidebar-ring",
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "sidebar-menu-badge", sidebar: "menu-badge" },
  })
}

function SidebarMenuSkeleton({
  showIcon = false,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  showIcon?: boolean
}) {
  // Width is derived from useId rather than Math.random() so server and
  // hydration markup match; useId is stable across both.
  const id = React.useId()
  const width = `${50 + (Math.abs(hashString(id)) % 40)}%`

  return (
    <div
      data-slot="sidebar-menu-skeleton"
      data-sidebar="menu-skeleton"
      className={cn("flex h-8 items-center gap-2 rounded-md px-2", className)}
      {...props}
    >
      {showIcon && (
        <Skeleton
          data-slot="sidebar-menu-skeleton-icon"
          data-sidebar="menu-skeleton-icon"
          className="size-4 rounded-md"
        />
      )}
      <Skeleton
        data-slot="sidebar-menu-skeleton-text"
        data-sidebar="menu-skeleton-text"
        className="h-4 max-w-(--skeleton-width) flex-1"
        style={{ "--skeleton-width": width } as React.CSSProperties}
      />
    </div>
  )
}

function hashString(value: string): number {
  let hash = 0
  for (let i = 0; i < value.length; i++) {
    hash = (hash << 5) - hash + value.charCodeAt(i)
    hash |= 0
  }
  return hash
}

function SidebarMenuSub({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu-sub"
      data-sidebar="menu-sub"
      className={cn(
        "mx-3.5 flex min-w-0 translate-x-px flex-col gap-px border-s border-sidebar-border px-2.5 py-0.5 group-data-[collapsible=icon]:hidden ltr:translate-x-px rtl:-translate-x-px",
        className
      )}
      {...props}
    />
  )
}

function SidebarMenuSubItem({
  className,
  ...props
}: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-sub-item"
      data-sidebar="menu-sub-item"
      className={cn("group/menu-sub-item relative", className)}
      {...props}
    />
  )
}

function SidebarMenuSubButton({
  size = "md",
  isActive = false,
  className,
  render,
  ...props
}: useRender.ComponentProps<"a"> & {
  size?: "sm" | "md"
  isActive?: boolean
}) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        "data-sidebar": "menu-sub-button",
        "data-size": size,
        "data-active": isActive,
        className: cn(
          "flex min-w-0 items-center gap-2 overflow-hidden rounded-md px-2 py-1 text-start text-xs text-sidebar-foreground ring-sidebar-ring outline-hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&>span:last-child]:truncate",
          size === "sm" && "text-xs",
          size === "md" && "text-sm",
          "group-data-[collapsible=icon]:hidden",
          className
        ),
      } as React.ComponentPropsWithoutRef<"a">,
      props
    ),
    render,
    state: { slot: "sidebar-menu-sub-button" },
  })
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
}
