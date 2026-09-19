"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import {
  Banknote,
  CreditCard,
  MessageSquare,
  ReceiptText,
  ShoppingBag,
  TriangleAlert,
  UserX,
} from "lucide-react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { toFaNumber } from "@workspace/ui/lib/format"

import { queryStaleTimes } from "@/lib/query-config"
import { dashboardService } from "@/services/dashboard.service"

import { DashboardSectionError } from "./dashboard-section-error"
import { SectionErrorBoundary } from "./section-error-boundary"

const ITEM_ICONS: Record<string, ReactNode> = {
  tickets: <MessageSquare className="size-4" aria-hidden="true" />,
  orders: <ShoppingBag className="size-4" aria-hidden="true" />,
  cards: <CreditCard className="size-4" aria-hidden="true" />,
  withdrawals: <Banknote className="size-4" aria-hidden="true" />,
  payments: <ReceiptText className="size-4" aria-hidden="true" />,
  failed: <TriangleAlert className="size-4" aria-hidden="true" />,
  blocked: <UserX className="size-4" aria-hidden="true" />,
}

/** Row 2 (4 cols): every queue with pending work. Quiet rows (zero) dim
    down; anything above zero renders full-ink. */
export function DashboardAttention() {
  return (
    <SectionErrorBoundary
      fallback={<DashboardSectionError label="صف‌های در انتظار" />}
    >
      <DashboardAttentionContent />
    </SectionErrorBoundary>
  )
}

function DashboardAttentionContent() {
  const { data } = useSuspenseQuery({
    queryKey: ["dashboard", "attention"],
    queryFn: () => dashboardService.attention(),
    staleTime: queryStaleTimes.realtime,
  })

  return (
    // Shell-less: the page wraps chart + attention in one divided card.
    <section
      aria-label="موارد نیازمند بررسی"
      className="flex h-full min-h-0 flex-col p-4"
    >
      <div className="flex items-center justify-between">
        <div className="font-mono text-xss tracking-[0.2em] text-muted-foreground">
          موارد نیازمند بررسی
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-xss text-emerald-600 dark:text-emerald-400">
          <span
            aria-hidden="true"
            className="size-1.5 animate-pulse rounded-full bg-emerald-500"
          />
          زنده
        </span>
      </div>

      <ul className="mt-3 space-y-0.5">
        {data.map((item) => {
          const quiet = item.count === 0
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-label={`${item.label}: ${toFaNumber(item.count)} مورد`}
                className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors outline-none hover:bg-foreground/4 focus-visible:bg-foreground/4 ${
                  quiet ? "opacity-60" : ""
                }`}
              >
                <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground">
                  {ITEM_ICONS[item.key]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm text-muted-foreground">
                    {item.label}
                  </div>
                </div>
                <span
                  className={`font-mono text-sm tabular-nums 2xl:text-base ${
                    quiet ? "text-muted-foreground" : "text-foreground"
                  }`}
                >
                  {toFaNumber(item.count)}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
