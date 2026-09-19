"use client"

import * as React from "react"
import { Cloud, Plus, Shapes, Truck } from "reicon-react"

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
import { Textarea } from "@workspace/ui/components/textarea"
import { toastManager } from "@workspace/ui/components/toast"
import { toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

import {
  CLASS_FULFILMENT_LABELS,
  type ProductClass,
} from "../_data/product-classes"
import {
  classNameTaken,
  createProductClass,
  updateProductClass,
  type ClassAxis,
  type EditableProductClass,
} from "../_data/class-store"
import {
  VARIANT_MODE_LABELS,
  resolveSoloVariants,
  useVariantRegistry,
  variantBadgeLabel,
  type EditableVariant,
} from "../_data/variant-store"
import { SwatchStack, ValueChips } from "./option-visuals"
import { VariantDialog } from "./variant-dialog"

/** The fulfilment picker cards - «card checkboxes» with single-select
    semantics: physical shipping, digital delivery, or both. */
const FULFILMENT_CARDS: {
  value: ProductClass["fulfilment"]
  label: string
  hint: string
}[] = [
  {
    value: "physical",
    label: CLASS_FULFILMENT_LABELS.physical,
    hint: "با پیک یا پست ارسال می‌شود.",
  },
  {
    value: "digital",
    label: CLASS_FULFILMENT_LABELS.digital,
    hint: "دانلود یا لایسنس؛ بدون ارسال فیزیکی.",
  },
  {
    value: "both",
    label: CLASS_FULFILMENT_LABELS.both,
    hint: "هم ارسال فیزیکی، هم نسخه دیجیتال.",
  },
]

const MAX_AXES = 3
const PREVIEW_LIMIT = 4

/** Folds case, ZWNJ and Arabic letter variants so a search for «چک‌باکس»
    still matches «چکباکس» and «Color» matches `color`. */
function fold(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u200c\u200e\u200f]/g, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .trim()
}

/** Adds or removes one id, the shape every checkbox list here needs. */
function toggleId(set: Set<string>, id: string): Set<string> {
  const next = new Set(set)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

/**
 * The search matches both names - the Persian title and the English slug - and
 * every slug word, so «color-size» is found by «color», «size» or «رنگ و سایز».
 * All tokens must match so multi-word queries narrow down.
 */
function filterVariants(
  variants: EditableVariant[],
  query: string
): EditableVariant[] {
  const tokens = fold(query).split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return variants
  return variants.filter((variant) => {
    const haystack = [
      fold(variant.name),
      fold(variant.slug),
      fold(variant.slug.replace(/-/g, " ")),
    ].join(" ")
    return tokens.every((token) => haystack.includes(token))
  })
}

/** One class axis per picked variant - a combination contributes its members. */
function buildAxes(
  picked: Set<string>,
  variants: EditableVariant[]
): ClassAxis[] {
  const byId = new Map<string, ClassAxis>()
  for (const variant of variants) {
    if (!picked.has(variant.id)) continue
    for (const solo of resolveSoloVariants(variant, variants)) {
      if (byId.has(solo.id)) continue
      byId.set(solo.id, {
        id: solo.id,
        name: solo.name,
        slug: solo.slug,
        control: solo.control,
        values: solo.values.map((value) => ({ ...value })),
      })
    }
  }
  return [...byId.values()]
}

/** How many combinations the axes add up to, or null if one has no values. */
function countCombinations(axes: ClassAxis[]): number | null {
  if (axes.some((axis) => axis.values.length === 0)) return null
  return axes.reduce((total, axis) => total * axis.values.length, 1)
}

/** The saved toast, with the branchy copy kept out of the component body. */
function announceClassSaved(name: string, isEdit: boolean, axisCount: number) {
  toastManager.add({
    title: isEdit ? `کلاس «${name}» ذخیره شد` : `کلاس «${name}» ساخته شد`,
    description:
      axisCount > 0
        ? `${toFaNumber(axisCount)} تنوع برای این کلاس تنظیم شد.`
        : "کلاس بدون تنوع ذخیره شد.",
    type: "success",
  })
}

function FulfilmentCardIcons({
  fulfilment,
}: {
  fulfilment: ProductClass["fulfilment"]
}) {
  if (fulfilment === "both") {
    return (
      <span aria-hidden="true" className="inline-flex items-center gap-0.5">
        <Truck size={14} />
        <Cloud size={14} />
      </span>
    )
  }
  return fulfilment === "physical" ? (
    <Truck size={14} aria-hidden="true" />
  ) : (
    <Cloud size={14} aria-hidden="true" />
  )
}

/** «نوع ارسال»: physical shipping, digital delivery, or both. */
function FulfilmentPicker({
  fulfilment,
  onChange,
}: {
  fulfilment: ProductClass["fulfilment"]
  onChange: (fulfilment: ProductClass["fulfilment"]) => void
}) {
  return (
    <Field>
      <FieldLabel>نوع ارسال</FieldLabel>
      <div className="grid gap-2">
        {FULFILMENT_CARDS.map((card) => {
          const active = fulfilment === card.value
          return (
            <label
              key={card.value}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors select-none",
                active
                  ? "border-foreground/60 bg-foreground/4"
                  : "hover:border-foreground/30"
              )}
            >
              <Checkbox
                checked={active}
                onCheckedChange={() => onChange(card.value)}
                onClick={(event) => event.stopPropagation()}
                className="shrink-0"
                aria-label={card.label}
              />
              <FulfilmentCardIcons fulfilment={card.value} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{card.label}</span>
                <span className="block text-xs text-muted-foreground">
                  {card.hint}
                </span>
              </span>
            </label>
          )
        })}
      </div>
    </Field>
  )
}

