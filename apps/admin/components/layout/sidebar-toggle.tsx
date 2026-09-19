"use client"

import * as React from "react"
import { useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import { LazyMotion, domAnimation, m } from "motion/react"
import { useSidebarPeekStore } from "@workspace/ui/lib/sidebar-peek-store"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { useSidebar } from "@workspace/ui/components/sidebar"
import { Hitbox } from "@workspace/ui/components/hitbox"
import { useMediaQuery } from "@workspace/ui/hooks/use-media-query"
import { cn } from "@workspace/ui/lib/utils"

const toggleClasses =
  "group inline-flex size-7 shrink-0  items-center justify-center rounded-full px-0.5 text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:bg-accent focus-visible:text-foreground [&_svg]:size-4"

/** Never fires - used only to read client/server environment snapshots. */
const subscribeNoop = () => () => {}

const cloneClasses =
  "group fixed z-50 inline-flex size-7 shrink-0  items-center justify-center rounded-full px-0.5 text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:text-foreground [&_svg]:size-4"

/** Panel outline with an inner edge line on the right that widens from 1px
    to 4px while the button is hovered or the sidebar is in peek
    (hover-preview) mode. */
function ToggleIcon({ active }: { active: boolean }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <span aria-hidden="true" className="inline-flex">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M4.25 2C2.46 2 1 3.46 1 5.25V10.75C1 12.54 2.46 14 4.25 14H11.75C13.54 14 15 12.54 15 10.75V5.25C15 3.46 13.54 2 11.75 2H4.25ZM2.5 5.5C2.5 4.4 3.4 3.5 4.5 3.5H11.5C12.6 3.5 13.5 4.4 13.5 5.5V10.5C13.5 11.6 12.6 12.5 11.5 12.5H4.5C3.4 12.5 2.5 11.6 2.5 10.5V5.5Z"
            fill="currentColor"
          />
          {/* The bar sits on the right and grows leftward - a transform-only
            stretch (scaleX anchored at the bar's right edge, 11.5/8 in the
            16-unit view box) so no layout property is animated. 1.5px *
            8/3 ≈ 4px grown. */}
          <m.rect
            initial={{ scaleX: 1 }}
            animate={{ scaleX: active ? 8 / 3 : 1 }}
            transition={{ duration: 0.2, ease: "linear" }}
            x="10"
            y="5"
            width="1.5"
            height="6"
            rx="0.75"
            fill="currentColor"
            style={{ transformOrigin: "11.5px 8px" }}
          />
        </svg>
      </span>
    </LazyMotion>
  )
}
/** Icon button that toggles the app sidebar (open/closed, any viewport).
    Hovering it while the sidebar is hidden previews the panel as a
    floating card.

    During the preview the in-page trigger ends up beneath the floating
    panel no matter its z-index, so an identical body-level clone takes
    over: it is pinned to the trigger's measured viewport rect (immune to
    collapse margins, borders and RTL), hides the original instantly, and
    offers a "Click to expand sidebar" tooltip. Clicking pins the sidebar
    open. */
export function SidebarToggle({ className }: { className?: string }) {
  const { state, toggleSidebar, isMobile } = useSidebar()
  const peeking = useSidebarPeekStore((s) => s.peeking)
  const setPeeking = useSidebarPeekStore((s) => s.setPeeking)
  const collapsed = state === "collapsed"
  const desktop = useMediaQuery("lg")
  const sourceRef = React.useRef<HTMLButtonElement>(null)
  const cloneRef = React.useRef<HTMLButtonElement>(null)
  const cloneVisible = desktop && collapsed && peeking
  const [hovered, setHovered] = React.useState(false)
  // Portals need `document`, which does not exist during the server render.
  // The mounted flag comes from useSyncExternalStore: `false` is the stable
  // server snapshot, `true` on the client - no state, no mount effect.
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  )
  // On desktop an expanded panel occupies its own space, making the
  // trigger redundant -- hide it there (the rail / Ctrl+B collapse it).
  // Mobile always shows it: the Sheet needs an opener.
  const redundant = !isMobile && state === "expanded"

  // Track the trigger's live viewport rect for as long as the clone is
  // visible - class-based guesses drift (collapse adds an 8px margin + 1px
  // border; RTL mirrors), the rect cannot. One-shot copies go stale: toggling
  // with Ctrl+B mid-peek starts the sidebar's width transition, which keeps
  // moving the source after the clone has already pinned itself. An rAF loop
  // re-copies the rect every frame until the peek ends. (The source is
  // visibility:hidden during the peek, so getBoundingClientRect still
  // resolves its would-be position.)
  React.useEffect(() => {
    if (!cloneVisible) return
    let frame = 0
    const copy = () => {
      const rect = sourceRef.current?.getBoundingClientRect()
      const clone = cloneRef.current
      if (rect && clone) {
        clone.style.top = `${rect.top}px`
        clone.style.left = `${rect.left}px`
      }
      frame = requestAnimationFrame(copy)
    }
    frame = requestAnimationFrame(copy)
    return () => cancelAnimationFrame(frame)
  }, [cloneVisible])

  const label = collapsed ? "Show sidebar" : "Hide sidebar"

  const trigger = (
    <span
      className={cn(
        "inline-flex shrink-0 overflow-hidden transition-[width,margin,visibility] duration-(--sidebar-duration) ease-(--sidebar-ease)",
        redundant ? "invisible -me-2 w-2" : "-me-1 w-8"
      )}
    >
      <button
        ref={sourceRef}
        type="button"
        aria-label={label}
        title={label}
        className={cn(
          toggleClasses,
          "transition-opacity duration-(--sidebar-duration) ease-(--sidebar-ease)",
          className,
          // Peek swap: keep layout so the clone can copy this button's rect.
          cloneVisible && "invisible",
          redundant && "opacity-0"
        )}
      >
        <ToggleIcon active={hovered} />
      </button>
    </span>
  )

  return (
    <>
      {/* Linear-style redundant-trigger collapse: when the sidebar is
          expanded the trigger serves no purpose, but instead of snapping it
          out of the flow (header content jumps), a wrapper shrinks its net
          occupied space to zero while the inner icon fades. Visible state
          nets 28px (w-8 minus -me-1 - the bare button's footprint, so the
          settled collapsed layout is unchanged); hidden state nets 0
          (w-2 minus -me-2). visibility is in the transition list so it
          flips only at animation end going hidden, and immediately going
          visible; overflow-hidden clips the icon as the wrapper closes. */}
      {/* The hitbox grows the 28px trigger to a 44px touch target with zero
          layout impact. It carries the handlers itself - pseudo-element
          clicks target the hitbox, not the inner button - and is skipped
          while redundant, since an invisible control must not keep a
          phantom click area. */}
      {redundant ? (
        trigger
      ) : (
        <Hitbox
          size="sm"
          position="all"
          radius="full"
          onClick={toggleSidebar}
          onMouseEnter={() => {
            setHovered(true)
            if (collapsed) setPeeking(true)
          }}
          onMouseLeave={() => setHovered(false)}
        >
          {trigger}
        </Hitbox>
      )}

      {mounted &&
        cloneVisible &&
        createPortal(
          <TooltipProvider delay={1000}>
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    ref={cloneRef}
                    type="button"
                    aria-label={label}
                    data-peek-anchor=""
                    data-peek=""
                    onClick={toggleSidebar}
                    className={cloneClasses}
                  />
                }
              >
                <ToggleIcon active />
              </TooltipTrigger>
              <TooltipContent side="bottom" data-peek-anchor="">
                برای باز کردن نوار کناری کلیک کنید
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>,
          document.body
        )}
    </>
  )
}
