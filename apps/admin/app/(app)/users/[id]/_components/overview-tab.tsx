"use client"

import Link from "next/link"
import { KeyRoundIcon, ShieldCheckIcon, ShieldOffIcon } from "lucide-react"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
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
  roleBadgeClass,
  roleLabels,
  statusDotClass,
  statusLabels,
  type User,
} from "../../_data/users"
import { useOrderList } from "../../../orders/_data/order-store"
import { BlockUserButton } from "./block-user-button"
import { EditUserFieldDialog } from "./edit-user-field-dialog"
import { OrderRow } from "./order-row"
import { TelegramPopover } from "./telegram-popover"

const numberFormatter = new Intl.NumberFormat("fa-IR")

export function OverviewTab({ initialUser }: { initialUser: User }) {
  const user = useUser(initialUser.id, initialUser) ?? initialUser
  const orders = useOrderList().filter((o) => o.userId === user.id)
  const recent = [...orders]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 3)

  return (
    <PageShell title="نمای کلی" className="max-w-3xl">
      <div className="flex min-w-0 flex-col gap-10">
        <div className="flex min-w-0 flex-col gap-10">
          <SectionGroup title="هویت">
            <SectionCard>
              <div className="flex items-center gap-3 p-4">
                <Avatar className="size-12 shrink-0">
                  <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="truncate font-medium">{user.name}</span>
                  <span className="flex items-center gap-1.5">
                    <Badge
                      variant={user.status === "active" ? "success" : "outline"}
                      className="gap-1.5"
                    >
                      <span
                        aria-hidden="true"
                        className={`size-1.5 rounded-full ${statusDotClass[user.status]}`}
                      />
                      {statusLabels[user.status]}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={`border-transparent ${roleBadgeClass[user.role]}`}
                    >
                      {roleLabels[user.role]}
                    </Badge>
                  </span>
                </span>
              </div>
              <SectionRow label="شناسه">
                <span dir="ltr" className="font-mono text-xs">
                  {user.id}
                </span>
              </SectionRow>
              <SectionRow label="تاریخ عضویت">
                <span className="text-sm tabular-nums">
                  {formatDate(user.createdAt, "yyyy/MM/dd HH:mm")}
                </span>
              </SectionRow>
              <SectionRow label="تلگرام">
                {user.telegramLinked ? (
                  <TelegramPopover user={user} />
                ) : (
                  <span className="text-sm text-muted-foreground">
                    متصل نیست
                  </span>
                )}
              </SectionRow>
            </SectionCard>
          </SectionGroup>

          <SectionGroup
            title="مشخصات تماس"
            description="هر مورد با دکمه ویرایش در دیالوگ جداگانه به‌روز می‌شود."
          >
            <SectionCard>
              <SectionRow label="نام">
                <span className="flex items-center gap-2">
                  <span className="text-sm">{user.name}</span>
                  <EditUserFieldDialog user={user} field="name" />
                </span>
              </SectionRow>
              <SectionRow label="شماره موبایل">
                <span className="flex items-center gap-2">
                  <span dir="ltr" className="font-mono text-sm tabular-nums">
                    {user.phone}
                  </span>
                  <EditUserFieldDialog user={user} field="phone" />
                </span>
              </SectionRow>
              <SectionRow label="ایمیل">
                <span className="flex items-center gap-2">
                  <span dir="ltr" className="font-mono text-sm tabular-nums">
                    {user.email || "-"}
                  </span>
                  <EditUserFieldDialog user={user} field="email" />
                </span>
              </SectionRow>
            </SectionCard>
          </SectionGroup>
        </div>

        <div className="flex min-w-0 flex-col gap-10">
          <SectionGroup title="آمار">
            <SectionCard>
              <SectionRow label="سفارش‌ها">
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
              <SectionRow label="تیکت‌های باز">
                <span className="text-sm tabular-nums">
                  {toFaNumber(user.openTickets)}
                </span>
              </SectionRow>
              <SectionRow label="رمز عبور">
                {user.hasPassword ? (
                  <span className="inline-flex items-center gap-1.5 text-sm text-success">
                    <KeyRoundIcon className="size-4" />
                    فعال
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <KeyRoundIcon className="size-4" />
                    تنظیم نشده
                  </span>
                )}
              </SectionRow>
              <SectionRow label="ورود دومرحله‌ای">
                {user.twoFactorEnabled ? (
                  <span className="inline-flex items-center gap-1.5 text-sm text-success">
                    <ShieldCheckIcon className="size-4" />
                    فعال
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <ShieldOffIcon className="size-4" />
                    غیرفعال
                  </span>
                )}
              </SectionRow>
            </SectionCard>
          </SectionGroup>

          <SectionGroup title="اقدام‌ها">
            <SectionCard>
              <SectionRow
                label="سفارش‌های کاربر"
                description="فهرست کامل و مدیریت سفارش‌ها."
              >
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={<Link href={`/users/${user.id}/orders`} />}
                >
                  مشاهده سفارش‌ها
                </Button>
              </SectionRow>
              <SectionRow
                label={user.status === "blocked" ? "رفع مسدودیت" : "مسدودسازی"}
                description={
                  user.status === "blocked"
                    ? "دسترسی کاربر به حسابش برگردد."
                    : "خروج فوری کاربر و قطع دسترسی."
                }
              >
                <BlockUserButton user={user} />
              </SectionRow>
            </SectionCard>
          </SectionGroup>
        </div>
      </div>

      <SectionGroup
        title="آخرین سفارش‌ها"
        description="نشانگر را روی هر ردیف نگه دارید تا اقلام آن را ببینید."
      >
        <SectionCard>
          {recent.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              هنوز سفارشی از این کاربر در سیستم ثبت نشده است.
            </p>
          ) : (
            recent.map((order) => <OrderRow key={order.id} order={order} />)
          )}
        </SectionCard>
      </SectionGroup>
    </PageShell>
  )
}
