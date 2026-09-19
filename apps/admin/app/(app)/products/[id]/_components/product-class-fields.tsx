"use client"

import { Input } from "@workspace/ui/components/input"
import { toastManager } from "@workspace/ui/components/toast"

import { SectionCard, SectionGroup, SectionRow } from "@/components/section"

import { patchProduct } from "../../_data/product-store"
import { CLASS_EXTRA_FIELDS, type Product } from "../../_data/products"

/** Class-specific data - licence prefix, download URL, duration… Only
    renders when the product's class defines extra fields. */
export function ProductClassFields({ product }: { product: Product }) {
  const defs = CLASS_EXTRA_FIELDS[product.classId] ?? []
  if (defs.length === 0) return null

  return (
    <SectionGroup
      title="فیلدهای کلاس"
      description="اطلاعات مخصوص همین نوع محصول."
    >
      <SectionCard>
        {defs.map((def) => (
          <SectionRow key={def.key} label={def.label}>
            <Input
              key={`${product.id}-${def.key}-${product.classFields[def.key] ?? ""}`}
              defaultValue={product.classFields[def.key] ?? ""}
              dir="ltr"
              placeholder={def.placeholder}
              className="w-full text-left font-mono sm:w-64"
              aria-label={def.label}
              onBlur={(event) => {
                const value = event.target.value.trim()
                if (value === (product.classFields[def.key] ?? "")) return
                patchProduct(product.id, {
                  classFields: { ...product.classFields, [def.key]: value },
                })
                toastManager.add({ title: "ذخیره شد", type: "success" })
              }}
            />
          </SectionRow>
        ))}
      </SectionCard>
    </SectionGroup>
  )
}
