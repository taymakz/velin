"use client"

import * as React from "react"
import { Layers, Plus } from "reicon-react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogDescription,
  ResponsiveDialogDesktopOnly,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { Separator } from "@workspace/ui/components/separator"
import { toastManager } from "@workspace/ui/components/toast"
import { toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

import {
  VARIANT_CONTROL_LABELS,
  type VariantControl,
} from "../_data/product-classes"
import {
  MAX_COMBINATION_PARTS,
  MIN_COMBINATION_PARTS,
  VARIANT_MODE_LABELS,
  VARIANT_SLUG_PATTERN,
  createVariant,
  updateVariant,
  useVariantRegistry,
  variantNameTaken,
  variantSlugTaken,
  type EditableVariant,
  type VariantMode,
} from "../_data/variant-store"
import { ControlPreview, SwatchStack, ValueChips } from "./option-visuals"

/** The two shapes a variant can take. */
const MODE_OPTIONS: { value: VariantMode; hint: string }[] = [
  {
    value: "solo",
    hint: "یک محور ساده، مثل «رنگ» یا «سایز».",
  },
  {
    value: "combination",
    hint: "ترکیب ۲ تا ۱۲ تنوع موجود، مثل «رنگ و سایز».",
  },
]

/** «نوع انتخابی»: the control the customer interacts with on the product
    pages - swatch circles, a select dropdown, or check cards. The art comes
    from the shared `ControlPreview`, which the variants table reuses. */
const CONTROL_OPTIONS: { value: VariantControl; hint: string }[] = [
  { value: "color", hint: "دایره‌های رنگی برای انتخاب رنگ." },
  { value: "select", hint: "فهرست کشویی برای انتخاب یک مقدار." },
  {
    value: "checkbox",
    hint: "کارت‌های چک‌باکسی برای انتخاب چند مقدار.",
  },
]

const PREVIEW_LIMIT = 3

/** Adds or removes one member, capped at the combination limit. */
function togglePartId(parts: Set<string>, id: string): Set<string> {
  if (parts.has(id)) {
    const without = new Set(parts)
    without.delete(id)
    return without
  }
  if (parts.size >= MAX_COMBINATION_PARTS) return parts
  const withPart = new Set(parts)
  withPart.add(id)
  return withPart
}

/**
 * A combination inherits its members' picker - swatches when it bundles colors,
 * otherwise the member's own control - so the product page shows the right
 * interaction without asking again.
 */
function resolveControl(
  mode: VariantMode,
  control: VariantControl,
  picked: EditableVariant[]
): VariantControl {
  if (mode !== "combination") return control
  return (
    picked.find((variant) => variant.control === "color")?.control ??
    picked[0]?.control ??
    control
  )
}

/** The saved toast, with the branchy combination copy out of the component. */
function announceSaved(
  name: string,
  slug: string,
  mode: VariantMode,
  picked: EditableVariant[],
  isEdit: boolean
) {
  toastManager.add({
    title: isEdit ? `تنوع «${name}» ذخیره شد` : `تنوع «${name}» ساخته شد`,
    description:
      mode === "combination"
        ? `ترکیب ${toFaNumber(picked.length)} تنوع (${picked
            .map((variant) => variant.name)
            .join(" + ")}).`
        : `اسلاگ ${slug} ثبت شد.`,
    type: "success",
  })
}

/** The submit gate: both titles free and valid, plus a legal member count. */
function canCreate(input: {
  name: string
  slug: string
  nameTaken: boolean
  slugTaken: boolean
  slugInvalid: boolean
  mode: VariantMode
  partCount: number
}): boolean {
  if (input.name === "" || input.nameTaken) return false
  if (input.slug === "" || input.slugTaken || input.slugInvalid) return false
  if (input.mode === "solo") return true
  return (
    input.partCount >= MIN_COMBINATION_PARTS &&
    input.partCount <= MAX_COMBINATION_PARTS
  )
}

/** «حالت ساخت»: a solo axis, or a combination of existing ones. */
function ModePicker({
  mode,
  onChange,
}: {
  mode: VariantMode
  onChange: (mode: VariantMode) => void
}) {
  return (
    <Field>
      <FieldLabel>حالت ساخت</FieldLabel>
      <div className="grid gap-2 sm:grid-cols-2">
        {MODE_OPTIONS.map((option) => {
          const active = mode === option.value
          return (
            <label
              key={option.value}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors select-none",
                active
                  ? "border-foreground/60 bg-foreground/4"
                  : "hover:border-foreground/30"
              )}
            >
              <Checkbox
                checked={active}
                onCheckedChange={() => onChange(option.value)}
                onClick={(event) => event.stopPropagation()}
                className="mt-0.5 shrink-0"
                aria-label={VARIANT_MODE_LABELS[option.value]}
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium">
                  {VARIANT_MODE_LABELS[option.value]}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {option.hint}
                </span>
              </span>
            </label>
          )
        })}
      </div>
    </Field>
  )
}