/** One row of the variant picker: name, slug, mode badges and a value peek. */
function VariantOptionCard({
  variant,
  active,
  onToggle,
}: {
  variant: EditableVariant
  active: boolean
  onToggle: () => void
}) {
  const combined = variant.mode === "combination"

  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-lg border p-2.5 transition-colors select-none",
        active
          ? "border-foreground/60 bg-foreground/4"
          : "hover:border-foreground/30"
      )}
    >
      <Checkbox
        checked={active}
        onCheckedChange={onToggle}
        onClick={(event) => event.stopPropagation()}
        className="shrink-0"
        aria-label={variant.name}
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-sm font-medium">{variant.name}</span>
          {combined && (
            <Badge variant="outline">{VARIANT_MODE_LABELS.combination}</Badge>
          )}
          {variant.custom && <Badge variant="outline">جدید</Badge>}
        </span>
        <span
          dir="ltr"
          className="block text-right font-mono text-xss text-muted-foreground"
        >
          {variant.slug}
        </span>
      </span>
      <VariantOptionTrailing variant={variant} combined={combined} />
    </label>
  )
}

/** The right edge of a picker row: swatches, chips, member count or a dash. */
function VariantOptionTrailing({
  variant,
  combined,
}: {
  variant: EditableVariant
  combined: boolean
}) {
  if (variant.values.length > 0) {
    return variant.control === "color" ? (
      <SwatchStack values={variant.values} max={PREVIEW_LIMIT} />
    ) : (
      <ValueChips values={variant.values} max={PREVIEW_LIMIT} />
    )
  }
  return (
    <span className="shrink-0 text-xs text-muted-foreground">
      {combined ? `${toFaNumber(variant.parts.length)} عضو` : "بدون مقدار"}
    </span>
  )
}

