"use client"

import { AngleDown, Cloud, Truck } from "reicon-react"

import { toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

import type { OptionValue, VariantControl } from "../_data/product-classes"

/** Shipped / digital / both, as icons drawn inside the class badge. Decorative:
    the meaning reaches screen readers through the class cell's `sr-only` label
    and sighted users through the hover card. */
export function FulfilmentIcons({
  fulfilment,
  className,
}: {
  fulfilment: "physical" | "digital" | "both"
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {fulfilment !== "digital" && <Truck size={12} />}
      {fulfilment !== "physical" && <Cloud size={12} />}
    </span>
  )
}

/**
 * Miniature of the picker the customer will actually get, drawn per control
 * type: swatch circles, a closed dropdown, or check cards. Shared by the
 * variant dialog's «نوع انتخابی» cards and the variants table's same-named
 * column, so both always show the same thing.
 */
export function ControlPreview({
  control,
  className,
}: {
  control: VariantControl
  className?: string
}) {
  if (control === "color") {
    return (
      <span
        aria-hidden="true"
        className={cn("flex items-center gap-1", className)}
      >
        {["#18181b", "#2563eb", "#dc2626"].map((swatch) => (
          <span
            key={swatch}
            className="size-3.5 rounded-full border border-border"
            style={{ backgroundColor: swatch }}
          />
        ))}
      </span>
    )
  }

  if (control === "checkbox") {
    return (
      <span
        aria-hidden="true"
        className={cn("flex items-center gap-1", className)}
      >
        {[0, 1].map((index) => (
          <span
            key={index}
            className="size-3.5 rounded-[4px] border border-border"
          />
        ))}
      </span>
    )
  }

  // select - a rectangle standing in for a closed dropdown: placeholder line
  // plus a caret, rather than a bare pill.
  return (
    <span
      aria-hidden="true"
      dir="ltr"
      className={cn(
        "inline-flex h-5 w-14 items-center justify-between gap-1 rounded-[5px] border border-border px-1.5",
        className
      )}
    >
      <span className="h-1 w-5 rounded-full bg-muted-foreground/50" />
      <AngleDown size={9} className="text-muted-foreground" />
    </span>
  )
}

/** Overlapping swatch circles for a color group, +N beyond the preview. */
export function SwatchStack({
  values,
  max = 3,
}: {
  values: OptionValue[]
  max?: number
}) {
  const visible = values.slice(0, max)
  const overflow = values.length - visible.length
  return (
    <span className="inline-flex items-center">
      <span className="sr-only">
        {values.map((value) => value.label).join("، ")}
      </span>
      <span aria-hidden="true" className="flex items-center">
        {visible.map((value, index) => (
          <span
            key={value.id}
            title={value.label}
            className={cn(
              "size-5 rounded-full border-2 border-card ring-1 ring-border",
              index > 0 && "-ms-2"
            )}
            style={{ backgroundColor: value.swatch }}
          />
        ))}
        {overflow > 0 && (
          <span className="-ms-2 inline-flex size-5 items-center justify-center rounded-full border-2 border-card bg-muted text-[10px] font-medium text-muted-foreground tabular-nums ring-1 ring-border">
            +{toFaNumber(overflow)}
          </span>
        )}
      </span>
    </span>
  )
}

/** Small pills for a non-color group (sizes, materials, …), +N beyond the preview. */
export function ValueChips({
  values,
  max = 3,
}: {
  values: OptionValue[]
  max?: number
}) {
  const visible = values.slice(0, max)
  const overflow = values.length - visible.length
  return (
    <span className="inline-flex items-center gap-1">
      {visible.map((value) => (
        <span
          key={value.id}
          className="inline-flex h-5 items-center rounded-full border border-border px-1.5 text-[10px] font-medium text-muted-foreground tabular-nums"
        >
          {value.label}
        </span>
      ))}
      {overflow > 0 && (
        <span className="inline-flex h-5 items-center rounded-full bg-muted px-1.5 text-[10px] font-medium text-muted-foreground tabular-nums">
          +{toFaNumber(overflow)}
        </span>
      )}
    </span>
  )
}
