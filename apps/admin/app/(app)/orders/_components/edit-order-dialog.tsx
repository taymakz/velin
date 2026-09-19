"use client"

import * as React from "react"

import { Button } from "@workspace/ui/components/button"
import { PriceInput } from "@workspace/ui/components/price-input"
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

import {
  CARRIERS,
  paymentLabels,
  stageLabels,
  type Order,
  type OrderPayment,
  type OrderStage,
} from "../_data/orders"
import type { DeliveryCarrier } from "@/lib/delivery-settings"
import { CarrierIcon } from "@/components/carrier-icon"
import { CARRIER_LABELS } from "@/lib/delivery-settings"

const ORDER_STAGES: OrderStage[] = [
  "ordered",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
]

const ORDER_PAYMENTS: OrderPayment[] = ["online", "wallet", "cod"]

export type OrderPatch = Partial<
  Pick<Order, "stage" | "carrier" | "payment" | "items" | "total">
>

/**
 * Controlled edit dialog: edits stage, carrier, payment, items and total.
 * Mock-only - the parent owns persistence (local overrides + toast).
 */
export function EditOrderDialog({
  order,
  open,
  onOpenChange,
  onSave,
}: {
  order: Order | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (order: Order, patch: OrderPatch) => void
}) {
  const [stage, setStage] = React.useState<OrderStage>(
    order?.stage ?? "ordered"
  )
  const [carrier, setCarrier] = React.useState<DeliveryCarrier | "">(
    order?.carrier ?? ""
  )
  const [payment, setPayment] = React.useState<OrderPayment>(
    order?.payment ?? "online"
  )
  const [total, setTotal] = React.useState<number | null>(order?.total ?? 0)

  // The parent remounts this dialog (via `key`) on every open, so the
  // initializers above always seed from the order being edited - no
  // effect-driven sync needed.

  const dirty =
    order !== null &&
    (stage !== order.stage ||
      carrier !== order.carrier ||
      payment !== order.payment ||
      (total ?? order.total) !== order.total)

  const handleSave = () => {
    if (!order) return
    onSave(order, {
      stage,
      carrier,
      payment,
      total: total ?? order.total,
    })
    onOpenChange(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-md">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>
            ویرایش سفارش{" "}
            <span dir="ltr" className="font-mono text-sm">
              {order?.id}
            </span>
          </ResponsiveDialogTitle>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              وضعیت
            </span>
            <Select
              value={stage}
              onValueChange={(v) => setStage((v as OrderStage) ?? "ordered")}
            >
              <SelectTrigger>
                <span className="truncate">{stageLabels[stage]}</span>
              </SelectTrigger>
              <SelectContent>
                {ORDER_STAGES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {stageLabels[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              حامل
            </span>
            <Select
              value={carrier || "none"}
              onValueChange={(v) =>
                setCarrier(v === "none" ? "" : ((v ?? "") as DeliveryCarrier))
              }
            >
              <SelectTrigger>
                <span className="flex min-w-0 items-center gap-1.5 truncate">
                  {carrier ? (
                    <>
                      <CarrierIcon
                        carrier={carrier}
                        className="size-4 shrink-0"
                      />
                      {CARRIER_LABELS[carrier as keyof typeof CARRIER_LABELS] ??
                        carrier}
                    </>
                  ) : (
                    <span className="text-muted-foreground">انتخاب حامل</span>
                  )}
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">بدون حامل</SelectItem>
                {CARRIERS.map((c) => (
                  <SelectItem key={c} value={c}>
                    <span className="flex items-center gap-1.5">
                      <CarrierIcon carrier={c} className="size-4 shrink-0" />
                      {CARRIER_LABELS[c]}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              پرداخت
            </span>
            <Select
              value={payment}
              onValueChange={(v) => setPayment((v as OrderPayment) ?? "online")}
            >
              <SelectTrigger>
                <span className="truncate">{paymentLabels[payment]}</span>
              </SelectTrigger>
              <SelectContent>
                {ORDER_PAYMENTS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {paymentLabels[p]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              مبلغ (تومان)
            </span>
            <PriceInput locale="en-US" value={total} onValueChange={setTotal} />
          </div>
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter className="text-left">
          <ResponsiveDialogClose render={<Button variant="ghost" />}>
            انصراف
          </ResponsiveDialogClose>
          <Button onClick={handleSave} disabled={!dirty}>
            ذخیره تغییرات
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}
