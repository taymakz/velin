"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowUpLeftIcon } from "lucide-react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"

import {
  PageShell,
  SectionCard,
  SectionGroup,
  SectionRow,
} from "@/components/section"

import { useUser } from "../../_data/user-store"
import {
  buildUserCart,
  buildUserCoupons,
  buildUserRefunds,
  userIndex,
  type User,
} from "../../_data/users"
import { useOrderList } from "../../../orders/_data/order-store"
import { OrderRow } from "./order-row"

const numberFormatter = new Intl.NumberFormat("fa-IR")

/** Full order management for one user: lifetime stats, every system order
    with deep links, plus the open cart, refunds and redeemed coupons. */
export function OrdersTab({ initialUser }: { initialUser: User }) {
  const user = useUser(initialUser.id, initialUser) ?? initialUser
  const orders = useOrderList()
    .filter((o) => o.userId === user.id)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

  const systemTotal = orders.reduce((sum, o) => sum + o.total, 0)
  const delivered = orders.filter((o) => o.stage === "delivered").length

  const index = userIndex(user.id)
  const safeIndex = Number.isNaN(index) ? 0 : index
  const cart = React.useMemo(() => buildUserCart(safeIndex), [safeIndex])
  const refunds = React.useMemo(
    () => buildUserRefunds(safeIndex, user.orders),
    [safeIndex, user.orders]
  )
  const coupons = React.useMemo(() => buildUserCoupons(safeIndex), [safeIndex])
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0)

  return (
    <PageShell title="سفارش‌ها" className="max-w-3xl">
      <div className="flex min-w-0 flex-col gap-10">
        <SectionGroup title="آمار کلی">
          <SectionCard>
            <SectionRow label="تعداد سفارش">
              <span className="text-sm tabular-nums">
                {toFaNumber(user.orders)} سفارش
              </span>
            </SectionRow>
            <SectionRow label="مجموع خرید">
              <span className="flex items-center gap-1 text-sm tabular-nums">
                {numberFormatter.format(user.totalSpent)}
                <TomanIcon className="size-3.5 text-muted-foreground" />
              </span>
            </SectionRow>
          </SectionCard>
        </SectionGroup>

        <SectionGroup title="در سیستم">
          <SectionCard>
            <SectionRow label="سفارش‌های ثبت‌شده">
              <span className="text-sm tabular-nums">
                {toFaNumber(orders.length)} سفارش
              </span>
            </SectionRow>
            <SectionRow label="جمع مبالغ">
              <span className="flex items-center gap-1 text-sm tabular-nums">
                {numberFormatter.format(systemTotal)}
                <TomanIcon className="size-3.5 text-muted-foreground" />
              </span>
            </SectionRow>
            <SectionRow label="تحویل‌شده">
              <span className="text-sm tabular-nums">
                {toFaNumber(delivered)} سفارش
              </span>
            </SectionRow>
          </SectionCard>
        </SectionGroup>
      </div>

      <SectionGroup
        title="همه سفارش‌ها"
        description="نشانگر را روی هر ردیف نگه دارید تا اقلام آن را ببینید؛ برای ویرایش وارد جزئیات شوید."
      >
        <SectionCard>
          {orders.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              هنوز سفارشی از این کاربر در سیستم ثبت نشده است.
            </p>
          ) : (
            orders.map((order) => <OrderRow key={order.id} order={order} />)
          )}
          <div className="flex justify-end p-4">
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              leadingIcon={ArrowUpLeftIcon}
              render={<Link href="/orders" />}
            >
              مدیریت در فهرست سفارش‌ها
            </Button>
          </div>
        </SectionCard>
      </SectionGroup>

      <div className="flex min-w-0 flex-col gap-10">
        <SectionGroup
          title={`سبد خرید فعلی (${toFaNumber(cart.length)} قلم)`}
          description="کالاهایی که کاربر هنوز نهایی نکرده است."
        >
          <SectionCard>
            {cart.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">
                سبد خرید کاربر خالی است.
              </p>
            ) : (
              <>
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center gap-2.5 p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt=""
                      className="size-10 shrink-0 rounded-lg bg-muted object-cover"
                    />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium">
                        {item.name}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {item.variant} · {toFaNumber(item.qty)} عدد
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1 text-xs tabular-nums">
                      {numberFormatter.format(item.price * item.qty)}
                      <TomanIcon className="size-3 text-muted-foreground" />
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-4 p-4">
                  <span className="text-sm text-muted-foreground">جمع سبد</span>
                  <span className="flex items-center gap-1 text-sm font-medium tabular-nums">
                    {numberFormatter.format(cartTotal)}
                    <TomanIcon className="size-3.5 text-muted-foreground" />
                  </span>
                </div>
              </>
            )}
          </SectionCard>
        </SectionGroup>

        <div className="flex min-w-0 flex-col gap-10">
          <SectionGroup
            title={`بازگشت‌وجه‌ها (${toFaNumber(refunds.length)})`}
            description="عودت‌های ثبت‌شده برای سفارش‌های کاربر."
          >
            <SectionCard>
              {refunds.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">
                  بازگشت‌وجهی ثبت نشده است.
                </p>
              ) : (
                refunds.map((refund) => (
                  <div
                    key={refund.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 p-4"
                  >
                    <Link
                      href={`/orders/${refund.orderId}`}
                      dir="ltr"
                      className="shrink-0 font-mono text-xs text-muted-foreground underline-offset-4"
                    >
                      {refund.orderId}
                    </Link>
                    <Badge
                      variant={refund.status === "done" ? "success" : "warning"}
                    >
                      {refund.status === "done" ? "انجام شد" : "در انتظار"}
                    </Badge>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {formatDate(refund.createdAt, "yyyy/MM/dd")}
                    </span>
                    <span className="ms-auto flex items-center gap-1 text-sm tabular-nums">
                      {numberFormatter.format(refund.amount)}
                      <TomanIcon className="size-3.5 text-muted-foreground" />
                    </span>
                  </div>
                ))
              )}
            </SectionCard>
          </SectionGroup>

          <SectionGroup
            title={`کوپن‌های استفاده‌شده (${toFaNumber(coupons.length)})`}
            description="تخفیف‌هایی که کاربر تاکنون خرج کرده است."
          >
            <SectionCard>
              {coupons.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">
                  کاربر هنوز کوپنی استفاده نکرده است.
                </p>
              ) : (
                coupons.map((coupon) => (
                  <div
                    key={coupon.code}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 p-4"
                  >
                    <span
                      dir="ltr"
                      className="shrink-0 rounded-md border border-dashed border-border font-mono text-xs tabular-nums"
                    >
                      <span className="block px-2 py-1">{coupon.code}</span>
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {coupon.title}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {formatDate(coupon.usedAt, "yyyy/MM/dd")}
                    </span>
                    <span className="flex items-center gap-1 text-sm text-emerald-600 tabular-nums dark:text-emerald-400">
                      −{numberFormatter.format(coupon.discount)}
                      <TomanIcon className="size-3.5" />
                    </span>
                  </div>
                ))
              )}
            </SectionCard>
          </SectionGroup>
        </div>
      </div>
    </PageShell>
  )
}
