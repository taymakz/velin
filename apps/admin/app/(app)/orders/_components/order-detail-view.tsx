"use client"

import * as React from "react"
import { notFound } from "next/navigation"
import { CircleXIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group"
import {
  ResponsiveDialog,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { Textarea } from "@workspace/ui/components/textarea"
import { toastManager } from "@workspace/ui/components/toast"

import {
  PageShell,
  SectionCard,
  SectionGroup,
  SectionRow,
} from "@/components/section"

import { cancelOrder, useOrder } from "../_data/order-store"
import { ORDER_CANCEL_REASONS, type Order } from "../_data/orders"
import {
  FinancialsGroup,
  HistoryGroup,
  ItemsSection,
  NotesGroup,
  OrderInfoSection,
  ReturnOrderSection,
  ShippingSection,
  StatusSection,
} from "./order-detail-sections"

/** Cancel dialog: pick one of the preset reasons or write a custom one. */
function CancelOrderDialog({
  order,
  open,
  onOpenChange,
}: {
  order: Order
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [reason, setReason] = React.useState<string>("customer")
  const [other, setOther] = React.useState("")
  const otherEmpty = reason === "other" && other.trim().length === 0

  const confirm = () => {
    const label =
      reason === "other"
        ? other.trim()
        : (ORDER_CANCEL_REASONS.find((r) => r.value === reason)?.label ?? "")
    cancelOrder(order.id, label)
    toastManager.add({
      title: `سفارش ${order.id} لغو شد`,
      type: "success",
    })
    onOpenChange(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-md">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>لغو سفارش</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            سفارش{" "}
            <span dir="ltr" className="font-mono text-xs">
              {order.id}
            </span>{" "}
            لغو می‌شود؛ دلیل لغو را انتخاب کنید.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-2 px-4 pb-2">
          <RadioGroup
            value={reason}
            onValueChange={(value) => setReason(value as string)}
          >
            {ORDER_CANCEL_REASONS.map((r) => (
              <Label
                key={r.value}
                className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border/60 p-3 transition-colors hover:bg-muted/50 has-data-[state=checked]:border-ring"
              >
                <RadioGroupItem value={r.value} className="mt-0.5" />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm font-medium">{r.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {r.desc}
                  </span>
                </span>
              </Label>
            ))}
          </RadioGroup>
          {reason === "other" ? (
            <Textarea
              aria-label="توضیح دلیل لغو"
              placeholder="دلیل لغو سفارش را بنویسید…"
              value={other}
              onChange={(event) => setOther(event.target.value)}
              autoFocus
            />
          ) : null}
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter className="flex-row gap-2 px-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            انصراف
          </Button>
          <Button
            leadingIcon={CircleXIcon}
            variant="destructive"
            disabled={otherEmpty}
            onClick={confirm}
          >
            لغو سفارش
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/**
 * Store-backed detail screen. The server pass renders `initialOrder` (the
 * seed) so seeded orders paint instantly; locally created orders resolve
 * from the store right after hydration.
 */
export function OrderDetailView({
  orderId,
  initialOrder,
}: {
  orderId: string
  initialOrder: Order | null
}) {
  const order = useOrder(orderId, initialOrder ?? undefined)

  React.useEffect(() => {
    if (!order) notFound()
  }, [order])

  const [cancelOpen, setCancelOpen] = React.useState(false)

  if (!order) return null

  const cancellable =
    order.stage !== "cancelled" &&
    order.stage !== "returned" &&
    order.stage !== "delivered"

  return (
    <PageShell title="سفارش">
      <StatusSection order={order} />
      <ItemsSection order={order} />
      <FinancialsGroup order={order} />
      <OrderInfoSection order={order} />
      <ShippingSection order={order} />
      <HistoryGroup order={order} />
      <NotesGroup order={order} />
      {cancellable ? (
        <SectionGroup
          title="لغو سفارش"
          description="پس از لغو، سفارش از روند ارسال خارج می‌شود و دلیل آن ثبت می‌ماند."
        >
          <SectionCard>
            <SectionRow
              label="لغو این سفارش"
              description="این عملیات با انتخاب دلیل انجام می‌شود."
            >
              <Button
                leadingIcon={CircleXIcon}
                variant="destructive"
                size="sm"
                onClick={() => setCancelOpen(true)}
              >
                لغو سفارش
              </Button>
            </SectionRow>
          </SectionCard>
        </SectionGroup>
      ) : null}
      <ReturnOrderSection order={order} />
      <CancelOrderDialog
        key={`cancel-${cancelOpen}`}
        order={order}
        open={cancelOpen}
        onOpenChange={setCancelOpen}
      />
    </PageShell>
  )
}
