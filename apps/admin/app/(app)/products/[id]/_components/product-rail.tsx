"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { CalendarClock, Clock, Trash2, X } from "lucide-react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { CopyButton } from "@workspace/ui/components/copy-button"
import {
  DateTimePicker,
  type DateTimePickerValue,
} from "@workspace/ui/components/date-picker"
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
import { toastManager } from "@workspace/ui/components/toast"
import { useTimeAgo } from "@workspace/ui/hooks/use-time-ago"
import { formatDate } from "@workspace/ui/lib/persian-date"

import { SectionCard, SectionGroup, SectionRow } from "@/components/section"

import { deleteProduct, patchProduct } from "../../_data/product-store"
import {
  isScheduled,
  productStatusDotClass,
  productStatusLabels,
  PRODUCT_STATUSES,
  type Product,
  type ProductStatus,
} from "../../_data/products"

/** Tomorrow at 9am - the default a scheduler usually means. */
function defaultSchedule(): DateTimePickerValue {
  const base = new Date(Date.now() + 24 * 60 * 60 * 1000)
  base.setHours(9, 0, 0, 0)
  return {
    date: base,
    time: { hour: base.getHours(), minute: base.getMinutes() },
  }
}

function scheduleValueOf(at: Date): DateTimePickerValue {
  return { date: at, time: { hour: at.getHours(), minute: at.getMinutes() } }
}

export function ProductPublish({ product }: { product: Product }) {
  const updatedAgo = useTimeAgo(product.updatedAt, { updateInterval: 10_000 })
  const scheduled = isScheduled(product)
  const [schedulerOpen, setSchedulerOpen] = React.useState(false)
  const [scheduleValue, setScheduleValue] = React.useState<DateTimePickerValue>(
    () =>
      product.publishAt ? scheduleValueOf(product.publishAt) : defaultSchedule()
  )

  const commitSchedule = () => {
    const date = scheduleValue.date
    if (!date) {
      toastManager.add({ title: "تاریخ انتشار را انتخاب کنید", type: "error" })
      return
    }
    const at = new Date(date)
    at.setHours(scheduleValue.time.hour, scheduleValue.time.minute, 0, 0)
    if (at.getTime() <= Date.now()) {
      toastManager.add({
        title: "زمان انتشار باید در آینده باشد",
        type: "error",
      })
      return
    }
    patchProduct(product.id, { publishAt: at })
    setSchedulerOpen(false)
    toastManager.add({
      title: `انتشار برای ${formatDate(at, "yyyy/MM/dd HH:mm")} زمان‌بندی شد`,
      type: "success",
    })
  }

  return (
    <SectionGroup title="انتشار">
      <SectionCard>
        <SectionRow
          label="وضعیت"
          badge={
            scheduled ? (
              <Badge variant="info" className="gap-1">
                <Clock className="size-3" />
                زمان‌بندی‌شده
              </Badge>
            ) : null
          }
        >
          <Select
            value={product.status}
            onValueChange={(value) => {
              const next = (value as ProductStatus) ?? "draft"
              // Through `patchProduct` so the change lands in the history and
              // can be undone, exactly like every other field on the page.
              patchProduct(product.id, { status: next })
              toastManager.add({
                title: `وضعیت به «${productStatusLabels[next]}» تغییر کرد`,
                type: "success",
              })
            }}
          >
            <SelectTrigger className="w-full">
              <span className="flex items-center gap-1.5 truncate">
                <span
                  aria-hidden="true"
                  className={`size-1.5 shrink-0 rounded-full ${productStatusDotClass[product.status]}`}
                />
                {productStatusLabels[product.status]}
              </span>
            </SelectTrigger>
            <SelectContent>
              {PRODUCT_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  <span className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`size-1.5 shrink-0 rounded-full ${productStatusDotClass[status]}`}
                    />
                    {productStatusLabels[status]}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SectionRow>
        <SectionRow label="شناسه (SKU)">
          <span className="flex items-center gap-2">
            <span dir="ltr" className="font-mono text-xs tabular-nums">
              {product.sku}
            </span>
            <CopyButton
              text={product.sku}
              size="icon-sm"
              label="کپی شناسه کالا"
            />
          </span>
        </SectionRow>
        <SectionRow label="آخرین به‌روزرسانی">
          <span className="flex flex-col items-end gap-0.5">
            <span className="text-sm font-medium tabular-nums">
              {formatDate(product.updatedAt, "d MMMM yyyy")}
            </span>
            {updatedAgo ? (
              <span className="text-xs text-muted-foreground tabular-nums">
                {updatedAgo}
              </span>
            ) : null}
          </span>
        </SectionRow>
        <div className="flex flex-col gap-2 p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 flex-col">
              <span className="text-sm font-medium">انتشار زمان‌دار</span>
              <span className="text-xs text-muted-foreground">
                {product.publishAt
                  ? formatDate(product.publishAt, "d MMMM yyyy · HH:mm")
                  : "بدون زمان‌بندی"}
              </span>
            </span>
            {product.publishAt ? (
              <Button
                leadingIcon={X}
                size="sm"
                variant="ghost"
                className="shrink-0 text-muted-foreground"
                onClick={() => {
                  patchProduct(product.id, { publishAt: null })
                  setSchedulerOpen(false)
                  setScheduleValue(defaultSchedule())
                  toastManager.add({
                    title: "زمان‌بندی لغو شد",
                    type: "success",
                  })
                }}
              >
                لغو
              </Button>
            ) : (
              <Button
                leadingIcon={CalendarClock}
                size="sm"
                variant="outline"
                className="shrink-0"
                onClick={() => setSchedulerOpen((open) => !open)}
              >
                زمان‌بندی
              </Button>
            )}
          </div>
          {schedulerOpen && !product.publishAt ? (
            <div className="flex flex-col gap-2">
              <DateTimePicker
                value={scheduleValue}
                onValueChange={setScheduleValue}
                placeholder="تاریخ و ساعت انتشار"
              />
              <Button
                leadingIcon={CalendarClock}
                size="sm"
                variant="secondary"
                onClick={commitSchedule}
              >
                ثبت زمان‌بندی
              </Button>
            </div>
          ) : null}
          {scheduled ? (
            <p className="text-xs leading-5 text-muted-foreground">
              محصول به‌صورت خودکار در این زمان منتشر می‌شود؛ برای انتشار فوری،
              وضعیت را «منتشر شده» کنید.
            </p>
          ) : null}
        </div>
      </SectionCard>
    </SectionGroup>
  )
}

