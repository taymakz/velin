"use client"

import * as React from "react"

import { Input } from "@workspace/ui/components/input"
import { normalizePersianDigits } from "@workspace/ui/lib/normalize-persian-digits"
import { cn } from "@workspace/ui/lib/utils"

/**
 * Nullable number input for the rail rows: Persian digits are accepted, and an
 * empty box means «unset» (null) rather than zero - a weight nobody measured is
 * not the same as a weight of nothing.
 */
export function NumberField({
  value,
  onChange,
  ariaLabel,
  placeholder,
  suffix,
  width = "w-24",
  align = "end",
}: {
  value: number | null
  onChange: (value: number | null) => void
  ariaLabel: string
  placeholder?: string
  /** Unit hint rendered after the box, e.g. «گرم». */
  suffix?: string
  width?: string
  align?: "start" | "end"
}) {
  return (
    <span className="flex items-center gap-1.5">
      <Input
        dir="ltr"
        inputMode="numeric"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value == null ? "" : String(value)}
        onChange={(event) => {
          const digits = event.target.value.replace(
            /[^\d\u06F0-\u06F9\u0660-\u0669]/g,
            ""
          )
          onChange(
            digits === "" ? null : Number(normalizePersianDigits(digits))
          )
        }}
        className={cn(
          "h-8 font-mono text-sm tabular-nums",
          align === "end" ? "text-left" : "text-right",
          width
        )}
      />
      {suffix ? (
        <span className="shrink-0 text-xs text-muted-foreground">{suffix}</span>
      ) : null}
    </span>
  )
}

/** Three boxes for a packed box size (length × width × height). */
export function DimensionField({
  shipping,
  onChange,
}: {
  shipping: {
    lengthCm: number | null
    widthCm: number | null
    heightCm: number | null
  }
  onChange: (next: {
    lengthCm: number | null
    widthCm: number | null
    heightCm: number | null
  }) => void
}) {
  const sides: ("lengthCm" | "widthCm" | "heightCm")[] = [
    "lengthCm",
    "widthCm",
    "heightCm",
  ]
  const labels: Record<string, string> = {
    lengthCm: "طول بسته",
    widthCm: "عرض بسته",
    heightCm: "ارتفاع بسته",
  }
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {sides.map((side, index) => (
        <React.Fragment key={side}>
          {index > 0 ? (
            <span aria-hidden="true" className="text-xs text-muted-foreground">
              ×
            </span>
          ) : null}
          <NumberField
            value={shipping[side]}
            onChange={(value) => onChange({ ...shipping, [side]: value })}
            ariaLabel={labels[side]!}
            placeholder="-"
            width="w-16"
          />
        </React.Fragment>
      ))}
      <span className="text-xs text-muted-foreground">سانتی‌متر</span>
    </span>
  )
}
