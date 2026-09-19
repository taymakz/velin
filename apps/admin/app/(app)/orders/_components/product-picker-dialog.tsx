"use client"

import * as React from "react"
import { Minus, Plus, Trash2 } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogClose,
  DialogPopup,
} from "@workspace/ui/components/dialog"
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@workspace/ui/components/select"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { Tip } from "@workspace/ui/components/tooltip"
import { toFaNumber } from "@workspace/ui/lib/format"

import { ScrollFadeBox } from "@/components/scroll-fade-box"
import { type ProductsTableSelection } from "../../products/_components/products-table"
import { EmbeddedProductsTable } from "../../products/_components/embedded-products-table"
import {
  findOptionValue,
  findProductClass,
} from "../../products/_data/product-classes"
import type { OrderProduct } from "../_data/orders"
import type {
  Product as StoreProduct,
  ProductVariant,
} from "../../products/_data/products"

const numberFormatter = new Intl.NumberFormat("fa-IR")

/** Resolves a variant's `groupId → valueId` map to a readable Persian label. */
// eslint-disable-next-line react-doctor/only-export-components -- pure helper co-located with its sole consumer (this dialog)
export function variantLabel(
  product: StoreProduct,
  variant: ProductVariant
): string {
  const productClass = findProductClass(product.classId)
  return Object.entries(variant.optionValueIds)
    .map(([groupId, valueId]) => {
      const group = productClass?.optionGroups.find((g) => g.id === groupId)
      return group ? findOptionValue(group, valueId)?.label : undefined
    })
    .filter(Boolean)
    .join(" · ")
}

function toLineItem(
  product: StoreProduct,
  variant: ProductVariant | null,
  qty: number
): OrderProduct {
  return {
    id: `${product.id}:${variant?.id ?? "base"}`,
    name: product.name,
    variant: variant ? variantLabel(product, variant) : "",
    price: variant?.price ?? product.price,
    qty,
    image: variant?.image ?? product.image,
  }
}

function Price({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 tabular-nums">
      <span className="text-sm">{numberFormatter.format(value)}</span>
      <TomanIcon className="size-3 text-muted-foreground" />
    </span>
  )
}

function QtyStepper({
  qty,
  onChange,
}: {
  qty: number
  onChange: (qty: number) => void
}) {
  return (
    <span className="flex items-center rounded-full border">
      <button
        type="button"
        aria-label="کاهش تعداد"
        className="grid size-9 place-items-center rounded-full outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50"
        onClick={() => onChange(Math.max(1, qty - 1))}
      >
        <Minus size={16} />
      </button>
      <span className="w-8 text-center text-base tabular-nums">
        {numberFormatter.format(qty)}
      </span>
      <button
        type="button"
        aria-label="افزایش تعداد"
        className="grid size-9 place-items-center rounded-full outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50"
        onClick={() => onChange(qty + 1)}
      >
        <Plus size={16} />
      </button>
    </span>
  )
}

/**
 * Responsive dialog for one product: pick a value per option group (products
 * without variants skip straight to the quantity stepper), set the quantity
 * and hand the line item back to the picker.
 */