/** «تنوع‌های قابل انتخاب»: search, the variant checklist, and the axis limit. */
function VariantPickerField({
  variants,
  picked,
  query,
  onQueryChange,
  onToggle,
  onAddVariant,
  overLimit,
}: {
  variants: EditableVariant[]
  picked: Set<string>
  query: string
  onQueryChange: (next: string) => void
  onToggle: (id: string) => void
  onAddVariant: () => void
  overLimit: boolean
}) {
  return (
    <Field>
      <div className="flex items-center justify-between gap-2">
        <FieldLabel>تنوع‌های قابل انتخاب</FieldLabel>
        <Button
          leadingIcon={Plus}
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 text-xs"
          onClick={onAddVariant}
        >
          افزودن تنوع
        </Button>
      </div>
      <Input
        size="sm"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="جست‌وجو در نام و اسلاگ تنوع‌ها…"
        aria-label="جست‌وجو در تنوع‌های قابل انتخاب"
      />
      <div className="grid gap-2">
        {variants.length === 0 && (
          <p className="rounded-lg border border-dashed p-3 text-center text-xs text-muted-foreground">
            تنوعی با «{query.trim()}» پیدا نشد.
          </p>
        )}
        {variants.map((variant) => (
          <VariantOptionCard
            key={variant.id}
            variant={variant}
            active={picked.has(variant.id)}
            onToggle={() => onToggle(variant.id)}
          />
        ))}
      </div>
      <FieldDescription className={overLimit ? "text-destructive" : undefined}>
        {overLimit
          ? `حداکثر ${toFaNumber(MAX_AXES)} تنوع می‌تواند روی یک کلاس سوار شود.`
          : `حداکثر ${toFaNumber(MAX_AXES)} تنوع برای هر کلاس قابل انتخاب است.`}
      </FieldDescription>
    </Field>
  )
}

/** The picked-so-far badges, with the combination count when it is known. */
function PickedSummary({
  pickedVariants,
  allVariants,
  combinationCount,
}: {
  pickedVariants: EditableVariant[]
  allVariants: EditableVariant[]
  combinationCount: number | null
}) {
  return (
    <>
      <Separator />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Shapes size={14} className="text-muted-foreground" />
        <span className="text-muted-foreground">انتخاب شده</span>
        {/* Same rule as the classes table: separate picks stay separate, a
            combination keeps its members in one badge. */}
        {pickedVariants.map((variant) => (
          <Badge
            key={variant.id}
            variant="outline"
            className="whitespace-nowrap"
          >
            {variantBadgeLabel(variant, allVariants)}
          </Badge>
        ))}
        {combinationCount !== null && (
          <Badge variant="secondary" className="tabular-nums">
            {toFaNumber(combinationCount)} حالت
          </Badge>
        )}
      </div>
      {/* Plain <p>, not FieldDescription: this sits between fields, and Base
          UI's field parts throw outside their Field.Root. */}
      <p className="text-sm leading-normal text-muted-foreground">
        هر تنوعی که اینجا انتخاب شود مستقل است. اگر دو تنوع باید همیشه با هم
        بیایند، به‌جای انتخاب جداگانه یک تنوع ترکیبی بسازید.
      </p>
    </>
  )
}

/**
 * Create/edit dialog for a product class: name, description, fulfilment cards
 * and the variant axes the class varies on. Combination variants (like the
 * seeded «رنگ و سایز») expand into the solo axes they bundle, so the class row
 * always shows plain axes.
 */
