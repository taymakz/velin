"use client"

import { Check } from "lucide-react"

import { Switch } from "@workspace/ui/components/switch"
import { toastManager } from "@workspace/ui/components/toast"
import { cn } from "@workspace/ui/lib/utils"

import { findProductClass } from "../../_data/product-classes"
import { patchProduct } from "../../_data/product-store"
import type { Product } from "../../_data/products"

const MODES = [
  {
    id: "simple",
    title: "قیمت تکی (ساده)",
    desc: "یک قیمت و موجودی برای کل محصول",
  },
  {
    id: "variable",
    title: "قیمت جداگانه هر ترکیب",
    desc: "هر ترکیب قیمت و موجودی خودش را دارد",
  },
] as const

/** Pricing mode switch as selectable grid cards - the checked card carries
    the primary border, mirroring the installment cards. Only meaningful
    for classes that actually have option groups. */
export function VariantModeSwitch({
  product,
  onRequest,
}: {
  product: Product
  onRequest: (mode: "simple" | "variable") => void
}) {
  const groups = findProductClass(product.classId)?.optionGroups ?? []
  if (groups.length === 0) return null

  // Stacked on small screens, two cards per row on desktop.
  return (
    <div className="flex flex-col gap-2 border-b border-border/60 p-4 sm:grid sm:grid-cols-2">
      {MODES.map((mode) => {
        const on = product.pricingMode === mode.id
        return (
          <button
            key={mode.id}
            type="button"
            aria-pressed={on}
            onClick={() => onRequest(mode.id)}
            className={cn(
              "flex items-center gap-2 rounded-xl border p-3 text-start transition outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
              on
                ? "border-primary bg-primary/5 text-foreground"
                : "border-border bg-background-1 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
            )}
          >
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
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium">{mode.title}</span>
              <span className="truncate text-xs opacity-80">{mode.desc}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** Stock tracking switch - off means unlimited, quantity inputs go away. */
export function StockTrackToggle({ product }: { product: Product }) {
  return (
    <label className="flex items-center gap-2.5 border-b border-border/60 px-4 py-2.5 text-sm transition-colors outline-none focus-within:bg-muted/50 hover:bg-muted/50">
      <Switch
        checked={product.trackStock}
        onCheckedChange={(checked) => {
          const on = checked === true
          patchProduct(product.id, { trackStock: on })
          toastManager.add({
            title: on ? "مدیریت موجودی فعال شد" : "موجودی نامحدود شد",
            type: "success",
          })
        }}
        aria-label="مدیریت موجودی"
      />
      <span className="flex flex-col">
        <span className="font-medium">مدیریت موجودی</span>
        <span className="text-xs text-muted-foreground">
          خاموش = نامحدود؛ تعداد فقط وقتی روشن است دنبال می‌شود
        </span>
      </span>
    </label>
  )
}

/** Unavailability notice until the first price lands. */
export function UnpricedBanner({ product }: { product: Product }) {
  const priced =
    product.pricingMode === "simple"
      ? product.price > 0
      : product.variants.some((v) => v.price > 0)
  if (priced) return null
  return (
    <p className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs leading-5 text-amber-700 dark:text-amber-400">
      هنوز قیمتی ثبت نشده است - محصول تا ثبت اولین قیمت ناموجود است.
    </p>
  )
}