export function ProductDanger({ product }: { product: Product }) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)

  const remove = () => {
    deleteProduct(product.id)
    toastManager.add({ title: "محصول حذف شد", type: "success" })
    setOpen(false)
    router.push("/products")
  }

  return (
    <SectionGroup title="منطقه خطر" description="حذف محصول قابل بازگشت نیست.">
      <SectionCard>
        <SectionRow label="حذف این محصول">
          <Button
            leadingIcon={Trash2}
            variant="destructive"
            size="sm"
            onClick={() => setOpen(true)}
          >
            حذف محصول
          </Button>
        </SectionRow>
      </SectionCard>

      <ResponsiveAlertDialog open={open} onOpenChange={setOpen}>
        <ResponsiveAlertDialogContent>
          <ResponsiveAlertDialogHeader>
            <ResponsiveAlertDialogMedia>
              <Trash2 className="size-6 text-destructive" />
            </ResponsiveAlertDialogMedia>
            <ResponsiveAlertDialogTitle>
              حذف «{product.name}»؟
            </ResponsiveAlertDialogTitle>
            <ResponsiveAlertDialogDescription>
              محصول به سطل زباله می‌رود و از فهرست‌ها پنهان می‌شود.
            </ResponsiveAlertDialogDescription>
          </ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogFooter>
            <ResponsiveAlertDialogCancel variant="ghost">
              انصراف
            </ResponsiveAlertDialogCancel>
            <ResponsiveAlertDialogAction variant="destructive" onClick={remove}>
              حذف محصول
            </ResponsiveAlertDialogAction>
          </ResponsiveAlertDialogFooter>
        </ResponsiveAlertDialogContent>
      </ResponsiveAlertDialog>
    </SectionGroup>
  )
}
