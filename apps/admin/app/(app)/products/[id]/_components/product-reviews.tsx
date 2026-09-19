"use client"

import * as React from "react"
import { MessageSquareReply, Star, Trash2 } from "lucide-react"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Textarea } from "@workspace/ui/components/textarea"
import { toastManager } from "@workspace/ui/components/toast"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

import {
  ResponsiveDialog,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { SectionCard, SectionGroup } from "@/components/section"

import { patchProduct } from "../../_data/product-store"
import type { Product, ReviewStatus } from "../../_data/products"

const statusBadge: Record<
  ReviewStatus,
  { variant: "warning" | "success" | "secondary"; label: string }
> = {
  pending: { variant: "warning", label: "در انتظار" },
  approved: { variant: "success", label: "منتشر شده" },
  hidden: { variant: "secondary", label: "پنهان" },
}

function Stars({ value }: { value: number }) {
  return (
    <span
      dir="ltr"
      className="flex items-center gap-0.5"
      aria-label={`${value} از ۵`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={12}
          className={
            i < value
              ? "fill-amber-400 text-amber-400"
              : "text-muted-foreground/40"
          }
        />
      ))}
    </span>
  )
}

/** Customer reviews with approve/hide/delete moderation and replies. */
export function ProductReviews({ product }: { product: Product }) {
  const [replyTo, setReplyTo] = React.useState<string | null>(null)
  const [replyText, setReplyText] = React.useState("")

  const setStatus = (id: string, status: ReviewStatus) => {
    patchProduct(product.id, {
      reviewList: product.reviewList.map((r) =>
        r.id === id ? { ...r, status } : r
      ),
    })
    toastManager.add({ title: "وضعیت دیدگاه عوض شد", type: "success" })
  }

  const remove = (id: string) => {
    patchProduct(product.id, {
      reviewList: product.reviewList.filter((r) => r.id !== id),
    })
    toastManager.add({ title: "دیدگاه حذف شد", type: "success" })
  }

  const sendReply = () => {
    if (!replyTo || !replyText.trim()) return
    patchProduct(product.id, {
      reviewList: product.reviewList.map((r) =>
        r.id === replyTo ? { ...r, reply: replyText.trim() } : r
      ),
    })
    setReplyTo(null)
    setReplyText("")
    toastManager.add({ title: "پاسخ ثبت شد", type: "success" })
  }

  const open = product.reviewList.filter((r) => r.status !== "hidden").length

  return (
    <SectionGroup
      title={`دیدگاه‌ها (${toFaNumber(open)})`}
      description="تأیید، پنهان‌سازی و پاسخ به دیدگاه‌های مشتریان."
    >
      <SectionCard>
        {product.reviewList.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            هنوز دیدگاهی ثبت نشده است.
          </p>
        ) : (
          product.reviewList.map((review) => {
            const badge = statusBadge[review.status]
            return (
              <div key={review.id} className="flex gap-3 p-4">
                <Avatar className="size-9 shrink-0">
                  <AvatarFallback className="text-xs">
                    {review.author.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{review.author}</span>
                    <Stars value={review.rating} />
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                    <span className="ms-auto text-xs text-muted-foreground tabular-nums">
                      {formatDate(review.createdAt, "yyyy/MM/dd")}
                    </span>
                  </div>
                  <p className="text-sm leading-6">{review.text}</p>
                  {review.reply ? (
                    <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs leading-5">
                      <span className="font-medium">پاسخ شما: </span>
                      {review.reply}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {review.status !== "approved" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs"
                        onClick={() => setStatus(review.id, "approved")}
                      >
                        تأیید
                      </Button>
                    ) : null}
                    {review.status !== "hidden" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs"
                        onClick={() => setStatus(review.id, "hidden")}
                      >
                        پنهان‌سازی
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs"
                        onClick={() => setStatus(review.id, "approved")}
                      >
                        نمایش دوباره
                      </Button>
                    )}
                    <Button
                      leadingIcon={MessageSquareReply}
                      size="sm"
                      variant="ghost"
                      className="h-7 gap-1 px-2 text-xs"
                      onClick={() => {
                        setReplyTo(review.id)
                        setReplyText(review.reply ?? "")
                      }}
                    >
                      پاسخ
                    </Button>
                    <Button
                      leadingIcon={Trash2}
                      size="sm"
                      variant="ghost"
                      className={cn(
                        "h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
                      )}
                      onClick={() => remove(review.id)}
                    >
                      حذف
                    </Button>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </SectionCard>

      <ResponsiveDialog
        open={replyTo != null}
        onOpenChange={(open) => {
          if (!open) setReplyTo(null)
        }}
      >
        <ResponsiveDialogPopup dir="rtl" className="lg:max-w-sm">
          <ResponsiveDialogHeader className="text-right">
            <ResponsiveDialogTitle>پاسخ به دیدگاه</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>
          <ResponsiveDialogPanel className="px-4 pb-2">
            <Textarea
              value={replyText}
              onChange={(event) => setReplyText(event.target.value)}
              rows={3}
              maxLength={500}
              placeholder="پاسخ رسمی فروشگاه…"
              aria-label="متن پاسخ"
            />
          </ResponsiveDialogPanel>
          <ResponsiveDialogFooter className="px-4">
            <Button
              disabled={!replyText.trim()}
              onClick={sendReply}
              className="w-full sm:w-fit sm:justify-self-end"
            >
              ثبت پاسخ
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogPopup>
      </ResponsiveDialog>
    </SectionGroup>
  )
}
