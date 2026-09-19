"use client"

import * as React from "react"
import { Eraser, ImagePlus, Minus, Plus, Trash2 } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import { Input } from "@workspace/ui/components/input"
import { PriceInput } from "@workspace/ui/components/price-input"
import {
  ResponsiveDialog,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import {
  ResponsiveAlertDialog,
  ResponsiveAlertDialogAction,
  ResponsiveAlertDialogCancel,
  ResponsiveAlertDialogContent,
  ResponsiveAlertDialogDescription,
  ResponsiveAlertDialogFooter,
  ResponsiveAlertDialogHeader,
  ResponsiveAlertDialogMedia,
  ResponsiveAlertDialogTitle,
} from "@workspace/ui/components/responsive-alert-dialog"
import { toastManager } from "@workspace/ui/components/toast"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { Tip } from "@workspace/ui/components/tooltip"
import { normalizePersianDigits } from "@workspace/ui/lib/normalize-persian-digits"
import { toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

import { applyVariants, patchProduct } from "../../_data/product-store"
import {
  effectiveCost,
  productMargin,
  variantMargin,
  variantTitle,
  type Product,
  type ProductVariant,
} from "../../_data/products"

const numberFormatter = new Intl.NumberFormat("fa-IR")

function salePercent(regular: number, sale: number | null): number | null {
  if (sale == null || sale >= regular) return null
  return Math.round(((regular - sale) / regular) * 100)
}

/** Colour scale for a margin: comfortable, thin, or selling at a loss. */
function marginTone(percent: number): string {
  if (percent >= 20) {
    return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
  }
  if (percent >= 10) return "bg-amber-500/10 text-amber-600 dark:text-amber-400"
  return "bg-destructive/10 text-destructive"
}

/** Margin chip shared by the summary strip and every variant row. */
function MarginChip({
  margin,
}: {
  margin: { amount: number; percent: number } | null
}) {
  if (!margin) return null
  return (
    <Tip
      label={`سود ${numberFormatter.format(margin.amount)} تومان روی هر فروش`}
    >
      <span
        className={cn(
          "rounded-full px-2 py-0.5 text-xss font-medium tabular-nums",
          marginTone(margin.percent)
        )}
      >
        سود ٪{numberFormatter.format(margin.percent)}
      </span>
    </Tip>
  )
}

export function StockInput({
  value,
  onChange,
  ariaLabel,
  placeholder,
}: {
  value: number | null
  onChange: (value: number | null) => void
  ariaLabel: string
  placeholder?: string
}) {
  return (
    <Input
      inputMode="numeric"
      dir="ltr"
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={value == null ? "" : String(value)}
      onChange={(event) => {
        const digits = event.target.value.replace(
          /[^\d\u06F0-\u06F9\u0660-\u0669]/g,
          ""
        )
        onChange(digits === "" ? null : Number(normalizePersianDigits(digits)))
      }}
      className="h-8 w-20 text-left font-mono tabular-nums"
    />
  )
}

export function SummaryStrip({ product }: { product: Product }) {
  const deals = product.variants.map((v) => v.salePrice ?? v.price)
  const min =
    deals.length > 0 ? Math.min(...deals) : (product.salePrice ?? product.price)
  const max =
    deals.length > 0 ? Math.max(...deals) : (product.salePrice ?? product.price)
  const onSale = product.variants.filter(
    (v) => v.salePrice != null && v.salePrice < v.price
  ).length
  const margin = productMargin(product)
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-b border-border/60 bg-muted/30 px-4 py-3 text-sm">
      <span className="flex items-center gap-1.5 tabular-nums">
        <span className="text-muted-foreground">
          {product.variants.length > 0 ? "بازه قیمت:" : "قیمت:"}
        </span>
        <span className="font-medium">
          {deals.length > 1
            ? `${numberFormatter.format(min)} – ${numberFormatter.format(max)}`
            : numberFormatter.format(min)}
        </span>
        <TomanIcon className="size-3.5 text-muted-foreground" />
      </span>
      <span className="flex items-center gap-1.5 tabular-nums">
        <span className="text-muted-foreground">موجودی کل:</span>
        {product.trackStock ? (
          <span
            className={cn(
              "font-medium",
              product.stock === 0 && "text-destructive"
            )}
          >
            {toFaNumber(product.stock)} عدد
          </span>
        ) : (
          <span className="font-medium text-muted-foreground">نامحدود</span>
        )}
      </span>
      {onSale > 0 ? (
        <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
          {toFaNumber(onSale)} ترکیب در حراج
        </span>
      ) : null}
      <span className="flex items-center gap-1.5 tabular-nums">
        <span className="text-muted-foreground">حاشیه سود:</span>
        {margin ? (
          <span className="flex items-center gap-1.5">
            <span className="font-medium">
              ٪{numberFormatter.format(margin.percent)}
            </span>
            <span className="text-xs text-muted-foreground">
              ({numberFormatter.format(margin.amount)} تومان)
            </span>
          </span>
        ) : (
          <span className="font-medium text-muted-foreground">
            قیمت تمام‌شده ثبت نشده
          </span>
        )}
      </span>
    </div>
  )
}

/** Simple product (no option groups): one price, one sale price, one cost,
    one stock. */
export function SimplePricing({ product }: { product: Product }) {
  const margin = variantMargin(product)
  return (
    <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">قیمت</span>
        <span className="flex items-center gap-1.5">
          <PriceInput
            value={product.price}
            min={0}
            onValueChange={(value) => {
              if (value == null) return
              patchProduct(product.id, { price: value })
            }}
            aria-label="قیمت"
            className="h-9"
          />
          <TomanIcon className="size-4 shrink-0 text-muted-foreground" />
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">قیمت حراجی</span>
        <span className="flex items-center gap-1.5">
          <PriceInput
            value={product.salePrice}
            min={0}
            onValueChange={(value) =>
              patchProduct(product.id, { salePrice: value })
            }
            placeholder="-"
            aria-label="قیمت حراجی"
            className="h-9"
          />
          <TomanIcon className="size-4 shrink-0 text-muted-foreground" />
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="flex items-center gap-2 text-sm font-medium">
          قیمت تمام‌شده
          <MarginChip margin={margin} />
        </span>
        <span className="flex items-center gap-1.5">
          <PriceInput
            value={product.cost === 0 ? null : product.cost}
            min={0}
            onValueChange={(value) =>
              patchProduct(product.id, { cost: value ?? 0 })
            }
            placeholder="-"
            aria-label="قیمت تمام‌شده"
            className="h-9"
          />
          <TomanIcon className="size-4 shrink-0 text-muted-foreground" />
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">موجودی</span>
        {product.trackStock ? (
          <StockInput
            value={product.stock}
            ariaLabel="موجودی"
            onChange={(value) =>
              patchProduct(product.id, { stock: value ?? 0 })
            }
          />
        ) : (
          <span className="flex h-9 items-center text-sm text-muted-foreground">
            نامحدود
          </span>
        )}
      </div>
    </div>
  )
}

/** Bulk bar - WooCommerce-style "apply to all combinations". */
export function BulkBar({
  product,
  count,
}: {
  product: Product
  count: number
}) {
  const [price, setPrice] = React.useState<number | null>(null)
  const [compareAt, setCompareAt] = React.useState<number | null>(null)
  const [compareAtTouched, setCompareAtTouched] = React.useState(false)
  const [cost, setCost] = React.useState<number | null>(null)
  const [stock, setStock] = React.useState<number | null>(null)

  const dirty =
    price != null || compareAtTouched || cost != null || stock != null

  const apply = () => {
    if (!dirty) return
    applyVariants(
      product,
      product.variants.map((v) => ({
        ...v,
        ...(price != null ? { price } : null),
        ...(compareAtTouched ? { salePrice: compareAt } : null),
        ...(cost != null ? { cost } : null),
        ...(stock != null ? { stock } : null),
      }))
    )
    toastManager.add({
      title: `روی ${toFaNumber(count)} ترکیب اعمال شد`,
      type: "success",
    })
    setPrice(null)
    setCompareAt(null)
    setCompareAtTouched(false)
    setCost(null)
    setStock(null)
  }

  const clearSale = () => {
    applyVariants(
      product,
      product.variants.map((v) => ({ ...v, salePrice: null }))
    )
    toastManager.add({ title: "حراجی همه ترکیب‌ها پاک شد", type: "success" })
  }

  return (
    <div className="flex flex-wrap items-end gap-2 border-b border-border/60 p-4">
      <div className="flex min-w-36 flex-1 flex-col gap-1.5">
        <span className="text-xs text-muted-foreground">قیمت همه</span>
        <PriceInput
          value={price}
          min={0}
          onValueChange={setPrice}
          placeholder="-"
          aria-label="قیمت همه ترکیب‌ها"
          className="h-8"
        />
      </div>
      <div className="flex min-w-36 flex-1 flex-col gap-1.5">
        <span className="text-xs text-muted-foreground">حراجی همه</span>
        <PriceInput
          value={compareAt}
          min={0}
          onValueChange={(value) => {
            setCompareAt(value)
            setCompareAtTouched(true)
          }}
          placeholder="-"
          aria-label="قیمت حراجی همه ترکیب‌ها"
          className="h-8"
        />
      </div>
      <div className="flex min-w-36 flex-1 flex-col gap-1.5">
        <span className="text-xs text-muted-foreground">تمام‌شده همه</span>
        <PriceInput
          value={cost}
          min={0}
          onValueChange={setCost}
          placeholder="-"
          aria-label="قیمت تمام‌شده همه ترکیب‌ها"
          className="h-8"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-muted-foreground">موجودی همه</span>
        {product.trackStock ? (
          <StockInput
            value={stock}
            placeholder="-"
            ariaLabel="موجودی همه ترکیب‌ها"
            onChange={setStock}
          />
        ) : (
          <span className="flex h-8 items-center text-xs text-muted-foreground">
            نامحدود
          </span>
        )}
      </div>
      <Button size="sm" disabled={!dirty} onClick={apply}>
        اعمال روی همه
      </Button>
      <Button
        leadingIcon={Eraser}
        size="sm"
        variant="ghost"
        onClick={clearSale}
      >
        پاک‌سازی حراجی
      </Button>
    </div>
  )
}

/** Stock stepper for a tracked variant; untracked variants show نامحدود. */
function VariantStockField({
  product,
  variant,
  title,
  onSetStock,
}: {
  product: Product
  variant: ProductVariant
  title: string
  onSetStock: (stock: number) => void
}) {
  return (
    <>
      <span className="flex flex-col gap-1">
        <span className="text-xss text-muted-foreground">موجودی</span>
        {product.trackStock ? (
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={cn(
                "size-2 shrink-0 rounded-full",
                variant.stock === 0
                  ? "bg-destructive"
                  : variant.stock <= 5
                    ? "bg-amber-500"
                    : "bg-emerald-500"
              )}
            />
            <ButtonGroup>
              <Tip label="یک واحد کم‌تر">
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={`کاهش موجودی ${title}`}
                  disabled={variant.stock <= 0}
                  onClick={() => onSetStock(variant.stock - 1)}
                >
                  <Minus />
                </Button>
              </Tip>
              <Input
                data-slot="button-group-text"
                value={String(variant.stock)}
                inputMode="numeric"
                dir="ltr"
                aria-label={`موجودی ${title}`}
                onChange={(event) => {
                  const digits = event.target.value.replace(
                    /[^\d\u06F0-\u06F9\u0660-\u0669]/g,
                    ""
                  )
                  onSetStock(
                    digits === "" ? 0 : Number(normalizePersianDigits(digits))
                  )
                }}
                className="h-7 w-12 border-y px-1 text-center text-sm tabular-nums"
              />
              <Tip label="یک واحد بیش‌تر">
                {/* The tooltip trigger re-tags this button's `data-slot`, so
                    ButtonGroup's «drop the doubled edge» rule no longer sees
                    it - state the shared edge here instead. */}
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={`افزایش موجودی ${title}`}
                  onClick={() => onSetStock(variant.stock + 1)}
                  className="border-s-0!"
                >
                  <Plus />
                </Button>
              </Tip>
            </ButtonGroup>
          </span>
        ) : (
          <span className="flex h-8 items-center text-xs text-muted-foreground">
            نامحدود
          </span>
        )}
      </span>
    </>
  )
}

/** Delete-variant confirmation with the pricing consequence spelled out. */
function VariantDeleteDialog({
  title,
  open,
  onOpenChange,
  onConfirm,
}: {
  title: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}) {
  return (
    <ResponsiveAlertDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveAlertDialogContent>
        <ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogMedia>
            <Trash2 className="size-6 text-destructive" />
          </ResponsiveAlertDialogMedia>
          <ResponsiveAlertDialogTitle>
            حذف ترکیب «{title}»؟
          </ResponsiveAlertDialogTitle>
          <ResponsiveAlertDialogDescription>
            این ترکیب با قیمت و موجودی‌اش حذف می‌شود و جمع‌ها از نو حساب
            می‌گردند.
          </ResponsiveAlertDialogDescription>
        </ResponsiveAlertDialogHeader>
        <ResponsiveAlertDialogFooter>
          <ResponsiveAlertDialogCancel variant="ghost">
            انصراف
          </ResponsiveAlertDialogCancel>
          <ResponsiveAlertDialogAction
            variant="destructive"
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
          >
            حذف ترکیب
          </ResponsiveAlertDialogAction>
        </ResponsiveAlertDialogFooter>
      </ResponsiveAlertDialogContent>
    </ResponsiveAlertDialog>
  )
}

/** Variant image picker over the product gallery, with a cover fallback. */
function VariantImageDialog({
  product,
  variant,
  open,
  onOpenChange,
  onPick,
}: {
  product: Product
  variant: ProductVariant
  open: boolean
  onOpenChange: (open: boolean) => void
  onPick: (src: string | null) => void
}) {
  const title = variantTitle(variant, product.classId, product.customValues)
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogPopup className="lg:max-w-sm">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>تصویر ترکیب «{title}»</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            یکی از تصاویر گالری را انتخاب کنید، یا به کاور برگردید.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogPanel className="px-4 pb-2">
          <div className="grid grid-cols-4 gap-2">
            <Tip label="به کاور محصول برگردد" side="bottom">
              <button
                type="button"
                aria-pressed={variant.image == null}
                aria-label="کاور محصول"
                onClick={() => {
                  onPick(null)
                  onOpenChange(false)
                }}
                className={cn(
                  "relative aspect-square overflow-hidden rounded-lg bg-muted transition outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  variant.image == null
                    ? "ring-2 ring-primary"
                    : "opacity-70 hover:opacity-100"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={product.image}
                  alt="کاور محصول"
                  className="size-full object-cover"
                  draggable={false}
                />
                <span className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-center text-xss text-white">
                  کاور
                </span>
              </button>
            </Tip>
            {product.gallery
              .filter((item) => item.kind === "image")
              .map((item, position) => {
                const active = variant.image === item.src
                return (
                  <Tip
                    key={item.id}
                    label={
                      item.alt?.trim() || `تصویر ${toFaNumber(position + 1)}`
                    }
                    side="bottom"
                  >
                    <button
                      type="button"
                      aria-pressed={active}
                      aria-label={`تصویر ${position + 1}`}
                      onClick={() => {
                        onPick(item.src)
                        onOpenChange(false)
                      }}
                      className={cn(
                        "aspect-square overflow-hidden rounded-lg bg-muted transition outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                        active
                          ? "ring-2 ring-primary"
                          : "opacity-70 hover:opacity-100"
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.src}
                        alt=""
                        className="size-full object-cover"
                        draggable={false}
                      />
                    </button>
                  </Tip>
                )
              })}
          </div>
        </ResponsiveDialogPanel>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

export function VariantRow({
  product,
  variant,
  dup,
  onDelete,
}: {
  product: Product
  variant: ProductVariant
  dup: "original" | "repeat" | null
  onDelete: () => void
}) {
  const title = variantTitle(variant, product.classId, product.customValues)
  const percent = salePercent(variant.price, variant.salePrice)
  const margin = variantMargin(product, variant)
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const [imageOpen, setImageOpen] = React.useState(false)
  const setBarcode = (barcode: string | null) =>
    applyVariants(
      product,
      product.variants.map((v) => (v.id === variant.id ? { ...v, barcode } : v))
    )
  const setCost = (cost: number) =>
    applyVariants(
      product,
      product.variants.map((v) => (v.id === variant.id ? { ...v, cost } : v))
    )
  const setStock = (stock: number) =>
    applyVariants(
      product,
      product.variants.map((v) =>
        v.id === variant.id ? { ...v, stock: Math.max(0, stock) } : v
      )
    )
  const setImage = (src: string | null) =>
    applyVariants(
      product,
      product.variants.map((v) =>
        v.id === variant.id ? { ...v, image: src } : v
      )
    )
  return (
    <li
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-2 border-b p-4 last:border-b-0",
        dup === "original" && "ring-2 ring-primary ring-inset",
        dup === "repeat" && "ring-1 ring-destructive/50 ring-inset"
      )}
    >
      <Tip label="انتخاب تصویر از گالری">
        <button
          type="button"
          aria-label={`تصویر ترکیب ${title}`}
          onClick={() => setImageOpen(true)}
          className="relative shrink-0 rounded-lg transition outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={variant.image || product.image}
            alt=""
            className="size-10 rounded-lg bg-muted object-cover"
            draggable={false}
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 grid place-items-center rounded-lg bg-black/0 text-white opacity-0 transition hover:bg-black/40 hover:opacity-100"
          >
            <ImagePlus size={16} />
          </span>
        </button>
      </Tip>
      <span className="flex min-w-40 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
          {title}
          {percent != null ? (
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xss font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
              ٪{toFaNumber(percent)}
            </span>
          ) : null}
          {dup === "repeat" ? (
            <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xss font-medium text-destructive tabular-nums">
              تکراری
            </span>
          ) : null}
          <MarginChip margin={margin} />
        </span>
        <span className="flex flex-wrap items-center gap-2">
          <span
            dir="ltr"
            className="text-left font-mono text-xss text-muted-foreground"
          >
            {variant.sku}
          </span>
          {/* GTIN is scanned, not typed - so it commits on blur instead of
              writing the store on every keystroke. */}
          <Input
            key={`bc-${variant.id}-${variant.barcode ?? ""}`}
            dir="ltr"
            defaultValue={variant.barcode ?? ""}
            onBlur={(event) => {
              const next = event.target.value.trim()
              const value = next === "" ? null : next
              if (value !== (variant.barcode ?? null)) setBarcode(value)
            }}
            placeholder="بارکد (GTIN)…"
            aria-label={`بارکد ${title}`}
            className="h-6 w-40 border-dashed px-1.5 font-mono text-xss tabular-nums"
          />
        </span>
      </span>
      <span className="flex flex-col gap-1">
        <span className="text-xss text-muted-foreground">قیمت</span>
        <span className="flex items-center gap-1">
          <PriceInput
            value={variant.price}
            min={0}
            onValueChange={(value) => {
              if (value == null) return
              applyVariants(
                product,
                product.variants.map((v) =>
                  v.id === variant.id ? { ...v, price: value } : v
                )
              )
            }}
            aria-label={`قیمت ${title}`}
            className="h-8 w-28"
          />
          <TomanIcon className="size-3.5 shrink-0 text-muted-foreground" />
        </span>
      </span>
      <span className="flex flex-col gap-1">
        <span className="text-xss text-muted-foreground">حراجی</span>
        <PriceInput
          value={variant.salePrice}
          min={0}
          onValueChange={(value) =>
            applyVariants(
              product,
              product.variants.map((v) =>
                v.id === variant.id ? { ...v, salePrice: value } : v
              )
            )
          }
          placeholder="-"
          aria-label={`حراجی ${title}`}
          className="h-8 w-28"
        />
      </span>
      <span className="flex flex-col gap-1">
        <span className="text-xss text-muted-foreground">
          {effectiveCost(product, variant) > 0 && variant.cost === 0
            ? "تمام‌شده (ارثی)"
            : "تمام‌شده"}
        </span>
        <span className="flex items-center gap-1">
          <PriceInput
            value={variant.cost === 0 ? null : variant.cost}
            min={0}
            onValueChange={(value) => setCost(value ?? 0)}
            placeholder="-"
            aria-label={`قیمت تمام‌شده ${title}`}
            className="h-8 w-28"
          />
          <TomanIcon className="size-3.5 shrink-0 text-muted-foreground" />
        </span>
      </span>
      <VariantStockField
        product={product}
        variant={variant}
        title={title}
        onSetStock={setStock}
      />
      <span className="flex flex-col gap-1">
        <span aria-hidden="true" className="invisible text-xss select-none">
          حذف
        </span>
        <Tip label="حذف ترکیب">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`حذف ترکیب ${title}`}
            className="shrink-0 text-muted-foreground hover:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 />
          </Button>
        </Tip>
      </span>

      <VariantDeleteDialog
        title={title}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={onDelete}
      />
      <VariantImageDialog
        product={product}
        variant={variant}
        open={imageOpen}
        onOpenChange={setImageOpen}
        onPick={setImage}
      />
    </li>
  )
}
