"use client"

import * as React from "react"
import { Check, Plus, Trash2 } from "lucide-react"

import {
  BankBlubankColor,
  GatewayDigipayColor,
  GatewaySnapPayColor,
  WebsiteAzkiColor,
} from "@persianlabs/icons/react"

import { Button } from "@workspace/ui/components/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxIcon,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import { Input } from "@workspace/ui/components/input"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { toastManager } from "@workspace/ui/components/toast"
import { Tip } from "@workspace/ui/components/tooltip"
import { toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

import { SectionCard, SectionGroup } from "@/components/section"

import {
  patchProduct,
  productSlugTaken,
  PRODUCT_SLUG_PATTERN,
  useEditableProductList,
} from "../../_data/product-store"
import { useSlugField, type SlugState } from "../../_components/slug"
import { SlugField } from "../../_components/slug-field"
import { GalleryBody } from "./product-gallery"
import {
  INSTALLMENT_PROVIDERS,
  type InstallmentProvider,
  type Product,
} from "../../_data/products"

const PROVIDER_ICONS: Record<
  InstallmentProvider,
  React.ComponentType<{ className?: string }>
> = {
  snappay: GatewaySnapPayColor,
  digipay: GatewayDigipayColor,
  azkipay: WebsiteAzkiColor,
  blupay: BankBlubankColor,
}

const MAX_LENGTH = 64
const MIN_SLUG_LENGTH = 2

function checkSlug(value: string, exceptId?: string): SlugState {
  const slug = value.trim().toLowerCase()
  if (!slug) return { kind: "idle" }
  if (slug.length < MIN_SLUG_LENGTH) {
    return {
      kind: "error",
      message: `اسلاگ باید حداقل ${MIN_SLUG_LENGTH} حرف باشد.`,
    }
  }
  if (slug.length > MAX_LENGTH) {
    return {
      kind: "error",
      message: `اسلاگ باید حداکثر ${MAX_LENGTH} حرف باشد.`,
    }
  }
  if (!PRODUCT_SLUG_PATTERN.test(slug)) {
    return {
      kind: "error",
      message: "فقط حروف کوچک انگلیسی، عدد و خط تیره (بدون خط تیره اول و آخر).",
    }
  }
  if (productSlugTaken(slug, exceptId)) {
    return { kind: "error", message: "این اسلاگ قبلاً استفاده شده است." }
  }
  return { kind: "ok" }
}

const numberFormatter = new Intl.NumberFormat("fa-IR")

/** Feature title picker: existing titles across the catalog, or a brand
    new one typed in - creating happens with the افزودن button. */
function FeatureLabelPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  const products = useEditableProductList()
  const options = React.useMemo(() => {
    const seen = new Set<string>()
    for (const item of products) {
      for (const feature of item.features) {
        const title = feature.label.trim()
        if (title) seen.add(title)
      }
    }
    return [...seen]
      .sort((a, b) => a.localeCompare(b, "fa"))
      .map((label) => ({ id: label, label }))
  }, [products])
  // The typed text becomes a custom selection on blur - otherwise the
  // combobox resets the display to the (null) value on blur and the
  // freshly typed title looks cleared even though the state kept it.
  const [custom, setCustom] = React.useState<{
    id: string
    label: string
  } | null>(null)

  return (
    <Combobox
      items={options}
      itemToStringLabel={(item: { id: string; label: string }) => item.label}
      value={custom}
      inputValue={value}
      onInputValueChange={onChange}
      onValueChange={(item) => {
        if (!item) return
        onChange(item.label)
        setCustom(item)
      }}
    >
      <ComboboxInputGroup className="h-8 w-28 shrink-0">
        <ComboboxInput
          placeholder="عنوان…"
          aria-label="عنوان ویژگی جدید"
          onBlur={() => {
            // Lock the typed text in as the selection here - never while
            // typing: flipping value mid-keystroke makes Base UI reset the
            // display and the fresh text looks cleared.
            const text = value.trim()
            setCustom((prev) =>
              text
                ? prev && prev.label === text
                  ? prev
                  : { id: text, label: text }
                : null
            )
          }}
        />
        <ComboboxIcon />
      </ComboboxInputGroup>
      <ComboboxContent>
        <ComboboxEmpty>
          {value.trim()
            ? `«${value.trim()}» تازه است - با افزودن ساخته می‌شود.`
            : "عنوان‌های قبلی را جستجو کنید."}
        </ComboboxEmpty>
        <ComboboxList>
          {(item: { id: string; label: string }) => (
            <ComboboxItem key={item.id} value={item}>
              {item.label}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function FeatureEditor({
  product,
  bare = false,
}: {
  product: Product
  bare?: boolean
}) {
  const [label, setLabel] = React.useState("")
  const [value, setValue] = React.useState("")

  const commitValue = (id: string, field: "label" | "value", next: string) => {
    const trimmed = next.trim()
    const current = product.features.find((f) => f.id === id)
    if (!current || trimmed === current[field] || !trimmed) return
    patchProduct(product.id, {
      features: product.features.map((f) =>
        f.id === id ? { ...f, [field]: trimmed } : f
      ),
    })
  }

  const remove = (id: string) => {
    patchProduct(product.id, {
      features: product.features.filter((f) => f.id !== id),
    })
    toastManager.add({ title: "ویژگی حذف شد", type: "success" })
  }

  const add = () => {
    const trimmedLabel = label.trim()
    const trimmedValue = value.trim()
    if (!trimmedLabel || !trimmedValue) return
    patchProduct(product.id, {
      features: [
        ...product.features,
        {
          id: `feat-${Date.now().toString(36)}`,
          label: trimmedLabel,
          value: trimmedValue,
        },
      ],
    })
    setLabel("")
    setValue("")
    toastManager.add({ title: "ویژگی اضافه شد", type: "success" })
  }

  return (
    <div className="flex flex-col">
      <span
        className={cn(
          "text-xs font-medium text-muted-foreground",
          !bare && "px-4 pt-3"
        )}
      >
        ویژگی‌ها
      </span>
      {product.features.length === 0 ? (
        <p
          className={cn("py-2 text-xs text-muted-foreground", !bare && "px-4")}
        >
          هنوز ویژگی ثبت نشده است.
        </p>
      ) : (
        product.features.map((feature) => (
          <div
            key={feature.id}
            className={cn("flex items-center gap-2 py-1.5", !bare && "px-4")}
          >
            {" "}
            <Input
              key={`fl-${feature.id}-${feature.label}`}
              defaultValue={feature.label}
              aria-label="عنوان ویژگی"
              maxLength={40}
              className="h-8 w-28 shrink-0"
              onBlur={(event) =>
                commitValue(feature.id, "label", event.target.value)
              }
            />
            <Input
              key={`fv-${feature.id}-${feature.value}`}
              defaultValue={feature.value}
              aria-label="مقدار ویژگی"
              maxLength={80}
              className="h-8 min-w-0 flex-1"
              onBlur={(event) =>
                commitValue(feature.id, "value", event.target.value)
              }
            />
            <Tip label="حذف این ویژگی">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`حذف ${feature.label}`}
                className="shrink-0 text-muted-foreground hover:text-destructive"
                onClick={() => remove(feature.id)}
              >
                <Trash2 />
              </Button>
            </Tip>
          </div>
        ))
      )}
      <div className={cn("flex items-center gap-2 py-2.5", !bare && "px-4")}>
        <FeatureLabelPicker value={label} onChange={setLabel} />
        <Input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="مقدار…"
          aria-label="مقدار ویژگی جدید"
          maxLength={80}
          className="h-8 min-w-0 flex-1"
          onKeyDown={(event) => {
            if (event.key === "Enter") add()
          }}
        />
        <Button
          leadingIcon={Plus}
          size="sm"
          variant="outline"
          disabled={!label.trim() || !value.trim()}
          onClick={add}
          className="shrink-0"
        >
          افزودن
        </Button>
      </div>
    </div>
  )
}

/** Info half of the hero card: editable titles, permalink, live price
    summary and the slug editor. */
function HeroInfoBody({ product }: { product: Product }) {
  const deals = product.variants.map((v) => v.salePrice ?? v.price)
  const min =
    deals.length > 0 ? Math.min(...deals) : (product.salePrice ?? product.price)
  const max =
    deals.length > 0 ? Math.max(...deals) : (product.salePrice ?? product.price)
  const onSale = product.salePrice != null && product.salePrice < product.price

  const { slug, slugAuto, slugState, slugReady, editSlug, adoptEnglishTitle } =
    useSlugField({
      open: true,
      initialSlug: product.slug,
      validate: checkSlug,
      exceptId: product.id,
      maxLength: MAX_LENGTH,
    })

  const saveText = (field: "name" | "nameEn", value: string, label: string) => {
    const trimmed = value.trim()
    if (!trimmed || trimmed === product[field]) return
    patchProduct(product.id, { [field]: trimmed })
    toastManager.add({ title: `${label} ذخیره شد`, type: "success" })
  }

  const saveForm = (
    event: React.FormEvent<HTMLFormElement>,
    field: "name" | "nameEn",
    label: string
  ) => {
    event.preventDefault()
    saveText(
      field,
      String(new FormData(event.currentTarget).get(field) ?? ""),
      label
    )
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div key={product.id} className="flex flex-col gap-3">
        <form onSubmit={(event) => saveForm(event, "name", "نام")}>
          <InputGroup size="lg">
            <InputGroupInput
              name="name"
              defaultValue={product.name}
              maxLength={100}
              aria-label="نام فارسی"
              placeholder="نام محصول…"
              className="font-medium"
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton type="submit">ذخیره</InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </form>
        <form
          dir="ltr"
          onSubmit={(event) => saveForm(event, "nameEn", "نام انگلیسی")}
        >
          <InputGroup size="lg" dir="ltr">
            <InputGroupInput
              name="nameEn"
              defaultValue={product.nameEn}
              maxLength={100}
              lang="en"
              autoComplete="off"
              spellCheck={false}
              aria-label="نام انگلیسی"
              placeholder="English name…"
              className="text-left font-mono"
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton type="submit">ذخیره</InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </form>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span>پیوند یکتا:</span>
          <span dir="ltr" className="font-mono">
            /products/{product.slug}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-xl border border-border/60 bg-muted/30 px-4 py-3">
        <span className="flex items-center gap-1.5 text-lg font-semibold tabular-nums">
          {deals.length > 1
            ? `${numberFormatter.format(min)} – ${numberFormatter.format(max)}`
            : numberFormatter.format(min)}
          <TomanIcon className="size-4 text-muted-foreground" />
        </span>
        {onSale ? (
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums">
            <s>{numberFormatter.format(product.price)}</s>
            <TomanIcon className="size-3.5" />
          </span>
        ) : null}
        <span
          className={cn(
            "flex items-center gap-1.5 text-sm tabular-nums",
            product.stock === 0 && product.trackStock
              ? "text-destructive"
              : "text-muted-foreground"
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "size-2 rounded-full",
              !product.trackStock
                ? "bg-muted-foreground/40"
                : product.stock === 0
                  ? "bg-destructive"
                  : "bg-emerald-500"
            )}
          />
          {product.trackStock
            ? `${toFaNumber(product.stock)} عدد موجودی`
            : "نامحدود"}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {toFaNumber(product.variants.length)} ترکیب
        </span>
      </div>

      <div>
        <SlugField
          id="product-slug"
          placeholder={product.slug}
          value={slug}
          state={slugState}
          auto={slugAuto}
          nameEn={product.nameEn}
          onChange={editSlug}
          onUseEnglish={() => adoptEnglishTitle(product.nameEn)}
        />
        <div className="flex justify-end pt-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!slugReady || slug.trim().toLowerCase() === product.slug}
            onClick={() => {
              patchProduct(product.id, { slug: slug.trim().toLowerCase() })
              toastManager.add({ title: "اسلاگ ذخیره شد", type: "success" })
            }}
          >
            ذخیره اسلاگ
          </Button>
        </div>
      </div>
    </div>
  )
}

/** Installment providers as selectable cards - checked cards carry the
    primary border, each with its brand logo. */
function InstallmentGrid({
  product,
  bare = false,
}: {
  product: Product
  bare?: boolean
}) {
  const toggle = (id: InstallmentProvider) => {
    const on = product.installmentProviders.includes(id)
    const next = on
      ? product.installmentProviders.filter((p) => p !== id)
      : [...product.installmentProviders, id]
    patchProduct(product.id, {
      installmentProviders: next,
      installmentEnabled: next.length > 0,
    })
  }

  return (
    <div className={cn("flex flex-col gap-2", !bare && "px-4 py-3")}>
      <span className="text-xs font-medium text-muted-foreground">
        پرداخت اقساطی
      </span>
      <div className="grid grid-cols-2 gap-2">
        {INSTALLMENT_PROVIDERS.map((provider) => {
          const on = product.installmentProviders.includes(provider.id)
          const Icon = PROVIDER_ICONS[provider.id]
          return (
            <button
              key={provider.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(provider.id)}
              className={cn(
                "flex items-center gap-2 rounded-xl border p-3 text-sm font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                on
                  ? "border-primary bg-primary/5 text-foreground"
                  : "border-border bg-background-1 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
              )}
            >
              <Icon aria-hidden="true" className="size-6 shrink-0 rounded-md" />
              <span className="min-w-0 flex-1 truncate text-start">
                {provider.label}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-md border transition",
                  on
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-transparent"
                )}
              >
                {on ? <Check size={14} /> : null}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Single hero card: gallery beside the base information column (titles,
    price, slug, features, installments). */
export function ProductHero({ product }: { product: Product }) {
  return (
    <SectionGroup title="نمای محصول">
      <SectionCard className="overflow-hidden">
        <div className="grid items-start gap-6 p-4 md:grid-cols-2 md:p-6">
          <GalleryBody product={product} />
          <div className="flex min-w-0 flex-col gap-6">
            <HeroInfoBody product={product} />
            <FeatureEditor product={product} bare />
            <InstallmentGrid product={product} bare />
          </div>
        </div>
      </SectionCard>
    </SectionGroup>
  )
}
