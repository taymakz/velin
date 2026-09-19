"use client"

import * as React from "react"
import {
  Hash,
  IdCard,
  KeyRound,
  Mail,
  Plus,
  Smartphone,
  Trash2,
  Type,
} from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"
import { toastManager } from "@workspace/ui/components/toast"
import { Tip } from "@workspace/ui/components/tooltip"
import { Badge } from "@workspace/ui/components/badge"

import { SectionCard, SectionGroup } from "@/components/section"

import { patchProduct } from "../../_data/product-store"
import {
  PURCHASE_FIELD_TYPES,
  type Product,
  type PurchaseFieldType,
} from "../../_data/products"

const TYPE_ICONS: Record<
  PurchaseFieldType,
  React.ComponentType<{ className?: string }>
> = {
  text: Type,
  password: KeyRound,
  email: Mail,
  phone: Smartphone,
  "national-id": IdCard,
  number: Hash,
}

function fieldId() {
  return `pf-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`
}

/** Buyer-supplied fields required at purchase - e.g. account email +
    password for a pro subscription. Fully flexible: label, input type and
    whether it is required. */
export function ProductPurchaseFields({ product }: { product: Product }) {
  const [label, setLabel] = React.useState("")
  const [type, setType] = React.useState<PurchaseFieldType>("text")
  const [required, setRequired] = React.useState(true)

  const add = () => {
    if (!label.trim()) return
    patchProduct(product.id, {
      purchaseFields: [
        ...product.purchaseFields,
        { id: fieldId(), label: label.trim(), type, required },
      ],
    })
    setLabel("")
    toastManager.add({ title: "فیلد اضافه شد", type: "success" })
  }

  return (
    <SectionGroup
      title="فیلدهای خرید از مشتری"
      description="اطلاعاتی که خریدار هنگام سفارش این محصول باید وارد کند."
    >
      <SectionCard>
        {product.purchaseFields.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">
            فیلدی تعریف نشده است - مثلاً برای اشتراک ویژه، ایمیل و رمز عبور حساب
            کاربر.
          </p>
        ) : (
          product.purchaseFields.map((field) => {
            const Icon = TYPE_ICONS[field.type]
            return (
              <div key={field.id} className="flex items-center gap-2.5 p-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Icon className="size-4" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center gap-2 truncate text-sm font-medium">
                    {field.label}
                    {field.required ? (
                      <Badge variant="destructive" className="shrink-0">
                        ضروری
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="shrink-0">
                        اختیاری
                      </Badge>
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {
                      PURCHASE_FIELD_TYPES.find((t) => t.id === field.type)
                        ?.label
                    }
                  </span>
                </span>
                <Tip label="حذف این فیلد">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`حذف ${field.label}`}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                    onClick={() => {
                      patchProduct(product.id, {
                        purchaseFields: product.purchaseFields.filter(
                          (f) => f.id !== field.id
                        ),
                      })
                      toastManager.add({
                        title: "فیلد حذف شد",
                        type: "success",
                      })
                    }}
                  >
                    <Trash2 />
                  </Button>
                </Tip>
              </div>
            )
          })
        )}
        <div className="flex flex-wrap items-end gap-2 border-t border-border/60 p-4">
          <div className="flex min-w-36 flex-1 flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">عنوان فیلد</span>
            <Input
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="مثلاً ایمیل حساب"
              maxLength={40}
              className="h-8"
              onKeyDown={(event) => {
                if (event.key === "Enter") add()
              }}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">نوع ورودی</span>
            <Select
              value={type}
              onValueChange={(value) =>
                setType((value as PurchaseFieldType) ?? "text")
              }
            >
              <SelectTrigger className="h-8 w-32">
                <span className="truncate">
                  {PURCHASE_FIELD_TYPES.find((t) => t.id === type)?.label}
                </span>
              </SelectTrigger>
              <SelectContent>
                {PURCHASE_FIELD_TYPES.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <label className="flex h-8 items-center gap-1.5 text-xs text-muted-foreground">
            <Switch
              size="sm"
              checked={required}
              onCheckedChange={(checked) => setRequired(checked === true)}
              aria-label="ضروری"
            />
            ضروری
          </label>
          <Button
            leadingIcon={Plus}
            size="sm"
            disabled={!label.trim()}
            onClick={add}
          >
            افزودن
          </Button>
        </div>
      </SectionCard>
    </SectionGroup>
  )
}
