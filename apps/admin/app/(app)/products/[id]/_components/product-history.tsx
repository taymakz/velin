"use client"

import * as React from "react"
import { ArrowLeft, RotateCcw } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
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
import { Tip } from "@workspace/ui/components/tooltip"
import { toFaNumber } from "@workspace/ui/lib/format"
import { formatDate } from "@workspace/ui/lib/persian-date"

import { SectionCard, SectionGroup } from "@/components/section"

import { restoreProductEvent } from "../../_data/product-store"
import type { Product, ProductHistoryEvent } from "../../_data/products"

/**
 * Who changed what and when - newest first. The store diffs every patch, so a
 * row lists the fields it touched (old → new) and, when the previous values
 * were kept, can be rolled back with «بازگردانی».
 */
export function ProductHistory({ product }: { product: Product }) {
  const events = [...product.history].reverse()
  const [pending, setPending] = React.useState<ProductHistoryEvent | null>(null)

  const restore = (event: ProductHistoryEvent) => {
    const ok = restoreProductEvent(product.id, event.id)
    setPending(null)
    toastManager.add(
      ok
        ? { title: "به مقدارهای قبلی برگشت", type: "success" }
        : { title: "این تغییر قابل بازگردانی نیست", type: "error" }
    )
  }

  return (
    <SectionGroup
      title="تاریخچه"
      description="هر ویرایش با جزئیات فیلدهایش ثبت می‌شود و تا ۵۰ رویداد آخر نگه داشته می‌شود."
    >
      <SectionCard>
        {events.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">
            رویدادی ثبت نشده است.
          </p>
        ) : (
          <ol className="flex flex-col p-4">
            {events.map((event, index) => (
              <li key={event.id} className="relative flex gap-3 pb-5 last:pb-0">
                {index < events.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="absolute start-[5px] top-5 bottom-0 w-px bg-border"
                  />
                ) : null}
                <span
                  aria-hidden="true"
                  className={
                    index === 0
                      ? "mt-1.5 size-2.5 shrink-0 rounded-full bg-emerald-500"
                      : "mt-1.5 size-2.5 shrink-0 rounded-full bg-muted-foreground/30"
                  }
                />
                <span className="flex flex-1 flex-col gap-1">
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium">{event.action}</span>
                    <span className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {formatDate(event.at, "yyyy/MM/dd HH:mm")}
                      </span>
                      {event.restore &&
                      Object.keys(event.restore).length > 0 ? (
                        <Tip label="بازگردانی مقادیر پیش از این تغییر">
                          <Button
                            leadingIcon={RotateCcw}
                            size="sm"
                            variant="ghost"
                            className="h-6 gap-1 px-1.5 text-xs text-muted-foreground"
                            onClick={() => setPending(event)}
                          >
                            بازگردانی
                          </Button>
                        </Tip>
                      ) : event.changes && event.changes.length > 0 ? (
                        <Tip label="مقدارهای قبلی این تغییر برای بازگردانی نگه داشته نشده است">
                          <span className="text-xs text-muted-foreground/70">
                            بازگردانی‌ناپذیر
                          </span>
                        </Tip>
                      ) : null}
                    </span>
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {event.actor}
                  </span>
                  {event.changes && event.changes.length > 0 ? (
                    <ul className="mt-0.5 flex flex-col gap-0.5">
                      {event.changes.map((change) => (
                        <li
                          key={change.path}
                          className="flex flex-wrap items-center gap-x-1.5 text-xs"
                        >
                          <span className="text-muted-foreground">
                            {change.label}:
                          </span>
                          <span className="text-muted-foreground/70 line-through decoration-muted-foreground/40">
                            {change.before}
                          </span>
                          <ArrowLeft
                            aria-hidden="true"
                            size={11}
                            className="text-muted-foreground/50"
                          />
                          <span>{change.after}</span>
                        </li>
                      ))}
                    </ul>
                  ) : event.detail ? (
                    <span className="text-xs text-muted-foreground">
                      {event.detail}
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
          </ol>
        )}
      </SectionCard>

      <ResponsiveAlertDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null)
        }}
      >
        <ResponsiveAlertDialogContent>
          <ResponsiveAlertDialogHeader>
            <ResponsiveAlertDialogMedia>
              <RotateCcw className="size-6 text-primary" />
            </ResponsiveAlertDialogMedia>
            <ResponsiveAlertDialogTitle>
              بازگردانی «{pending?.action}»؟
            </ResponsiveAlertDialogTitle>
            <ResponsiveAlertDialogDescription>
              {pending
                ? `${toFaNumber(Object.keys(pending.restore ?? {}).length)} فیلد به مقدار پیش از این تغییر برمی‌گردد. خودِ بازگردانی هم در تاریخچه ثبت می‌شود.`
                : null}
            </ResponsiveAlertDialogDescription>
          </ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogFooter>
            <ResponsiveAlertDialogCancel variant="ghost">
              انصراف
            </ResponsiveAlertDialogCancel>
            <ResponsiveAlertDialogAction
              onClick={() => pending && restore(pending)}
            >
              بازگردانی
            </ResponsiveAlertDialogAction>
          </ResponsiveAlertDialogFooter>
        </ResponsiveAlertDialogContent>
      </ResponsiveAlertDialog>
    </SectionGroup>
  )
}
