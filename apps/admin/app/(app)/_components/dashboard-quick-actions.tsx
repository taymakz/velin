import Link from "next/link"
import {
  Banknote,
  ChartSpline,
  Images,
  ScrollText,
  ShoppingBag,
  Users,
} from "lucide-react"

import { Card } from "@workspace/ui/components/card"

const ACTIONS = [
  {
    key: "orders",
    label: "سفارش‌ها",
    description: "مدیریت سفارش‌ها",
    href: "/orders",
    icon: (
      <ShoppingBag className="size-3.5 text-muted-foreground transition-colors group-hover:text-foreground" />
    ),
  },
  {
    key: "users",
    label: "کاربران",
    description: "مشاهده حساب‌ها",
    href: "/users",
    icon: (
      <Users className="size-3.5 text-muted-foreground transition-colors group-hover:text-foreground" />
    ),
  },
  {
    key: "media",
    label: "رسانه‌ها",
    description: "کتابخانه رسانه",
    href: "/media",
    icon: (
      <Images className="size-3.5 text-muted-foreground transition-colors group-hover:text-foreground" />
    ),
  },
  {
    key: "withdrawals",
    label: "برداشت‌ها",
    description: "تأیید برداشت‌ها",
    href: "/finance/withdrawals",
    icon: (
      <Banknote className="size-3.5 text-muted-foreground transition-colors group-hover:text-foreground" />
    ),
  },
  {
    key: "analytics",
    label: "تحلیل",
    description: "بازدید و رفتار",
    href: "/analytics",
    icon: (
      <ChartSpline className="size-3.5 text-muted-foreground transition-colors group-hover:text-foreground" />
    ),
  },
  {
    key: "logs",
    label: "لاگ‌ها",
    description: "ردیابی رویدادها",
    href: "/settings/audit-logs",
    icon: (
      <ScrollText className="size-3.5 text-muted-foreground transition-colors group-hover:text-foreground" />
    ),
  },
]

/** First row: shortcut tiles to the six most-used destinations. */
export function DashboardQuickActions() {
  return (
    <nav
      aria-label="دسترسی سریع"
      className="grid grid-cols-3 gap-2 sm:grid-cols-6"
    >
      {ACTIONS.map((action) => (
        <Link
          key={action.key}
          href={action.href}
          className="group min-w-0 outline-none"
        >
          <Card
            size="sm"
            className="h-full gap-0 p-3 transition-colors group-hover:bg-muted/50 group-focus-visible:bg-muted/50"
          >
            <p className="flex min-w-0 items-center gap-1.5 text-xs font-medium">
              {action.icon}
              <span className="truncate">{action.label}</span>
            </p>
            <p className="mt-1 truncate text-xss text-muted-foreground">
              {action.description}
            </p>
          </Card>
        </Link>
      ))}
    </nav>
  )
}
