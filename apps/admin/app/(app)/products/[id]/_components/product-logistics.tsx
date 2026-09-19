"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"
import { toastManager } from "@workspace/ui/components/toast"

import { SectionCard, SectionGroup, SectionRow } from "@/components/section"

import { patchProduct } from "../../_data/product-store"
import {
  packedVolumeCm3,
  SHIPPING_CLASSES,
  TAX_CLASSES,
  type OrderRules,
  type Product,
  type ProductShipping as Shipping,
  type ShippingClassId,
  type TaxClassId,
} from "../../_data/products"
import { DimensionField, NumberField } from "./product-fields"

const faNumber = new Intl.NumberFormat("fa-IR")
/**
 * Packing facts: what the parcel weighs, how big it is and which carrier band
 * it travels in. Weight is the one thing a real order needs to be priced, so it
 * gets its own row and a unit the seller can read at a glance.
 */
export function ProductShipping({ product }: { product: Product }) {
  const { shipping } = product
  const digital = shipping.classId === "digital"
  const volume = packedVolumeCm3(shipping)
  const selected = SHIPPING_CLASSES.find((item) => item.id === shipping.classId)

  const setShipping = (patch: Partial<Shipping>) =>
    patchProduct(product.id, { shipping: { ...shipping, ...patch } })

  return (
    <SectionGroup
      title="ارسال"
      description="وزن و ابعاد بسته، مبنای محاسبه هزینه پست است."
    >
      <SectionCard>
        <SectionRow
          label="وزن بسته"
          description={
            digital
              ? "کالای دیجیتال ارسال فیزیکی ندارد."
              : "خالی = نامشخص؛ برای محاسبه کرایه لازم است."
          }
        >
          <NumberField
            value={shipping.weightGrams}
            onChange={(value) => setShipping({ weightGrams: value })}
            ariaLabel="وزن بسته به گرم"
            placeholder="-"
            suffix="گرم"
          />
        </SectionRow>
        <SectionRow
          label="ابعاد بسته"
          description={
            volume != null
              ? `حجم تقریبی ${faNumber.format(volume)} سانتی‌متر مکعب`
              : "طول × عرض × ارتفاع"
          }
        >
          <DimensionField
            shipping={shipping}
            onChange={(next) => setShipping(next)}
          />
        </SectionRow>
        <SectionRow label="کلاس ارسال" description={selected?.description}>
          <Select
            value={shipping.classId}
            onValueChange={(value) =>
              setShipping({ classId: (value as ShippingClassId) ?? "standard" })
            }
          >
            <SelectTrigger className="w-40">
              <span className="truncate">{selected?.label ?? "استاندارد"}</span>
            </SelectTrigger>
            <SelectContent>
              {SHIPPING_CLASSES.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  <span className="flex flex-col gap-0.5">
                    <span>{item.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {item.description}
                    </span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionRow>
      </SectionCard>
    </SectionGroup>
  )
}

/** VAT band plus the cart quantity rules the checkout enforces. */
export function ProductTaxOrder({ product }: { product: Product }) {
  const tax = TAX_CLASSES.find((item) => item.id === product.taxClass)
  const { orderRules } = product

  const setRules = (patch: Partial<OrderRules>) =>
    patchProduct(product.id, { orderRules: { ...orderRules, ...patch } })

  // A zero step, or a max under the min, would reject every add to the cart.
  const inconsistent =
    orderRules.min <= 0 ||
    orderRules.step <= 0 ||
    (orderRules.max != null && orderRules.max < orderRules.min)

  return (
    <SectionGroup
      title="مالیات و سفارش"
      description="نرخ ارزش افزوده و قواعد تعداد در سبد خرید."
    >
      <SectionCard>
        <SectionRow label="کلاس مالیات" description={tax?.description}>
          <Select
            value={product.taxClass}
            onValueChange={(value) => {
              patchProduct(product.id, {
                taxClass: (value as TaxClassId) ?? "standard",
              })
              toastManager.add({
                title: "کلاس مالیات ذخیره شد",
                type: "success",
              })
            }}
          >
            <SelectTrigger className="w-40">
              <span className="truncate">{tax?.label ?? "استاندارد"}</span>
            </SelectTrigger>
            <SelectContent>
              {TAX_CLASSES.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionRow>
        <SectionRow
          label="قیمت شامل مالیات"
          description={
            product.taxInclusive
              ? "قیمت نمایش‌داده‌شده مالیات را در خود دارد."
              : "مالیات هنگام پرداخت به قیمت اضافه می‌شود."
          }
        >
          <Switch
            checked={product.taxInclusive}
            aria-label="قیمت شامل مالیات"
            onCheckedChange={(checked) =>
              patchProduct(product.id, { taxInclusive: checked === true })
            }
          />
        </SectionRow>
        <SectionRow
          label="حداقل تعداد سفارش"
          description="کمترین تعداد قابل افزودن به سبد."
        >
          <NumberField
            value={orderRules.min}
            onChange={(value) => setRules({ min: value ?? 1 })}
            ariaLabel="حداقل تعداد سفارش"
            width="w-20"
          />
        </SectionRow>
        <SectionRow label="حداکثر تعداد سفارش" description="خالی = بدون سقف.">
          <NumberField
            value={orderRules.max}
            onChange={(value) => setRules({ max: value })}
            ariaLabel="حداکثر تعداد سفارش"
            placeholder="-"
            width="w-20"
          />
        </SectionRow>
        <SectionRow
          label="پله افزایش تعداد"
          description="گام شمارنده سبد؛ مثلاً ۵ برای فروش بسته‌ای."
        >
          <NumberField
            value={orderRules.step}
            onChange={(value) => setRules({ step: value ?? 1 })}
            ariaLabel="پله افزایش تعداد"
            width="w-20"
          />
        </SectionRow>
        {inconsistent ? (
          <p className="border-t border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs leading-5 text-amber-700 dark:text-amber-400">
            بازه تعداد با هم نمی‌خواند: پله نباید صفر باشد و بیشینه کوچک‌تر از
            کمینه نشود.
          </p>
        ) : null}
      </SectionCard>
    </SectionGroup>
  )
}