/** «نوع انتخابی» - the picker the customer gets on the product page. */
function ControlPicker({
  control,
  onChange,
}: {
  control: VariantControl
  onChange: (control: VariantControl) => void
}) {
  return (
    <Field>
      <FieldLabel>نوع انتخابی</FieldLabel>
      <div className="grid gap-2">
        {CONTROL_OPTIONS.map((option) => {
          const active = control === option.value
          return (
            <label
              key={option.value}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-lg border p-2.5 transition-colors select-none",
                active
                  ? "border-foreground/60 bg-foreground/4"
                  : "hover:border-foreground/30"
              )}
            >
              <Checkbox
                checked={active}
                onCheckedChange={() => onChange(option.value)}
                onClick={(event) => event.stopPropagation()}
                className="shrink-0"
                aria-label={VARIANT_CONTROL_LABELS[option.value]}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">
                  {VARIANT_CONTROL_LABELS[option.value]}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {option.hint}
                </span>
              </span>
              <span className="shrink-0">
                <ControlPreview control={option.value} />
              </span>
            </label>
          )
        })}
      </div>
    </Field>
  )
}

/** The English slug field, with its three-state helper line. */
function VariantSlugField({
  slug,
  invalid,
  taken,
  onChange,
}: {
  slug: string
  invalid: boolean
  taken: boolean
  onChange: (next: string) => void
}) {
  return (
    <Field>
      <FieldLabel htmlFor="variant-slug">اسلاگ انگلیسی</FieldLabel>
      <Input
        id="variant-slug"
        size="lg"
        dir="ltr"
        className="text-left"
        value={slug}
        onChange={(event) => onChange(event.target.value)}
        placeholder="color, size, color-size…"
        aria-invalid={invalid || taken || undefined}
      />
      {invalid ? (
        <FieldDescription className="text-destructive">
          فقط حروف کوچک انگلیسی، عدد و خط تیره.
        </FieldDescription>
      ) : taken ? (
        <FieldDescription className="text-destructive">
          این اسلاگ قبلاً استفاده شده است.
        </FieldDescription>
      ) : (
        <FieldDescription>
          کلید فنی تنوع که در صفحه محصول نمایش داده می‌شود - مثلاً
          <span
            dir="ltr"
            className="mx-1 inline-flex items-center gap-1 align-middle"
          >
            <span>«رنگ»</span>
            <span aria-hidden="true">→</span>
            <span className="font-mono">color</span>
          </span>
          .
        </FieldDescription>
      )}
    </Field>
  )
}

