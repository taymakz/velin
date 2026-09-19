"use client"

import * as React from "react"
import { RefreshCcw } from "lucide-react"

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
import { toFaNumber } from "@workspace/ui/lib/format"

import { SectionCard, SectionGroup } from "@/components/section"

import { findProductClass } from "../../_data/product-classes"
import { comboKey, type Product } from "../../_data/products"
import { applyVariants, patchProduct } from "../../_data/product-store"
import {
  BulkBar,
  SimplePricing,
  SummaryStrip,
  VariantRow,
} from "./product-pricing"
import { VariantBuilder } from "./product-variant-builder"
import {
  UnpricedBanner,
  StockTrackToggle,
  VariantModeSwitch,
} from "./product-variant-mode"

export function ProductVariants({ product }: { product: Product }) {
  const groups = findProductClass(product.classId)?.optionGroups ?? []
  const hasGroups = groups.length > 0
  const [modeConfirm, setModeConfirm] = React.useState<
    "simple" | "variable" | null
  >(null)

  const requestMode = (mode: "simple" | "variable") => {
    if (mode === product.pricingMode) return
    setModeConfirm(mode)
  }

  const confirmMode = () => {
    if (!modeConfirm) return
    // Switching wipes pricing - the product stays unavailable (stock 0,
    // price 0) until at least one price is added.
    patchProduct(product.id, {
      pricingMode: modeConfirm,
      variants: [],
      price: 0,
      salePrice: null,
      stock: 0,
    })
    toastManager.add({
      title:
        modeConfirm === "simple"
          ? "حالت قیمت تکی فعال شد - تا ثبت قیمت ناموجود است"
          : "حالت تنوع فعال شد - تا ثبت قیمت ناموجود است",
      type: "success",
    })
    setModeConfirm(null)
  }

  // Duplicate combinations: the first occurrence keeps the primary ring,
  // repeats get flagged - each value should land exactly once.
  const duplicates = React.useMemo(() => {
    const order = new Map<string, string[]>()
    for (const variant of product.variants) {
      const key = comboKey(variant.optionValueIds)
      if (key === "") continue
      order.set(key, [...(order.get(key) ?? []), variant.id])
    }
    const first = new Set<string>()
    const repeat = new Set<string>()
    for (const ids of order.values()) {
      if (ids.length < 2) continue
      first.add(ids[0]!)
      for (const id of ids.slice(1)) repeat.add(id)
    }
    return { first, repeat }
  }, [product.variants])

  const generateFromCombos = (combos: Record<string, string>[]) => {
    // Append-only: existing rows (and their manual prices) are never
    // touched - only combinations missing from the table are created.
    const existing = new Set(
      product.variants.map((v) => comboKey(v.optionValueIds))
    )
    const fresh = combos.filter((optionValueIds) => {
      const key = comboKey(optionValueIds)
      return key !== "" && !existing.has(key)
    })
    if (fresh.length === 0) {
      toastManager.add({ title: "ترکیب تازه‌ای نیست", type: "success" })
      return
    }
    // Continue the v-sequence past the highest live id so ids never collide
    // after deletions.
    const startIndex = product.variants.reduce((max, v) => {
      const match = /-v(\d+)$/.exec(v.id)
      return match ? Math.max(max, Number(match[1])) : max
    }, product.variants.length)
    // New rows start unpriced - the seller prices each one explicitly.
    applyVariants(product, [
      ...product.variants,
      ...fresh.map((optionValueIds, index) => ({
        id: `${product.id}-v${startIndex + index + 1}`,
        sku: `${product.sku}-${Object.values(optionValueIds)
          .map((valueId) => valueId.toUpperCase())
          .join("-")}`,
        barcode: null,
        optionValueIds,
        price: 0,
        salePrice: null,
        cost: 0,
        stock: 0,
        image: null,
        weightGrams: null,
      })),
    ])
    toastManager.add({
      title: `${toFaNumber(fresh.length)} ترکیب تازه اضافه شد - حالا قیمت بدهید`,
      type: "success",
    })
  }

  const handleGenerate = (combos: Record<string, string>[]) => {
    generateFromCombos(combos)
  }

  return (
    <SectionGroup
      title="تنوع‌ها و قیمت‌گذاری"
      description={
        !hasGroups
          ? "این کلاس تنوع ندارد - قیمت و موجودی تکی."
          : "اول ترکیب‌ها را بسازید، بعد به هر ترکیب قیمت و موجودی بدهید."
      }
    >
      <SectionCard>
        <StockTrackToggle product={product} />
        <SummaryStrip product={product} />

        <VariantModeSwitch product={product} onRequest={requestMode} />
        <UnpricedBanner product={product} />

        {!hasGroups || product.pricingMode === "simple" ? (
          <SimplePricing product={product} />
        ) : (
          <>
            <VariantBuilder
              key={`${product.id}:${product.classId}`}
              product={product}
              groups={groups}
              onGenerate={handleGenerate}
            />
            {product.variants.length === 0 ? (
              <p className="p-4 text-sm leading-6 text-muted-foreground">
                هنوز ترکیبی ساخته نشده است - بالا گروه‌ها و مقادیر را انتخاب
                کنید و «ساخت ترکیب» را بزنید، بعد به هر ترکیب قیمت و موجودی
                بدهید.
              </p>
            ) : (
              <>
                <BulkBar product={product} count={product.variants.length} />

                <ul className="flex flex-col">
                  {product.variants.map((variant) => (
                    <VariantRow
                      key={variant.id}
                      product={product}
                      variant={variant}
                      dup={
                        duplicates.repeat.has(variant.id)
                          ? "repeat"
                          : duplicates.first.has(variant.id)
                            ? "original"
                            : null
                      }
                      onDelete={() => {
                        applyVariants(
                          product,
                          product.variants.filter((v) => v.id !== variant.id)
                        )
                        toastManager.add({
                          title: "ترکیب حذف شد",
                          type: "success",
                        })
                      }}
                    />
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </SectionCard>

      <ResponsiveAlertDialog
        open={modeConfirm !== null}
        onOpenChange={(open) => {
          if (!open) setModeConfirm(null)
        }}
      >
        <ResponsiveAlertDialogContent>
          <ResponsiveAlertDialogHeader>
            <ResponsiveAlertDialogMedia>
              <RefreshCcw className="size-6 text-primary" />
            </ResponsiveAlertDialogMedia>
            <ResponsiveAlertDialogTitle>
              {modeConfirm === "simple"
                ? "حالت قیمت تکی؟"
                : "حالت قیمت هر ترکیب؟"}
            </ResponsiveAlertDialogTitle>
            <ResponsiveAlertDialogDescription>
              قیمت‌ها و موجودی فعلی پاک می‌شوند و محصول تا ثبت اولین قیمت
              ناموجود می‌ماند.
            </ResponsiveAlertDialogDescription>
          </ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogFooter>
            <ResponsiveAlertDialogCancel variant="ghost">
              انصراف
            </ResponsiveAlertDialogCancel>
            <ResponsiveAlertDialogAction onClick={confirmMode}>
              تغییر حالت
            </ResponsiveAlertDialogAction>
          </ResponsiveAlertDialogFooter>
        </ResponsiveAlertDialogContent>
      </ResponsiveAlertDialog>
    </SectionGroup>
  )
}
