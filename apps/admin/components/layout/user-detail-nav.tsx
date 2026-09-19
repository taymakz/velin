"use client"

import Link from "next/link"

import {
  LifeBuoy,
  MonitorSmartphone,
  ShieldCheck,
  UserRound,
} from "lucide-react"

import { ShoppingBag as ShoppingBagIcon } from "reicon/icons/ShoppingBag"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { toFaNumber } from "@workspace/ui/lib/format"
import type { NavSection } from "@workspace/ui/lib/fake-data"

import { SidebarDrillDownNav } from "@/components/drill-down-nav"
import { findStoredUserById, useUser } from "@/app/(app)/users/_data/user-store"
import { statusDotClass, statusLabels } from "@/app/(app)/users/_data/users"

/** Sidebar tabs for one user's detail area - mirrors the profile section:
    a back row to the users list plus per-user tabs with live badges. */
export function UserDetailNav({ userId }: { userId: string }) {
  const user = useUser(userId, findStoredUserById(userId))

  const base = `/users/${userId}`
  const sections: NavSection[] = [
    {
      items: [
        {
          key: "user-overview",
          label: "نمای کلی",
          href: `${base}/overview`,
          icon: UserRound,
        },
        {
          key: "user-orders",
          label: "سفارش‌ها",
          href: `${base}/orders`,
          icon: ShoppingBagIcon,
          ...(user && user.orders > 0
            ? { badge: toFaNumber(user.orders) }
            : {}),
        },
        {
          key: "user-security",
          label: "امنیت و دسترسی",
          href: `${base}/security`,
          icon: ShieldCheck,
        },
        {
          key: "user-sessions",
          label: "نشست‌ها",
          href: `${base}/sessions`,
          icon: MonitorSmartphone,
        },
        {
          key: "user-tickets",
          label: "تیکت‌ها",
          href: `${base}/tickets`,
          icon: LifeBuoy,
          ...(user && user.openTickets > 0
            ? { badge: toFaNumber(user.openTickets) }
            : {}),
        },
      ],
    },
  ]

  return (
    <>
      {user ? (
        <div className="px-4 pt-2 pb-2">
          <Link
            href={base}
            className="flex min-w-0 items-center gap-2.5 rounded-lg p-1 transition-colors outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            <Avatar className="size-9 shrink-0">
              <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-sm font-medium text-sidebar-foreground">
                {user.name}
              </span>
              <span className="flex items-center gap-1 text-xs text-sidebar-foreground/60">
                <span
                  aria-hidden="true"
                  className={`size-1.5 shrink-0 rounded-full ${statusDotClass[user.status]}`}
                />
                {statusLabels[user.status]}
              </span>
            </span>
          </Link>
        </div>
      ) : null}
      <SidebarDrillDownNav
        sections={sections}
        back={{ href: "/users", label: "بازگشت به کاربران" }}
        showGroupLabels
      />
    </>
  )
}