export function ClassFormDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Presence turns the dialog into an edit form. */
  initial?: EditableProductClass
}) {
  const variants = useVariantRegistry()
  const [name, setName] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [fulfilment, setFulfilment] =
    React.useState<ProductClass["fulfilment"]>("physical")
  const [picked, setPicked] = React.useState<Set<string>>(new Set())
  const [variantOpen, setVariantOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")

  // Hydrate from the row being edited on every false→true transition of
  // `open` - the adjust-state-during-render pattern (same as the filter tree
  // in products-table) instead of an effect, which would cascade renders.
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setName(initial?.name ?? "")
      setDescription(initial?.description ?? "")
      setFulfilment(initial?.fulfilment ?? "physical")
      // Preselect the variants as they were picked, not the flattened axes -
      // otherwise editing a class would turn its «رنگ و سایز» combination
      // into two loose solo axes.
      setPicked(new Set(initial?.variantIds ?? []))
      setVariantOpen(false)
      setQuery("")
    }
  }

  const isEdit = initial !== undefined

  const close = (next: boolean) => {
    onOpenChange(next)
    if (!next) setVariantOpen(false)
  }

  const nameTaken = classNameTaken(name, initial?.id)

  const toggleVariant = (id: string) => setPicked((prev) => toggleId(prev, id))

  const pickedVariants = variants.filter((variant) => picked.has(variant.id))

  const visibleVariants = React.useMemo(
    () => filterVariants(variants, query),
    [variants, query]
  )

  const axes = React.useMemo(
    () => buildAxes(picked, variants),
    [picked, variants]
  )

  const combinationCount = countCombinations(axes)
  const overLimit = axes.length > MAX_AXES
  const canSubmit = name.trim() !== "" && !nameTaken && !overLimit

  const handleSubmit = () => {
    const trimmed = name.trim()
    const input = {
      name: trimmed,
      fulfilment,
      description: description.trim(),
      optionGroups: axes,
      // Registry order, so the saved picks line up with the picker list.
      variantIds: pickedVariants.map((variant) => variant.id),
    }
    if (isEdit) {
      updateProductClass(initial.id, input)
    } else {
      createProductClass(input)
    }
    announceClassSaved(trimmed, isEdit, axes.length)
    close(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={close}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-lg">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>
            {isEdit ? "ویرایش کلاس" : "کلاس محصول جدید"}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            کلاس، خانواده محصول را مشخص می‌کند و تعیین می‌کند چه تنوع‌هایی (رنگ،
            سایز، رم و …) روی محصولاتش قابل انتخاب‌اند.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-4">
          <Field>
            <FieldLabel htmlFor="class-name">نام کلاس</FieldLabel>
            <Input
              id="class-name"
              size="lg"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="مثلاً پوشاک، لپ‌تاپ، لوازم ورزشی…"
              aria-invalid={nameTaken || undefined}
            />
            {nameTaken && (
              <FieldDescription className="text-destructive">
                کلاسی با این نام از قبل وجود دارد.
              </FieldDescription>
            )}
          </Field>

          <Field>
            <FieldLabel htmlFor="class-description">
              توضیح کوتاه
              <span className="text-muted-foreground">(اختیاری)</span>
            </FieldLabel>
            <Textarea
              id="class-description"
              size="lg"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="یک جمله درباره‌ی این خانواده محصول…"
            />
          </Field>

          <FulfilmentPicker fulfilment={fulfilment} onChange={setFulfilment} />

          <VariantPickerField
            variants={visibleVariants}
            picked={picked}
            query={query}
            onQueryChange={setQuery}
            onToggle={toggleVariant}
            onAddVariant={() => setVariantOpen(true)}
            overLimit={overLimit}
          />

          {pickedVariants.length > 0 ? (
            <PickedSummary
              pickedVariants={pickedVariants}
              allVariants={variants}
              combinationCount={combinationCount}
            />
          ) : null}
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter>
          <ResponsiveDialogDesktopOnly>
            <ResponsiveDialogClose
              render={<Button variant="ghost" type="button" />}
            >
              انصراف
            </ResponsiveDialogClose>
          </ResponsiveDialogDesktopOnly>
          <Button type="button" disabled={!canSubmit} onClick={handleSubmit}>
            {isEdit ? "ذخیره تغییرات" : "ساختن کلاس"}
          </Button>
        </ResponsiveDialogFooter>

        {/* Nested dialog - rendered inside the class dialog's React tree so
            Base UI stacks it on top instead of treating it as an outside
            press that closes the parent. Newly created variants join the
            checkbox list through the shared store. */}
        <VariantDialog open={variantOpen} onOpenChange={setVariantOpen} />
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/** Header action: opens the create-class responsive dialog. */
export function CreateClassButton() {
  const [open, setOpen] = React.useState(false)

  return (
    <>
      <Button
        leadingIcon={Plus}
        size="sm"
        variant="ghost"
        onClick={() => setOpen(true)}
      >
        کلاس جدید
      </Button>
      <ClassFormDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
