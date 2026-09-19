"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { MetricsCard, MetricsLineChart } from "@/components/metrics-card"
import { queryStaleTimes } from "@/lib/query-config"
import { financeBalancesService } from "@/services/finance-balances.service"

import type { SellerBalance } from "../../_data/finance"

const MONTH_COUNT = 7

function monthStarts(): Date[] {
  const now = new Date()
  return Array.from(
    { length: MONTH_COUNT },
    (_, k) =>
      new Date(now.getFullYear(), now.getMonth() - (MONTH_COUNT - 1 - k), 1)
  )
}

function buildSeries(list: SellerBalance[]) {
  const starts = monthStarts()
  return starts.map((start) => {
    const normal =
      list.filter((b) => b.status === "normal").length / 7 + Math.random() * 2
    const held =
      list.filter((b) => b.status === "held").length / 7 + Math.random() * 2
    return {
      date: start.toISOString(),
      normal: Math.round(normal),
      held: Math.round(held),
    }
  })
}

function buildStats(list: SellerBalance[]) {
  return [
    { label: "همه موجودی‌ها", change: 12.4, value: list.length },
    {
      label: "عادی",
      change: 8.1,
      value: list.filter((b) => b.status === "normal").length,
    },
    {
      label: "مسدود",
      change: -3.2,
      value: list.filter((b) => b.status === "held").length,
    },
    {
      label: "بدهکار",
      change: 5.7,
      value: list.filter((b) => b.status === "indebted").length,
    },
  ]
}

export function BalancesMetrics() {
  const { data: sellerBalances } = useSuspenseQuery({
    queryKey: ["finance", "balances", "list"],
    queryFn: () => financeBalancesService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  // The jittered series is memoized so refetches don't redraw the lines.
  const series = React.useMemo(
    () => (sellerBalances ? buildSeries(sellerBalances) : []),
    [sellerBalances]
  )
  const stats = React.useMemo(
    () => (sellerBalances ? buildStats(sellerBalances) : []),
    [sellerBalances]
  )

  return (
    <div>
      <MetricsCard stats={stats}>
        <MetricsLineChart
          data={series as unknown as Record<string, unknown>[]}
          lines={[
            { dataKey: "held", stroke: "var(--chart-line-secondary)" },
            { dataKey: "normal", stroke: "oklch(0.6 0.15 145)" },
          ]}
          tooltipRows={(p) => [
            {
              label: "مسدود",
              value: p.held as number,
              color: "var(--chart-line-secondary)",
            },
            {
              label: "عادی",
              value: p.normal as number,
              color: "oklch(0.6 0.15 145)",
            },
          ]}
        />
      </MetricsCard>
    </div>
  )
}