/** Combination membership: which existing solo variants the new one bundles. */
function CombinationPartsField({
  variants,
  parts,
  onToggle,
}: {
  variants: EditableVariant[]
  parts: Set<string>
  onToggle: (id: string) => void
}) {
  return (
    <>
      <Separator />
      <Field>
        <div className="flex items-center justify-between gap-2">
          <FieldLabel>تنوع‌های عضو ترکیب</FieldLabel>
          <Badge
            variant="secondary"
            className="tabular-nums"
            aria-live="polite"
          >
            {toFaNumber(parts.size)} از {toFaNumber(MAX_COMBINATION_PARTS)}
          </Badge>
        </div>
        <div className="grid gap-2">
          {variants.map((variant) => {
            const active = parts.has(variant.id)
            const atLimit = !active && parts.size >= MAX_COMBINATION_PARTS
            return (
              <label
                key={variant.id}
                className={cn(
                  "flex items-center gap-3 rounded-lg border p-2.5 transition-colors select-none",
                  active
                    ? "border-foreground/60 bg-foreground/4"
                    : "hover:border-foreground/30",
                  atLimit && "cursor-not-allowed opacity-50"
                )}
              >
                <Checkbox
                  checked={active}
                  disabled={atLimit}
                  onCheckedChange={() => onToggle(variant.id)}
                  onClick={(event) => event.stopPropagation()}
                  className="shrink-0"
                  aria-label={variant.name}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {variant.name}
                  </span>
                  <span
                    dir="ltr"
                    className="block text-right font-mono text-xss text-muted-foreground"
                  >
                    {variant.slug}
                  </span>
                </span>
                {variant.values.length > 0 &&
                  (variant.control === "color" ? (
                    <SwatchStack values={variant.values} max={PREVIEW_LIMIT} />
                  ) : (
                    <ValueChips values={variant.values} max={PREVIEW_LIMIT} />
                  ))}
              </label>
            )
          })}
        </div>
        <FieldDescription>
          حداقل {toFaNumber(MIN_COMBINATION_PARTS)} و حداکثر{" "}
          {toFaNumber(MAX_COMBINATION_PARTS)} تنوع را می‌توان ترکیب کرد.
        </FieldDescription>
      </Field>
    </>
  )
}

/**
 * Form state for the variant dialog: field state, hydration from the row
 * being edited, validation and submit. Lives outside the component so the
 * dialog itself stays a thin render function.
 */
function useVariantForm({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial?: EditableVariant
}) {
  const variants = useVariantRegistry()
  const [mode, setMode] = React.useState<VariantMode>("solo")
  const [name, setName] = React.useState("")
  const [slug, setSlug] = React.useState("")
  const [control, setControl] = React.useState<VariantControl>("select")
  const [parts, setParts] = React.useState<Set<string>>(new Set())

  // Hydrate from the row being edited on every false→true transition of `open`
  // - the adjust-state-during-render pattern (same as the class form) instead
  // of an effect, which would cascade renders.
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setMode(initial?.mode ?? "solo")
      setName(initial?.name ?? "")
      setSlug(initial?.slug ?? "")
      setControl(initial?.control ?? "select")
      setParts(new Set(initial?.parts ?? []))
    }
  }

  const isEdit = initial !== undefined

  const soloVariants = variants.filter(
    (variant) => variant.mode === "solo" && variant.id !== initial?.id
  )

  const close = (next: boolean) => {
    onOpenChange(next)
  }

  /** Switching back to solo drops any members picked for a combination. */
  const changeMode = (next: VariantMode) => {
    setMode(next)
    if (next === "solo") setParts(new Set())
  }

  const togglePart = (id: string) => setParts((prev) => togglePartId(prev, id))

  const trimmedName = name.trim()
  const trimmedSlug = slug.trim().toLowerCase()
  const nameTaken = variantNameTaken(trimmedName, initial?.id)
  const slugTaken = variantSlugTaken(trimmedSlug, initial?.id)
  const slugInvalid =
    trimmedSlug !== "" && !VARIANT_SLUG_PATTERN.test(trimmedSlug)

  const canSubmit = canCreate({
    name: trimmedName,
    slug: trimmedSlug,
    nameTaken,
    slugTaken,
    slugInvalid,
    mode,
    partCount: parts.size,
  })

  const handleSubmit = () => {
    const picked = soloVariants.filter((variant) => parts.has(variant.id))
    const input = {
      name: trimmedName,
      slug: trimmedSlug,
      mode,
      control: resolveControl(mode, control, picked),
      parts: mode === "combination" ? picked.map((variant) => variant.id) : [],
    }
    if (isEdit) {
      updateVariant(initial.id, input)
    } else {
      createVariant(input)
    }
    announceSaved(trimmedName, trimmedSlug, mode, picked, isEdit)
    close(false)
  }

  return {
    isEdit,
    soloVariants,
    mode,
    name,
    slug,
    control,
    parts,
    setName,
    setSlug,
    setControl,
    changeMode,
    togglePart,
    nameTaken,
    slugTaken,
    slugInvalid,
    canSubmit,
    handleSubmit,
    close,
  }
}

