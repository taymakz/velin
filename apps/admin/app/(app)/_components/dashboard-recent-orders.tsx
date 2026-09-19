"use client"

import {
  ButtonLink,
  ChevronSpreadIcon,
} from "@workspace/ui/components/button-link"
import Link from "next/link"
import { useSuspenseQuery } from "@tanstack/react-query"

import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { formatDate } from "@workspace/ui/lib/persian-date"

import { queryStaleTimes } from "@/lib/query-config"
import { dashboardService } from "@/services/dashboard.service"

import { ItemsCell } from "../orders/_components/orders-table"
import { StageTrack } from "../orders/_components/stage-track"
import { DashboardSectionError } from "./dashboard-section-error"
import { SectionErrorBoundary } from "./section-error-boundary"

const numberFormatter = new Intl.NumberFormat("fa-IR")

/** Last row (6 cols): latest orders, minified to order (with the first
    product's avatar) / amount / status - no actions column. */
export function DashboardRecentOrders() {
  return (
    <SectionErrorBoundary
      fallback={<DashboardSectionError label="سفارش‌های اخیر" />}
    >
      <DashboardRecentOrdersContent />
    </SectionErrorBoundary>
  )
}

function DashboardRecentOrdersContent() {
  const { data } = useSuspenseQuery({
    queryKey: ["dashboard", "recent-orders"],
    queryFn: () => dashboardService.recentOrders(),
    staleTime: queryStaleTimes.realtime,
  })

  return (
    <section
      aria-label="سفارش‌های اخیر"
      className="flex h-full min-h-0 flex-col rounded-lg bg-card p-4 shadow-xs"
    >
      <div className="mb-1 flex items-center justify-between">
        <h2 className="text-sm font-medium">سفارش‌های اخیر</h2>
        <ButtonLink
          href="/orders"
          variant="link"
          size="sm"
          className="h-auto text-xs text-muted-foreground hover:text-foreground"
          trailingIcon={ChevronSpreadIcon}
        >
          مشاهده همه
        </ButtonLink>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] table-fixed text-right">
          <thead>
            <tr className="text-xss text-muted-foreground">
              <th scope="col" className="px-1 py-1 text-right font-normal">
                سفارش
              </th>
              <th
                scope="col"
                className="w-[30%] px-1 py-1 text-right font-normal"
              >
                مبلغ
              </th>
              <th
                scope="col"
                className="w-[32%] px-1 py-1 text-right font-normal"
              >
                وضعیت
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {data.map((order) => (
              <tr key={order.id}>
                <td className="px-1 py-2.5">
                  <span className="flex min-w-0 items-center gap-2">
                    <ItemsCell order={order} />
                    <span className="flex min-w-0 flex-col">
                      <Link
                        href={`/orders/${order.id}`}
                        className="truncate font-mono text-sm font-medium tabular-nums underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                      >
                        <span dir="ltr">{order.id}</span>
                      </Link>
                      <span className="mt-0.5 text-xss text-muted-foreground tabular-nums">
                        {formatDate(order.createdAt, "yyyy/MM/dd")}
                      </span>
                    </span>
                  </span>
                </td>
                <td className="px-1 py-2.5">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <span className="text-sm font-medium tabular-nums">
                      {numberFormatter.format(order.total)}
                    </span>
                    <TomanIcon className="size-3 text-muted-foreground" />
                  </span>
                </td>
                <td className="px-1 py-2.5">
                  <StageTrack order={order} size="sm" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
