"use client"

import * as React from "react"
import Link from "next/link"
import {
  BellRing,
  ChevronLeft,
  ChevronRight,
  Minus,
  Pencil,
  Plus,
  Trash2,
  Undo2,
} from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  CitySelector,
  type CitySelectorValue,
} from "@workspace/ui/components/city-selector"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@workspace/ui/components/select"
import { Textarea } from "@workspace/ui/components/textarea"
import { toastManager } from "@workspace/ui/components/toast"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFa, toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

import { SectionCard, SectionGroup, SectionRow } from "@/components/section"

import { patchOrder } from "../_data/order-store"
import {
  isoForPersianProvinceName,
  orderCityName,
  orderLocationValue,
  orderProvinceIso,
  provinceFaName,
} from "../_data/provinces"
import {
  buildProduct,
  calcOrderTotals,
  CARRIERS,
  getOrderCustomer,
  orderIndex,
  orderShippingAddress,
  paymentLabels,
  paymentStatusLabels,
  PIPELINE_STAGES,
  stageLabels,
  type Order,
  type OrderPayment,
  type OrderPaymentStatus,
  type OrderProduct,
  type OrderStage,
  type OrderStatusEvent,
} from "../_data/orders"
import { ProductPickerDialog } from "./product-picker-dialog"
import { StageTrack } from "./stage-track"
import { CarrierIcon } from "@/components/carrier-icon"
import { CARRIER_LABELS } from "@/lib/delivery-settings"

const numberFormatter = new Intl.NumberFormat("fa-IR")

const ORDER_STAGES: OrderStage[] = [
  "ordered",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
]

const ORDER_PAYMENTS: OrderPayment[] = ["online", "wallet", "cod"]

const ORDER_PAYMENT_STATUSES: OrderPaymentStatus[] = [
  "paid",
  "unpaid",
  "refunded",
]

const itemsQty = (items: OrderProduct[]) =>
  items.reduce((sum, item) => sum + item.qty, 0)
const itemsTotal = (items: OrderProduct[]) =>
  items.reduce((sum, item) => sum + item.price * item.qty, 0)

/** Seeded orders only carry an item count; derive deterministic line items
    from the shared builder so the detail view has something concrete. */
function seedLineItems(order: Order): OrderProduct[] {
  const index = orderIndex(order)
  return Array.from({ length: order.items }, (_, seq) =>
    buildProduct(index, seq)
  )
}