/**
 * Create/edit dialog for a variant. Step one picks the shape: a solo axis
 * (name, English slug, picker control) or a combination of 2…12 existing solo
 * variants. Shared by the «تنوع‌ها» page and the nested «افزودن تنوع» button
 * inside the class dialog.
 */
export function VariantDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Presence turns the dialog into an edit form. */
  initial?: EditableVariant
}) {
  const {
    isEdit,
    soloVariants,
    mode,
    name,
    slug,
    control,
    parts,
    setName,
    setSlug,
    setControl,
    changeMode,
    togglePart,
    nameTaken,
    slugTaken,
    slugInvalid,
    canSubmit,
    handleSubmit,
    close,
  } = useVariantForm({ open, onOpenChange, initial })

  return (
    <ResponsiveDialog open={open} onOpenChange={close}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-lg">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>
            {isEdit ? "ویرایش تنوع" : "تنوع جدید"}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {isEdit
              ? "نام، اسلاگ و ترکیب تنوع را تغییر دهید - کلاس‌هایی که از آن استفاده می‌کنند به‌روز می‌شوند."
              : "تنوع تکی بسازید - مثل «رنگ» - یا چند تنوع موجود را در یک تنوع ترکیبی کنار هم بگذارید، مثل «رنگ و سایز»."}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-4">
          {!isEdit && <ModePicker mode={mode} onChange={changeMode} />}

          <Field>
            <FieldLabel htmlFor="variant-name">نام تنوع</FieldLabel>
            <Input
              id="variant-name"
              size="lg"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="مثلاً رنگ، سایز، رنگ و سایز…"
              aria-invalid={nameTaken || undefined}
            />
            {nameTaken && (
              <FieldDescription className="text-destructive">
                تنوعی با این نام از قبل وجود دارد.
              </FieldDescription>
            )}
          </Field>

          <VariantSlugField
            slug={slug}
            invalid={slugInvalid}
            taken={slugTaken}
            onChange={setSlug}
          />

          {mode === "solo" ? (
            <ControlPicker control={control} onChange={setControl} />
          ) : (
            <CombinationPartsField
              variants={soloVariants}
              parts={parts}
              onToggle={togglePart}
            />
          )}
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter>
          <ResponsiveDialogDesktopOnly>
            <ResponsiveDialogClose
              render={<Button variant="ghost" type="button" />}
            >
              انصراف
            </ResponsiveDialogClose>
          </ResponsiveDialogDesktopOnly>
          <Button
            leadingIcon={Layers}
            type="button"
            disabled={!canSubmit}
            onClick={handleSubmit}
          >
            {isEdit ? "ذخیره تغییرات" : "ساختن تنوع"}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/** Standalone «تنوع جدید» button for the variants page header. */
export function CreateVariantButton() {
  const [open, setOpen] = React.useState(false)

  return (
    <>
      <Button
        leadingIcon={Plus}
        size="sm"
        variant="ghost"
        onClick={() => setOpen(true)}
      >
        تنوع جدید
      </Button>
      <VariantDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
