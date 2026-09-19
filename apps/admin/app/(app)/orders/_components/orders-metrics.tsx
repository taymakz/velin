"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import {
  MetricStatGrid,
  MetricsCard,
  MetricsLineChart,
} from "@/components/metrics-card"
import { queryStaleTimes } from "@/lib/query-config"
import { ordersService } from "@/services/orders.service"

import type { Order } from "../_data/orders"

const MONTH_COUNT = 7

function monthStarts(): Date[] {
  const now = new Date()
  return Array.from(
    { length: MONTH_COUNT },
    (_, k) =>
      new Date(now.getFullYear(), now.getMonth() - (MONTH_COUNT - 1 - k), 1)
  )
}

function buildMetrics(orders: Order[]) {
  const starts = monthStarts()
  const series = starts.map((start, i) => {
    const end =
      i + 1 < starts.length
        ? starts[i + 1]!
        : new Date(start.getFullYear(), start.getMonth() + 1, 1)
    const inBucket = orders.filter(
      (o) =>
        o.createdAt >= start && o.createdAt < end && o.stage !== "cancelled"
    )
    const delivered = inBucket.filter((o) => o.stage === "delivered").length
    return {
      date: start.toISOString(),
      orders: inBucket.length,
      delivered,
    }
  })
  const total = orders.filter((o) => o.stage !== "cancelled").length
  const revenue = orders
    .filter((o) => o.stage !== "cancelled")
    .reduce((s, o) => s + o.total, 0)
  const delivered = orders.filter((o) => o.stage === "delivered").length
  const pending = orders.filter(
    (o) =>
      o.stage === "ordered" || o.stage === "packed" || o.stage === "shipped"
  ).length

  const DAY = 24 * 3600_000
  const PERIOD_DAYS = 30
  const recentOrders = orders.filter(
    (o) => o.createdAt.getTime() >= Date.now() - PERIOD_DAYS * DAY
  )
  const bottomStats = [
    {
      label: "تکمیل‌شده",
      value: recentOrders.filter((o) => o.stage === "delivered").length,
    },
    {
      label: "در انتظار",
      value: recentOrders.filter(
        (o) =>
          o.stage === "ordered" || o.stage === "packed" || o.stage === "shipped"
      ).length,
    },
    {
      label: "لغو شده",
      value: recentOrders.filter((o) => o.stage === "cancelled").length,
    },
    {
      label: "مرجوع شده",
      value: recentOrders.filter((o) => o.stage === "returned").length,
    },
  ]

  const stats = [
    { label: "سفارش‌ها", change: 12.4, value: total },
    { label: "درآمد", change: 8.1, value: revenue },
    { label: "تحویل‌شده", change: -3.2, value: delivered },
    { label: "در انتظار", change: 5.7, value: pending },
  ]
  return { series, stats, bottomStats }
}

export function OrdersMetrics() {
  const { data: orders } = useSuspenseQuery({
    queryKey: ["orders", "list"],
    queryFn: () => ordersService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const { series, stats, bottomStats } = React.useMemo(
    () => buildMetrics(orders),
    [orders]
  )

  return (
    <div>
      <MetricsCard stats={stats}>
        <MetricsLineChart
          data={series as unknown as Record<string, unknown>[]}
          lines={[
            { dataKey: "delivered", stroke: "var(--chart-line-secondary)" },
            { dataKey: "orders", stroke: "oklch(0.6 0.15 145)" },
          ]}
          tooltipRows={(point) => [
            {
              label: "سفارش‌ها",
              value: point.orders as number,
              color: "oklch(0.6 0.15 145)",
            },
            {
              label: "تحویل‌شده",
              value: point.delivered as number,
              color: "var(--chart-line-secondary)",
            },
          ]}
        />
      </MetricsCard>

      <div>
        <div className="max-w-screen overflow-x-clip">
          <div className="container mx-auto px-4">
            {/* Same geometry as MetricsCard's chart divider: border sits on
                the container's inner width, not full-bleed. */}
            <div className="border-t border-border">
              <MetricStatGrid stats={bottomStats} caption="۳۰ روز اخیر" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