function LineItemRow({
  item,
  readOnly = false,
  onQty,
  onRemove,
}: {
  item: OrderProduct
  readOnly?: boolean
  onQty: (qty: number) => void
  onRemove: () => void
}) {
  return (
    <div className="flex items-center gap-3 p-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.image}
        alt=""
        className="size-10 shrink-0 rounded-lg bg-muted object-cover"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{item.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {item.variant || "-"}
        </p>
      </div>
      {readOnly ? (
        <span className="min-w-10 text-center text-sm tabular-nums">
          {toFaNumber(item.qty)} عدد
        </span>
      ) : (
        <span className="flex items-center rounded-full border">
          <button
            type="button"
            aria-label="کاهش تعداد"
            className="grid size-6 place-items-center rounded-full outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50"
            onClick={() => onQty(item.qty - 1)}
          >
            <Minus size={12} />
          </button>
          <span className="w-6 text-center text-sm tabular-nums">
            {toFaNumber(item.qty)}
          </span>
          <button
            type="button"
            aria-label="افزایش تعداد"
            className="grid size-6 place-items-center rounded-full outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50"
            onClick={() => onQty(item.qty + 1)}
          >
            <Plus size={12} />
          </button>
        </span>
      )}
      <span className="hidden w-28 justify-end sm:flex">
        <span className="flex items-center gap-1 text-sm tabular-nums">
          {numberFormatter.format(item.price * item.qty)}
          <TomanIcon className="size-3 text-muted-foreground" />
        </span>
      </span>
      {readOnly ? null : (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="حذف کالا"
          className="text-muted-foreground hover:text-destructive"
          onClick={onRemove}
        >
          <Trash2 />
        </Button>
      )}
    </div>
  )
}

export function FinancialsGroup({ order }: { order: Order }) {
  const lineItems = order.lineItems ?? seedLineItems(order)
  const totals = calcOrderTotals(
    itemsTotal(lineItems),
    order.discount,
    order.shippingCost
  )
  return (
    <SectionGroup
      title="مالی سفارش"
      description="جمع اقلام، تخفیف، هزینه ارسال و مالیات بر ارزش افزوده."
    >
      <SectionCard>
        <SectionRow label="جمع اقلام">
          <span className="flex items-center gap-1 text-sm tabular-nums">
            {numberFormatter.format(totals.subtotal)}
            <TomanIcon className="size-3.5 text-muted-foreground" />
          </span>
        </SectionRow>
        <SectionRow label="تخفیف">
          {order.discount > 0 ? (
            <span className="flex items-center gap-1 text-sm text-emerald-600 tabular-nums dark:text-emerald-400">
              −{numberFormatter.format(order.discount)}
              <TomanIcon className="size-3.5" />
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">-</span>
          )}
        </SectionRow>
        <SectionRow label="هزینه ارسال">
          {order.shippingCost > 0 ? (
            <span className="flex items-center gap-1 text-sm tabular-nums">
              {numberFormatter.format(order.shippingCost)}
              <TomanIcon className="size-3.5 text-muted-foreground" />
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">رایگان</span>
          )}
        </SectionRow>
        <SectionRow label="مالیات (۱۰٪)">
          <span className="flex items-center gap-1 text-sm tabular-nums">
            {numberFormatter.format(totals.tax)}
            <TomanIcon className="size-3.5 text-muted-foreground" />
          </span>
        </SectionRow>
        <SectionRow label="جمع کل">
          <span className="flex items-center gap-1 text-sm font-semibold tabular-nums">
            {numberFormatter.format(order.total)}
            <TomanIcon className="size-3.5 text-muted-foreground" />
          </span>
        </SectionRow>
      </SectionCard>
    </SectionGroup>
  )
}

export function HistoryGroup({ order }: { order: Order }) {
  const history: OrderStatusEvent[] =
    order.statusHistory.length > 0
      ? order.statusHistory
      : [{ stage: "ordered" as OrderStage, at: order.createdAt }]
  return (
    <SectionGroup
      title="تاریخچه وضعیت"
      description="ترتیب تغییر وضعیت‌های این سفارش از ثبت تا آخرین به‌روزرسانی."
    >
      <SectionCard>
        <ol className="flex flex-col p-4">
          {history.map((event, index) => (
            <li
              key={`${event.stage}-${String(event.at)}`}
              className="relative flex gap-3 pb-5 last:pb-0"
            >
              {index < history.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="absolute start-[5px] top-5 bottom-0 w-px bg-border"
                />
              ) : null}
              <span
                aria-hidden="true"
                className={cn(
                  "mt-1.5 size-2.5 shrink-0 rounded-full",
                  index === history.length - 1
                    ? "bg-emerald-500"
                    : "bg-muted-foreground/30"
                )}
              />
              <span className="flex flex-1 items-center justify-between gap-4">
                <span className="text-sm font-medium">
                  {stageLabels[event.stage]}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {formatDate(event.at, "yyyy/MM/dd HH:mm")}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </SectionCard>
    </SectionGroup>
  )
}

export function NotesGroup({ order }: { order: Order }) {
  const [adminDraft, setAdminDraft] = React.useState("")
  const [adminDraftKey, setAdminDraftKey] = React.useState<string | null>(null)

  // Render-phase sync: a new order (or a saved note) reseeds the draft.
  const currentDraftKey = `${order.id}:${order.adminNote}`
  if (currentDraftKey !== adminDraftKey) {
    setAdminDraftKey(currentDraftKey)
    setAdminDraft(order.adminNote)
  }

  return (
    <SectionGroup title="یادداشت‌ها">
      <SectionCard>
        <SectionRow label="یادداشت مشتری">
          {order.customerNote ? (
            <span className="text-sm">{order.customerNote}</span>
          ) : (
            <span className="text-sm text-muted-foreground">-</span>
          )}
        </SectionRow>
        <div className="flex flex-col gap-2 p-4">
          <Label htmlFor="admin-note">یادداشت مدیر</Label>
          <Textarea
            id="admin-note"
            rows={3}
            value={adminDraft}
            onChange={(event) => setAdminDraft(event.target.value)}
            placeholder="یادداشت داخلی برای این سفارش…"
          />
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="outline"
              disabled={adminDraft === order.adminNote}
              onClick={() => {
                patchOrder(order.id, { adminNote: adminDraft })
                toastManager.add({
                  title: "یادداشت مدیر ذخیره شد",
                  type: "success",
                })
              }}
            >
              ذخیره یادداشت
            </Button>
          </div>
        </div>
      </SectionCard>
    </SectionGroup>
  )
}

export function ReturnOrderSection({ order }: { order: Order }) {
  const [open, setOpen] = React.useState(false)

  // Only a delivered order can be marked returned.
  if (order.stage !== "delivered") return null

  const confirm = () => {
    // AlertDialogAction carries no built-in close - dismiss explicitly or
    // the portal keeps covering the page.
    patchOrder(order.id, { stage: "returned" })
    toastManager.add({ title: "مرجوعی سفارش ثبت شد", type: "success" })
    setOpen(false)
  }

  return (
    <>
      <SectionGroup
        title="مرجوعی"
        description="ثبت مرجوعی برای سفارش‌های تحویل‌شده؛ وضعیت به «مرجوع شد» تغییر می‌کند."
      >
        <SectionCard>
          <SectionRow
            label="مرجوع کردن سفارش"
            description="پس از ثبت، مرجوعی در تاریخچه وضعیت ثبت می‌ماند."
          >
            <Button
              leadingIcon={Undo2}
              variant="outline"
              size="sm"
              onClick={() => setOpen(true)}
            >
              ثبت مرجوعی
            </Button>
          </SectionRow>
        </SectionCard>
      </SectionGroup>

      <ResponsiveAlertDialog open={open} onOpenChange={setOpen}>
        <ResponsiveAlertDialogContent>
          <ResponsiveAlertDialogHeader>
            <ResponsiveAlertDialogMedia>
              <Undo2 className="size-6 text-primary" />
            </ResponsiveAlertDialogMedia>
            <ResponsiveAlertDialogTitle>
              ثبت مرجوعی سفارش؟
            </ResponsiveAlertDialogTitle>
            <ResponsiveAlertDialogDescription>
              وضعیت سفارش به «مرجوع شد» تغییر می‌کند و اطلاع‌رسانی برای مشتری
              ارسال می‌شود.
            </ResponsiveAlertDialogDescription>
          </ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogFooter>
            <ResponsiveAlertDialogCancel variant="ghost">
              انصراف
            </ResponsiveAlertDialogCancel>
            <ResponsiveAlertDialogAction onClick={confirm}>
              تأیید مرجوعی
            </ResponsiveAlertDialogAction>
          </ResponsiveAlertDialogFooter>
        </ResponsiveAlertDialogContent>
      </ResponsiveAlertDialog>
    </>
  )
}

export function StageConfirmDialog({
  order,
  target,
  onClose,
}: {
  order: Order
  target: OrderStage | null
  onClose: () => void
}) {
  const confirm = () => {
    if (!target) return
    // AlertDialogAction carries no built-in close - dismiss explicitly or
    // the portal keeps covering the page.
    patchOrder(order.id, { stage: target })
    toastManager.add({ title: "وضعیت به‌روزرسانی شد", type: "success" })
    onClose()
  }

  return (
    <ResponsiveAlertDialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <ResponsiveAlertDialogContent>
        <ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogMedia>
            <BellRing className="size-6 text-primary" />
          </ResponsiveAlertDialogMedia>
          <ResponsiveAlertDialogTitle>
            تغییر وضعیت سفارش؟
          </ResponsiveAlertDialogTitle>
          <ResponsiveAlertDialogDescription>
            {target
              ? `وضعیت سفارش به «${stageLabels[target]}» تغییر می‌کند و اطلاع‌رسانی برای مشتری ارسال می‌شود.`
              : null}
          </ResponsiveAlertDialogDescription>
        </ResponsiveAlertDialogHeader>
        <ResponsiveAlertDialogFooter>
          <ResponsiveAlertDialogCancel variant="ghost">
            انصراف
          </ResponsiveAlertDialogCancel>
          <ResponsiveAlertDialogAction onClick={confirm}>
            تأیید تغییر
          </ResponsiveAlertDialogAction>
        </ResponsiveAlertDialogFooter>
      </ResponsiveAlertDialogContent>
    </ResponsiveAlertDialog>
  )
}

export function StatusSection({ order }: { order: Order }) {
  // Pending stage awaiting confirmation - applied only after the user
  // confirms in the stage-change alert dialog.
  const [stageConfirm, setStageConfirm] = React.useState<OrderStage | null>(
    null
  )

  // Pipeline steppers flanking the status select. Cancelled/returned leave
  // the pipeline (index -1), so both steppers stay disabled there.
  const pipelineIdx = (PIPELINE_STAGES as readonly OrderStage[]).indexOf(
    order.stage
  )
  const prevStage = pipelineIdx > 0 ? PIPELINE_STAGES[pipelineIdx - 1]! : null
  const nextStage =
    pipelineIdx >= 0 && pipelineIdx < PIPELINE_STAGES.length - 1
      ? PIPELINE_STAGES[pipelineIdx + 1]!
      : null

  const requestStageChange = (target: OrderStage | null) => {
    if (!target || target === order.stage) return
    setStageConfirm(target)
  }

  return (
    <SectionGroup
      title="وضعیت سفارش"
      description={`آخرین به‌روزرسانی در ${formatDate(order.updatedAt, "yyyy/MM/dd HH:mm")}`}
    >
      <SectionCard>
        <SectionRow
          label="وضعیت"
          description={
            order.stage === "cancelled" && order.cancelReason
              ? `دلیل لغو: ${order.cancelReason}`
              : undefined
          }
        >
          <span className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={
                prevStage
                  ? `وضعیت قبلی: ${stageLabels[prevStage]}`
                  : "وضعیت قبلی"
              }
              disabled={!prevStage}
              onClick={() => requestStageChange(prevStage)}
            >
              <ChevronRight />
            </Button>
            <Select
              value={order.stage}
              onValueChange={(value) =>
                requestStageChange((value as OrderStage) ?? "ordered")
              }
            >
              <SelectTrigger className="w-40">
                <span className="truncate">{stageLabels[order.stage]}</span>
              </SelectTrigger>
              <SelectContent>
                {ORDER_STAGES.map((stage) => (
                  <SelectItem key={stage} value={stage}>
                    {stageLabels[stage]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={
                nextStage
                  ? `وضعیت بعدی: ${stageLabels[nextStage]}`
                  : "وضعیت بعدی"
              }
              disabled={!nextStage}
              onClick={() => requestStageChange(nextStage)}
            >
              <ChevronLeft />
            </Button>
          </span>
        </SectionRow>
        <div className="flex justify-center p-4">
          <StageTrack order={order} />
        </div>
      </SectionCard>

      <StageConfirmDialog
        order={order}
        target={stageConfirm}
        onClose={() => setStageConfirm(null)}
      />
    </SectionGroup>
  )
}

export function ItemsSection({ order }: { order: Order }) {
  const [pickerOpen, setPickerOpen] = React.useState(false)
  const [editConfirmOpen, setEditConfirmOpen] = React.useState(false)
  const [editingItems, setEditingItems] = React.useState(false)

  const lineItems = order.lineItems ?? seedLineItems(order)
  const customer = getOrderCustomer(order)

  // اقلام فقط در وضعیت «ثبت شد» قابل تغییر است.
  const itemsEditable = order.stage === "ordered"

  const setItems = (items: OrderProduct[]) => {
    const subtotal = itemsTotal(items)
    patchOrder(order.id, {
      lineItems: items,
      items: itemsQty(items),
      total: calcOrderTotals(subtotal, order.discount, order.shippingCost)
        .total,
    })
  }

  return (
    <SectionGroup
      title="اقلام سفارش"
      description={
        itemsEditable
          ? "کالاهای این سفارش و تعداد آن‌ها"
          : "اقلام فقط در وضعیت «ثبت شد» قابل تغییر هستند و اینجا صرفاً نمایش داده می‌شوند."
      }
    >
      <SectionCard>
        {lineItems.map((item) => (
          <LineItemRow
            key={item.id}
            item={item}
            readOnly={!itemsEditable || !editingItems}
            onQty={(qty) =>
              setItems(
                qty <= 0
                  ? lineItems.filter((line) => line.id !== item.id)
                  : lineItems.map((line) =>
                      line.id === item.id ? { ...line, qty } : line
                    )
              )
            }
            onRemove={() =>
              setItems(lineItems.filter((line) => line.id !== item.id))
            }
          />
        ))}
        {lineItems.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">
            هنوز کالایی در این سفارش نیست.
          </p>
        ) : null}
        <div className="flex items-center justify-between gap-4 p-4">
          {itemsEditable && !editingItems ? (
            <Button
              leadingIcon={Pencil}
              size="sm"
              variant="outline"
              onClick={() => setEditConfirmOpen(true)}
            >
              ویرایش اقلام
            </Button>
          ) : itemsEditable && editingItems ? (
            <span className="flex items-center gap-2">
              <Button
                leadingIcon={Plus}
                size="sm"
                variant="outline"
                onClick={() => setPickerOpen(true)}
              >
                افزودن کالا
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setEditingItems(false)}
              >
                پایان ویرایش
              </Button>
            </span>
          ) : null}
          <span className="flex items-center gap-1.5 text-sm tabular-nums">
            <span className="text-muted-foreground">جمع کل:</span>
            {numberFormatter.format(itemsTotal(lineItems))}
            <TomanIcon className="size-3.5 text-muted-foreground" />
          </span>
        </div>
      </SectionCard>

      <ResponsiveAlertDialog
        open={editConfirmOpen}
        onOpenChange={setEditConfirmOpen}
      >
        <ResponsiveAlertDialogContent>
          <ResponsiveAlertDialogHeader>
            <ResponsiveAlertDialogMedia>
              <Pencil className="size-6 text-primary" />
            </ResponsiveAlertDialogMedia>
            <ResponsiveAlertDialogTitle>
              ویرایش اقلام سفارش؟
            </ResponsiveAlertDialogTitle>
            <ResponsiveAlertDialogDescription>
              با تایید، می‌توانید کالاهای این سفارش را اضافه یا حذف کنید و تعداد
              آن‌ها را تغییر دهید. تغییرات بلافاصله اعمال می‌شود.
            </ResponsiveAlertDialogDescription>
          </ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogFooter>
            <ResponsiveAlertDialogCancel variant="ghost">
              انصراف
            </ResponsiveAlertDialogCancel>
            <ResponsiveAlertDialogAction
              onClick={() => {
                // AlertDialogAction carries no built-in close - dismiss
                // explicitly or the portal keeps covering the page.
                setEditConfirmOpen(false)
                setEditingItems(true)
              }}
            >
              ویرایش اقلام
            </ResponsiveAlertDialogAction>
          </ResponsiveAlertDialogFooter>
        </ResponsiveAlertDialogContent>
      </ResponsiveAlertDialog>

      <ProductPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        mode="single"
        title="افزودن کالا به سفارش"
        description={customer.name}
        onPick={(item) => {
          const existing = lineItems.find((line) => line.id === item.id)
          setItems(
            existing
              ? lineItems.map((line) =>
                  line.id === item.id ? { ...line, qty: line.qty + 1 } : line
                )
              : [...lineItems, item]
          )
          toastManager.add({
            title: "کالا به سفارش اضافه شد",
            description: item.name,
            type: "success",
          })
        }}
      />
    </SectionGroup>
  )
}

export function OrderInfoSection({ order }: { order: Order }) {
  const customer = getOrderCustomer(order)
  return (
    <SectionGroup title="اطلاعات سفارش">
      <SectionCard>
        <SectionRow label="مشتری">
          <Link
            href={`/users/${customer.id}`}
            className="text-sm underline-offset-4"
          >
            {customer.name}
          </Link>
        </SectionRow>
        <SectionRow label="شماره موبایل">
          <span dir="ltr" className="font-mono text-sm">
            {customer.phone}
          </span>
        </SectionRow>
        <SectionRow label="شناسه سفارش">
          <span dir="ltr" className="font-mono text-sm">
            {order.id}
          </span>
        </SectionRow>
        <SectionRow label="تاریخ ثبت">
          <span className="text-sm tabular-nums">
            {formatDate(order.createdAt, "yyyy/MM/dd HH:mm")}
          </span>
        </SectionRow>
        <SectionRow label="پرداخت">
          <Select
            value={order.payment}
            onValueChange={(value) =>
              patchOrder(order.id, {
                payment: (value as OrderPayment) ?? "online",
              })
            }
          >
            <SelectTrigger className="w-40">
              <span className="truncate">{paymentLabels[order.payment]}</span>
            </SelectTrigger>
            <SelectContent>
              {ORDER_PAYMENTS.map((payment) => (
                <SelectItem key={payment} value={payment}>
                  {paymentLabels[payment]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionRow>
        <SectionRow label="وضعیت پرداخت">
          <Select
            value={order.paymentStatus}
            onValueChange={(value) => {
              patchOrder(order.id, {
                paymentStatus: (value as OrderPaymentStatus) ?? "unpaid",
              })
              toastManager.add({
                title: "وضعیت پرداخت به‌روزرسانی شد",
                type: "success",
              })
            }}
          >
            <SelectTrigger className="w-40">
              <span className="truncate">
                {paymentStatusLabels[order.paymentStatus]}
              </span>
            </SelectTrigger>
            <SelectContent>
              {ORDER_PAYMENT_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {paymentStatusLabels[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionRow>
        <SectionRow label="حامل">
          <Select
            value={order.carrier || "none"}
            onValueChange={(value) =>
              patchOrder(order.id, {
                carrier:
                  value === "none" ? "" : ((value ?? "") as Order["carrier"]),
              })
            }
          >
            <SelectTrigger className="w-40">
              <span className="flex min-w-0 items-center gap-1.5 truncate">
                {order.carrier ? (
                  <>
                    <CarrierIcon
                      carrier={order.carrier}
                      className="size-4 shrink-0"
                    />
                    {CARRIER_LABELS[order.carrier]}
                  </>
                ) : (
                  <span className="text-muted-foreground">انتخاب حامل</span>
                )}
              </span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">بدون حامل</SelectItem>
              {CARRIERS.map((carrier) => (
                <SelectItem key={carrier} value={carrier}>
                  <span className="flex items-center gap-1.5">
                    <CarrierIcon
                      carrier={carrier}
                      className="size-4 shrink-0"
                    />
                    {CARRIER_LABELS[carrier]}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionRow>
        <SectionRow label="کد رهگیری">
          <Input
            key={`tracking-${order.id}-${order.trackingCode}`}
            defaultValue={order.trackingCode}
            dir="ltr"
            placeholder="-"
            aria-label="کد رهگیری"
            className="h-8 w-44 text-left font-mono"
            onBlur={(event) => {
              const value = event.target.value.trim()
              if (value !== order.trackingCode) {
                patchOrder(order.id, { trackingCode: value })
                toastManager.add({
                  title: "کد رهگیری ذخیره شد",
                  type: "success",
                })
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur()
            }}
          />
        </SectionRow>
      </SectionCard>
    </SectionGroup>
  )
}

export function ShippingSection({ order }: { order: Order }) {
  const customer = getOrderCustomer(order)
  const address = orderShippingAddress(order)
  const hasOverride = order.province != null || order.city != null

  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState<CitySelectorValue | null>(null)

  const draftIso = draft?.province
    ? isoForPersianProvinceName(draft.province.name)
    : null
  const canSave = draftIso !== null && draft?.city !== null

  const save = () => {
    if (!draft?.province || !draft?.city || !draftIso) return
    patchOrder(order.id, { province: draftIso, city: draft.city.name })
    toastManager.add({ title: "نشانی ارسال به‌روزرسانی شد", type: "success" })
    setEditing(false)
  }

  const reset = () => {
    patchOrder(order.id, { province: null, city: null })
    toastManager.add({ title: "نشانی به حالت پیش‌فرض برگشت", type: "success" })
    setEditing(false)
  }

  return (
    <SectionGroup
      title="نشانی ارسال"
      description="نشانی گیرنده برای ارسال این سفارش."
    >
      <SectionCard>
        <SectionRow label="گیرنده">
          <span className="text-sm">{customer.name}</span>
        </SectionRow>
        <SectionRow label="شماره تماس">
          <span dir="ltr" className="font-mono text-sm">
            {customer.phone}
          </span>
        </SectionRow>
        <SectionRow label="مکان">
          <span className="flex items-center gap-2">
            <span className="text-sm">
              {orderCityName(order)}، {provinceFaName(orderProvinceIso(order))}
            </span>
            {editing ? null : (
              <Button
                leadingIcon={Pencil}
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDraft(orderLocationValue(order))
                  setEditing(true)
                }}
              >
                ویرایش
              </Button>
            )}
          </span>
        </SectionRow>
        {editing ? (
          <div className="flex flex-col gap-3 p-4">
            <CitySelector
              locale="fa"
              value={draft ?? { province: null, city: null }}
              onValueChange={(value) => {
                // Picking a province preselects its first city, so the
                // address is saveable right away (the selector itself
                // resets the city to null on province change).
                if (value.province && !value.city) {
                  const first = value.province.cities[0] ?? null
                  setDraft(
                    first ? { province: value.province, city: first } : value
                  )
                } else {
                  setDraft(value)
                }
              }}
            />
            <div className="flex items-center justify-end gap-2">
              {hasOverride ? (
                <Button size="sm" variant="ghost" onClick={reset}>
                  بازنشانی به پیش‌فرض
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                onClick={() => setEditing(false)}
              >
                انصراف
              </Button>
              <Button size="sm" disabled={!canSave} onClick={save}>
                ذخیره نشانی
              </Button>
            </div>
          </div>
        ) : null}
        <SectionRow label="نشانی">
          <span className="text-sm">{address.line}</span>
        </SectionRow>
        <SectionRow label="کد پستی">
          <span dir="ltr" className="font-mono text-sm tabular-nums">
            {toFa(address.postalCode)}
          </span>
        </SectionRow>
      </SectionCard>
    </SectionGroup>
  )
}