function VariantDialog({
  product,
  open,
  onOpenChange,
  onAdd,
}: {
  product: StoreProduct
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdd: (item: OrderProduct) => void
}) {
  const optionGroups = findProductClass(product.classId)?.optionGroups ?? []
  // Seed from the first in-stock variant (not each group's first value):
  // first-values can name a combination that doesn't exist, leaving `matched`
  // null with an empty label and the wrong price/stock until the seller
  // touches a dropdown.
  const [selections, setSelections] = React.useState<Record<string, string>>(
    () => {
      const first =
        product.variants.find((v) => v.stock > 0) ?? product.variants[0]
      return Object.fromEntries(
        optionGroups.map((g) => [
          g.id,
          first?.optionValueIds[g.id] ?? g.values[0]!.id,
        ])
      )
    }
  )
  const [qty, setQty] = React.useState(1)

  // The parent remounts this dialog (via `key`) per open, so the
  // initializers above always seed from the product being picked.

  const matched =
    product.variants.find((variant) =>
      optionGroups.every(
        (g) => variant.optionValueIds[g.id] === selections[g.id]
      )
    ) ?? null
  const price = matched?.price ?? product.price
  const stock = matched ? matched.stock : product.stock
  const soldOut = stock === 0

  const handleAdd = () => {
    onAdd(toLineItem(product, matched, qty))
    onOpenChange(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-md">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>{product.name}</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <Price value={price} />
            <span className="text-xs text-muted-foreground">
              {soldOut ? "ناموجود" : `موجودی: ${toFa(stock)}`}
            </span>
          </div>

          {optionGroups.map((group) => (
            <div key={group.id} className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                {group.label}
              </span>
              <Select
                value={selections[group.id]}
                onValueChange={(value) =>
                  setSelections((prev) => ({
                    ...prev,
                    [group.id]: (value ?? prev[group.id]!) as string,
                  }))
                }
              >
                <SelectTrigger size="lg">
                  <span className="truncate">
                    {findOptionValue(group, selections[group.id]!)?.label ??
                      group.values[0]?.label}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  {group.values.map((value) => (
                    <SelectItem key={value.id} value={value.id}>
                      {value.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}

          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-muted-foreground">
              تعداد
            </span>
            <QtyStepper qty={qty} onChange={setQty} />
          </div>
        </ResponsiveDialogPanel>

        {/* Full-width two-in-a-row on mobile, content-sized row on sm+. */}
        <ResponsiveDialogFooter className="grid grid-cols-2 gap-2 sm:flex sm:flex-row sm:items-center sm:justify-end">
          <ResponsiveDialogClose
            render={
              <Button
                variant="ghost"
                type="button"
                className="w-full sm:w-auto"
              />
            }
          >
            انصراف
          </ResponsiveDialogClose>
          <Button
            leadingIcon={Plus}
            disabled={soldOut}
            onClick={handleAdd}
            className="w-full sm:w-auto"
          >
            افزودن
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

function toFa(value: number) {
  return numberFormatter.format(value)
}

/**
 * Full-screen product picker in the related-products dialog style: the
 * products table itself (search, filters, grid/table views) hosted in a
 * fullscreen dialog, with the pick count + close in the header and the
 * cart strip at the bottom. Tapping a row/card opens the variant dialog
 * first (never a direct add); `cart` mode collects several items and
 * submits them at once (new-order flow), `single` mode returns the first
 * picked item (detail-page add item).
 */
export function ProductPickerDialog({
  open,
  onOpenChange,
  title,
  description,
  mode,
  submitLabel = "ثبت سفارش",
  onSubmit,
  onPick,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  mode: "cart" | "single"
  submitLabel?: string
  onSubmit?: (items: OrderProduct[]) => void
  onPick?: (item: OrderProduct) => void
}) {
  const [active, setActive] = React.useState<StoreProduct | null>(null)
  const [variantOpen, setVariantOpen] = React.useState(false)
  // Bumped per open so the dialog remounts fresh (selections/qty reset)
  // while staying mounted across close for the exit animation.
  const [openCount, setOpenCount] = React.useState(0)
  const [cart, setCart] = React.useState<OrderProduct[]>([])

  const reset = React.useCallback(() => {
    setActive(null)
    setVariantOpen(false)
    setCart([])
  }, [])

  // The variant dialog stays mounted (driven by `variantOpen`, not by
  // `active`) so its enter animation always plays: mounting already-open
  // skips it. Opening paints one frame closed first, then flips open.
  // Tapping any row/card in the embedded table lands here - the variant
  // is always asked first, never added directly.
  const openVariant = React.useCallback((product: StoreProduct) => {
    setActive(product)
    setVariantOpen(false)
    setOpenCount((c) => c + 1)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setVariantOpen(true))
    })
  }, [])

  const handleOpenChange = (next: boolean) => {
    onOpenChange(next)
    if (!next) reset()
  }

  const add = (item: OrderProduct) => {
    if (mode === "single") {
      onPick?.(item)
      handleOpenChange(false)
      return
    }
    setCart((prev) => {
      const existing = prev.find((line) => line.id === item.id)
      if (existing) {
        return prev.map((line) =>
          line.id === item.id ? { ...line, qty: line.qty + item.qty } : line
        )
      }
      return [...prev, item]
    })
  }

  const setQty = (id: string, qty: number) => {
    setCart((prev) =>
      qty <= 0
        ? prev.filter((line) => line.id !== id)
        : prev.map((line) => (line.id === id ? { ...line, qty } : line))
    )
  }

  // Products already in the cart read as picked (ring state in the
  // embedded table); tapping one opens its variant dialog again.
  const selectedIds = React.useMemo(() => {
    const ids = new Set<string>()
    for (const line of cart) ids.add(line.id.slice(0, line.id.indexOf(":")))
    return ids
  }, [cart])
  const selection = React.useMemo<ProductsTableSelection>(
    () => ({ selectedIds, onToggle: openVariant, excludeIds: [] }),
    [selectedIds, openVariant]
  )

  // Every open is a fresh session: the embedded list remounts (so last
  // time's search, filters and page never leak into the next pick).
  const [session, setSession] = React.useState(0)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setSession((count) => count + 1)
  }

  const cartTotal = cart.reduce((sum, line) => sum + line.price * line.qty, 0)

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPopup fullScreen showCloseButton={false} dir="rtl">
      <div className="flex items-center gap-2 border-b p-4">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-medium">{title}</h2>
          {description ? (
            <p className="truncate text-xs text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        <div className="ms-auto flex shrink-0 items-center gap-2">
          {mode === "cart" ? (
            <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
              {toFaNumber(cart.length)} انتخاب
            </span>
          ) : null}
          <DialogClose
            render={<Button variant="ghost" size="sm" type="button" />}
          >
            بستن
          </DialogClose>
        </div>
      </div>

      <EmbeddedProductsTable session={session} selection={selection} />

        {mode === "cart" ? (
          <div className="flex flex-col gap-3 border-t bg-card p-4 sm:flex-row sm:items-center">
            {cart.length > 0 ? (
              <ScrollFadeBox className="pb-1 sm:pb-0">
                <div className="flex gap-2">
                  {cart.map((line) => (
                  <span
                    key={line.id}
                    className="bg-background-1 flex shrink-0 items-center gap-1.5 rounded-full border py-1 ps-3 pe-1.5 text-xs"
                  >
                    <Tip
                    label={`${line.name}${line.variant ? ` - ${line.variant}` : ""}`}
                  >
                    <span className="max-w-40 truncate">
                      {line.name}
                      {line.variant ? ` - ${line.variant}` : ""}
                    </span>
                  </Tip>
                    <QtyStepper
                      qty={line.qty}
                      onChange={(qty) => setQty(line.id, qty)}
                    />
                    <button
                      type="button"
                      aria-label="حذف"
                      className="grid size-5 place-items-center rounded-full text-muted-foreground outline-none hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/50"
                      onClick={() => setQty(line.id, 0)}
                    >
                      <Trash2 size={12} />
                    </button>
                  </span>
                  ))}
                </div>
              </ScrollFadeBox>
            ) : (
              <p className="text-xs text-muted-foreground">
                برای افزودن، روی محصولات کلیک کنید.
              </p>
            )}
            <div className="flex items-center justify-between gap-3 sm:ms-auto sm:justify-end">
              <span className="flex items-center gap-1 text-sm tabular-nums">
                <span className="text-muted-foreground">جمع:</span>
                {numberFormatter.format(cartTotal)}
                <TomanIcon className="size-3.5 text-muted-foreground" />
              </span>
              <Button
                size="lg"
                disabled={cart.length === 0}
                onClick={() => {
                  onSubmit?.(cart)
                  handleOpenChange(false)
                }}
              >
                {submitLabel}
              </Button>
            </div>
          </div>
        ) : null}

        {active ? (
          <VariantDialog
            key={`${active.id}-${openCount}`}
            product={active}
            open={variantOpen}
            onOpenChange={(next) => {
              if (!next) setVariantOpen(false)
            }}
            onAdd={add}
          />
        ) : null}
      </DialogPopup>
    </Dialog>
  )
}
