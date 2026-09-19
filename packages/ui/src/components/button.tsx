"use client"

import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  m as motion,
  useReducedMotion,
  type Transition,
  type Variants,
} from "motion/react"

import { Spinner } from "@workspace/ui/components/spinner"
import { cn } from "@workspace/ui/lib/utils"
import * as React from "react"

/** Icon component shape for `leadingIcon` / `trailingIcon` (lucide-style:
 *  controlled size + stroke width, animated to bold on hover). */
export type ButtonIcon = React.ComponentType<{
  size?: number | string
  strokeWidth?: number | string
  className?: string
}>

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 touch-manipulation items-center justify-center rounded-full border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[background-color,color,border-color,box-shadow] outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary/80 *:data-[slot=button-loading-indicator]:text-primary-foreground",
        outline:
          "border-border bg-background-1 hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground *:data-[slot=button-loading-indicator]:text-foreground dark:border-input-border dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground *:data-[slot=button-loading-indicator]:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground *:data-[slot=button-loading-indicator]:text-foreground dark:hover:bg-muted/50",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 *:data-[slot=button-loading-indicator]:text-destructive dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        link: "text-primary no-underline *:data-[slot=button-loading-indicator]:text-primary",
      },
      size: {
        default:
          "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2",
        sm: "h-7 gap-1 px-2.5 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pe-1.5 has-data-[icon=inline-start]:ps-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-11 gap-1.5 px-3 has-data-[icon=inline-end]:pe-2.5 has-data-[icon=inline-start]:ps-2.5",
        icon: "size-8",
        "icon-sm": "size-7 in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-11",
      },
      iconLeft: { true: "" },
      iconRight: { true: "" },
    },
    // An icon sits 4px closer to its edge than text does. Logical props, so
    // the leading icon trims the start edge in both LTR and RTL.
    compoundVariants: [
      { size: "default", iconLeft: true, className: "ps-1.5" },
      { size: "default", iconRight: true, className: "pe-1.5" },
      { size: "sm", iconLeft: true, className: "ps-1.5" },
      { size: "sm", iconRight: true, className: "pe-1.5" },
      { size: "lg", iconLeft: true, className: "ps-2" },
      { size: "lg", iconRight: true, className: "pe-2" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

/** Matches each button size's own icon size, since Spinner sets its own default and would otherwise skip the base `[&_svg:not([class*='size-'])]` auto-sizing. */
const loadingIndicatorSizeBySize: Record<
  NonNullable<VariantProps<typeof buttonVariants>["size"]>,
  string
> = {
  default: "size-4",
  sm: "size-3.5",
  lg: "size-4",
  icon: "size-4",
  "icon-sm": "size-3.5",
  "icon-lg": "size-4",
}

/* Exits are subtler than entrances: the content lifts half the distance on
   the way out, so the swap reads as settling rather than relaunching. */
const swapVariants: Variants = {
  initial: { opacity: 0, y: 8, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -4, filter: "blur(4px)" },
}

const reducedMotionVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
}

// A spring keeps its velocity when the status changes mid-swap; a cubic-bezier
// would restart from zero.
const swapTransition: Transition = {
  type: "spring",
  duration: 0.3,
  bounce: 0,
}

// Floor for how long the spinner stays visible once loading turns true.
const MIN_LOADING_MS = 500

/* Pressed look for the `active` prop, mirroring each variant's hover fill
   so an engaged trigger reads held without moving any fills off the root. */
const activeVariants: Record<string, string> = {
  default: "bg-primary/80",
  secondary: "bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)]",
  outline: "bg-muted",
  ghost: "bg-muted",
  destructive: "bg-destructive/20 dark:bg-destructive/30",
  link: "",
}

function Button({
  className,
  variant = "default",
  size = "default",
  loading = false,
  leadingIcon: LeadingIcon,
  trailingIcon: TrailingIcon,
  active = false,
  disabled,
  children,
  ...props
}: ButtonPrimitive.Props &
  Omit<
    VariantProps<typeof buttonVariants>,
    "size" | "iconLeft" | "iconRight"
  > & {
    size?: VariantProps<typeof buttonVariants>["size"]
    loading?: boolean
    leadingIcon?: ButtonIcon
    trailingIcon?: ButtonIcon
    /** Force the visual pressed/held state. Useful when the button drives an
     *  external open piece of UI (a popover, dropdown, etc.) so it reads as
     *  engaged while the menu is showing. */
    active?: boolean
  }) {
  const loadingIndicatorSize = loadingIndicatorSizeBySize[size ?? "default"]
  const shouldReduceMotion = useReducedMotion()

  // Minimum visible loading time: a fast action that flips loading back to
  // false instantly would otherwise flicker the spinner for a frame.
  const [minLoading, setMinLoading] = React.useState(false)
  const loadingSinceRef = React.useRef(0)

  // Render-phase show: entering loading displays the spinner immediately.
  if (loading && !minLoading) {
    setMinLoading(true)
  }

  React.useEffect(() => {
    // Entering loading stamps the window start (first entry wins across
    // fast true→false→true bounces - the cleanup below clears the hide).
    if (loading) {
      if (loadingSinceRef.current === 0) loadingSinceRef.current = Date.now()
      return
    }
    // Delayed hide: leaving loading waits out the remainder of the minimum.
    // State updates run inside the timeout, never synchronously.
    if (!minLoading) return
    const remaining = Math.max(
      0,
      MIN_LOADING_MS - (Date.now() - loadingSinceRef.current)
    )
    const timeoutId = window.setTimeout(() => {
      loadingSinceRef.current = 0
      setMinLoading(false)
    }, remaining)
    return () => window.clearTimeout(timeoutId)
  }, [loading, minLoading])

  const showLoading = minLoading

  const variants = shouldReduceMotion ? reducedMotionVariants : swapVariants
  const transition = shouldReduceMotion ? { duration: 0 } : swapTransition

  const resolvedSize = size ?? "default"
  const isIconOnly =
    resolvedSize === "icon" ||
    resolvedSize === "icon-sm" ||
    resolvedSize === "icon-lg"
  const iconSize =
    resolvedSize === "sm" || resolvedSize === "icon-sm"
      ? 14
      : resolvedSize === "lg" || resolvedSize === "icon-lg"
        ? 18
        : 16

  // Width-preserving label: icons render at rest size so the button never
  // shifts when the spinner swaps in. Icon-only buttons may carry their glyph
  // EITHER as children (the common case) or as `leadingIcon` (e.g. the filters
  // builder trigger, whose label only exists in the text state) - dropping the
  // prop here left those buttons as empty bordered pills.
  const idleLabel = isIconOnly ? (
    <span className="[&_svg]:stroke-[1.5] [&_svg]:transition-[stroke-width] [&_svg]:duration-80 group-hover/button:[&_svg]:stroke-2">
      {LeadingIcon ? (
        <LeadingIcon
          size={iconSize}
          strokeWidth={1.5}
          className="transition-[stroke-width] duration-80 group-hover/button:stroke-2"
        />
      ) : null}
      {children}
    </span>
  ) : (
    <>
      {LeadingIcon ? (
        <LeadingIcon
          size={iconSize}
          strokeWidth={1.5}
          className="transition-[stroke-width] duration-80 group-hover/button:stroke-2"
        />
      ) : null}
      {/* text-box only applies to block containers, so the trim lives on the
          label span (a blockified flex item), not the flex root. */}
      <span className="[text-box:trim-both_cap_alphabetic]">{children}</span>
      {TrailingIcon ? (
        <TrailingIcon
          size={iconSize}
          strokeWidth={1.5}
          className="transition-[stroke-width] duration-80 group-hover/button:stroke-2"
        />
      ) : null}
    </>
  )

  return (
    <ButtonPrimitive
      data-slot="button"
      data-loading={showLoading ? "" : undefined}
      disabled={disabled || showLoading}
      aria-busy={showLoading || undefined}
      className={cn(
        buttonVariants({
          variant,
          size: resolvedSize,
          iconLeft: !isIconOnly && !!LeadingIcon,
          iconRight: !isIconOnly && !!TrailingIcon,
          className,
        }),
        active && activeVariants[variant ?? "default"],
        // Grid-stack: every state sits in the same cell so the content swap
        // never shifts the button's width.
        "inline-grid justify-items-center *:col-start-1 *:row-start-1 *:flex *:items-center *:gap-[inherit]"
      )}
      {...props}
    >
      {/* Invisible copy of the content keeps the button's width fixed while
          the spinner is shown. */}
      <span aria-hidden className="invisible">
        {idleLabel}
      </span>

      <LazyMotion features={domAnimation} strict>
        <AnimatePresence initial={false}>
          {showLoading ? (
            <motion.span
              key="loading"
              variants={variants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={transition}
            >
              <Spinner
                data-slot="button-loading-indicator"
                className={loadingIndicatorSize}
              />
            </motion.span>
          ) : (
            <motion.span
              key="idle"
              variants={variants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={transition}
            >
              {idleLabel}
            </motion.span>
          )}
        </AnimatePresence>
      </LazyMotion>
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
