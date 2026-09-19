"use client"

import { Check, Loader2, X } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"

import type { SlugState } from "./slug"

type SlugFieldProps = {
  id: string
  label?: string
  placeholder: string
  value: string
  /** The whole debounced state - icon, helper line and error all read it. */
  state: SlugState
  /** True while the slug still tracks the English title. */
  auto: boolean
  /** The English title, for the «از نام انگلیسی» recovery button. */
  nameEn: string
  onChange: (next: string) => void
  onUseEnglish: () => void
}

/**
 * The اسلاگ field: an LTR monospace input whose addon reports the queued check
 * (spinner), a confirmed-free slug (check) or the failure (cross), over a
 * fixed-height helper slot so the fields below never shift.
 */
export function SlugField({
  id,
  label = "اسلاگ",
  placeholder,
  value,
  state,
  auto,
  nameEn,
  onChange,
  onUseEnglish,
}: SlugFieldProps) {
  const error = state.kind === "error" ? state.message : null

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup size="lg" data-invalid={error ? true : undefined}>
        <InputGroupInput
          id={id}
          size="lg"
          dir="ltr"
          lang="en"
          autoComplete="off"
          spellCheck={false}
          className="text-left font-mono"
          value={value}
          onChange={(event) => {
            // Keep the field LTR-clean while typing: lowercase, spaces to
            // hyphens - and stop tracking the English title from here on.
            onChange(event.target.value.toLowerCase().replace(/[\s_]+/g, "-"))
          }}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
        />
        <InputGroupAddon align="inline-start">
          {state.kind === "typing" ? (
            <Loader2 size={14} className="animate-spin text-muted-foreground" />
          ) : state.kind === "ok" ? (
            <Check size={14} className="text-emerald-500" />
          ) : error ? (
            <X size={14} className="text-destructive" />
          ) : null}
        </InputGroupAddon>
      </InputGroup>
      {/* One slot with a fixed height for all three helper states: the «دستی»
          line carries a sm button, so letting the slot size itself would move
          every field below by a few pixels. */}
      <div className="flex min-h-7 w-full items-center">
        {error ? (
          <FieldError match>{error}</FieldError>
        ) : auto ? (
          <FieldDescription>
            همان‌طور که نام انگلیسی را می‌نویسید ساخته می‌شود.
          </FieldDescription>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <FieldDescription>دستی تغییر داده شده است.</FieldDescription>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 text-xs"
              disabled={nameEn.trim() === ""}
              onClick={onUseEnglish}
            >
              از نام انگلیسی
            </Button>
          </div>
        )}
      </div>
    </Field>
  )
}
