"use client"

import { Switch } from "@workspace/ui/components/switch"
import { toastManager } from "@workspace/ui/components/toast"
import { toFaNumber } from "@workspace/ui/lib/format"

import { SectionCard, SectionGroup, SectionRow } from "@/components/section"

import { patchProduct } from "../../_data/product-store"
import {
  LOW_STOCK_THRESHOLD,
  productStock,
  type Product,
  type ProductStockPolicy as Policy,
} from "../../_data/products"
import { NumberField } from "./product-fields"

/**
 * What happens when the last unit sells: whether the shop keeps taking orders,
 * whether the card disappears from the grid, when the low-stock warning fires
 * and whether the waitlist hears about a restock.
 */
export function ProductStockPolicy({ product }: { product: Product }) {
  const policy = product.stockPolicy
  const stock = productStock(product)
  const threshold = policy.lowStockThreshold ?? LOW_STOCK_THRESHOLD

  const set = (patch: Partial<Policy>) =>
    patchProduct(product.id, { stockPolicy: { ...policy, ...patch } })

  return (
    <SectionGroup
      title="سیاست موجودی"
      description="رفتار فروشگاه وقتی موجودی به صفر می‌رسد."
    >
      <SectionCard>
        <SectionRow
          label="رهگیری موجودی"
          description="خاموش = نامحدود؛ تعداد شمرده نمی‌شود."
        >
          <Switch
            checked={product.trackStock}
            aria-label="رهگیری موجودی"
            onCheckedChange={(checked) =>
              patchProduct(product.id, { trackStock: checked === true })
            }
          />
        </SectionRow>
        <SectionRow
          label="اجازه پیش‌خرید"
          description="سفارش بیشتر از موجودی ثبت و بعد تأمین می‌شود."
        >
          <Switch
            checked={policy.allowBackorder}
            aria-label="اجازه پیش‌خرید"
            disabled={!product.trackStock}
            onCheckedChange={(checked) => {
              set({ allowBackorder: checked === true })
              toastManager.add({
                title:
                  checked === true ? "پیش‌خرید فعال شد" : "پیش‌خرید خاموش شد",
                type: "success",
              })
            }}
          />
        </SectionRow>
        <SectionRow
          label="پنهان‌کردن در نبود موجودی"
          description="کارت محصول پس از اتمام موجودی از فهرست حذف می‌شود."
        >
          <Switch
            checked={policy.hideWhenOutOfStock}
            aria-label="پنهان‌کردن در نبود موجودی"
            onCheckedChange={(checked) =>
              set({ hideWhenOutOfStock: checked === true })
            }
          />
        </SectionRow>
        <SectionRow
          label="آستانه کمبود موجودی"
          badge={
            product.trackStock && stock > 0 && stock <= threshold ? (
              <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-600 tabular-nums">
                کمبود موجودی
              </span>
            ) : null
          }
          description={`خالی = پیش‌فرض فروشگاه (${toFaNumber(LOW_STOCK_THRESHOLD)} عدد).`}
        >
          <NumberField
            value={policy.lowStockThreshold}
            onChange={(value) => set({ lowStockThreshold: value })}
            ariaLabel="آستانه کمبود موجودی"
            placeholder="پیش‌فرض"
            width="w-24"
          />
        </SectionRow>
        <SectionRow
          label="اطلاع‌رسانی موجودی"
          description="لیست انتظار مشتریان پس از شارژ موجودی خبر می‌شود."
        >
          <Switch
            checked={policy.restockNotify}
            aria-label="اطلاع‌رسانی موجودی"
            onCheckedChange={(checked) =>
              set({ restockNotify: checked === true })
            }
          />
        </SectionRow>
      </SectionCard>
    </SectionGroup>
  )
}
