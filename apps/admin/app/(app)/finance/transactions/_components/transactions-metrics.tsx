"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { MetricsCard, MetricsLineChart } from "@/components/metrics-card"
import { queryStaleTimes } from "@/lib/query-config"
import { financeTransactionsService } from "@/services/finance-transactions.service"

import type { FinanceTransaction } from "../../_data/finance"

const MONTH_COUNT = 7

function monthStarts(): Date[] {
  const now = new Date()
  return Array.from(
    { length: MONTH_COUNT },
    (_, k) =>
      new Date(now.getFullYear(), now.getMonth() - (MONTH_COUNT - 1 - k), 1)
  )
}

function buildSeries(list: FinanceTransaction[]) {
  const starts = monthStarts()
  return starts.map((start, i) => {
    const end =
      i + 1 < starts.length
        ? starts[i + 1]!
        : new Date(start.getFullYear(), start.getMonth() + 1, 1)
    const completed = list.filter(
      (t) =>
        t.createdAt >= start && t.createdAt < end && t.status === "completed"
    ).length
    const failed = list.filter(
      (t) => t.createdAt >= start && t.createdAt < end && t.status === "failed"
    ).length
    return { date: start.toISOString(), completed, failed }
  })
}

function buildStats(list: FinanceTransaction[]) {
  return [
    { label: "همه تراکنش‌ها", change: 12.4, value: list.length },
    {
      label: "موفق",
      change: 8.1,
      value: list.filter((t) => t.status === "completed").length,
    },
    {
      label: "ناموفق",
      change: -3.2,
      value: list.filter((t) => t.status === "failed").length,
    },
    {
      label: "در انتظار",
      change: 5.7,
      value: list.filter((t) => t.status === "pending").length,
    },
  ]
}

export function TransactionsMetrics() {
  const { data: transactions } = useSuspenseQuery({
    queryKey: ["finance", "transactions", "list"],
    queryFn: () => financeTransactionsService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const series = React.useMemo(
    () => (transactions ? buildSeries(transactions) : []),
    [transactions]
  )
  const stats = React.useMemo(
    () => (transactions ? buildStats(transactions) : []),
    [transactions]
  )

  return (
    <div>
      <MetricsCard stats={stats}>
        <MetricsLineChart
          data={series as unknown as Record<string, unknown>[]}
          lines={[
            { dataKey: "failed", stroke: "var(--chart-line-secondary)" },
            { dataKey: "completed", stroke: "oklch(0.6 0.15 145)" },
          ]}
          tooltipRows={(p) => [
            {
              label: "ناموفق",
              value: p.failed as number,
              color: "var(--chart-line-secondary)",
            },
            {
              label: "موفق",
              value: p.completed as number,
              color: "oklch(0.6 0.15 145)",
            },
          ]}
        />
      </MetricsCard>
    </div>
  )
}
