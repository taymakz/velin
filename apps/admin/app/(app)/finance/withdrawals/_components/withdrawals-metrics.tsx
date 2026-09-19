"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { MetricsCard, MetricsLineChart } from "@/components/metrics-card"
import { queryStaleTimes } from "@/lib/query-config"
import { financeWithdrawalsService } from "@/services/finance-withdrawals.service"

import type { Withdrawal } from "../../_data/finance"

const MONTH_COUNT = 7

function monthStarts(): Date[] {
  const now = new Date()
  return Array.from(
    { length: MONTH_COUNT },
    (_, k) =>
      new Date(now.getFullYear(), now.getMonth() - (MONTH_COUNT - 1 - k), 1)
  )
}

function buildSeries(rows: Withdrawal[]) {
  const starts = monthStarts()
  return starts.map((start, i) => {
    const end =
      i + 1 < starts.length
        ? starts[i + 1]!
        : new Date(start.getFullYear(), start.getMonth() + 1, 1)
    const pending = rows.filter(
      (w) => w.createdAt >= start && w.createdAt < end && w.status === "pending"
    ).length
    const completed = rows.filter(
      (w) =>
        w.createdAt >= start && w.createdAt < end && w.status === "completed"
    ).length
    return { date: start.toISOString(), pending, completed }
  })
}

function buildStats(rows: Withdrawal[]) {
  const count = (s: Withdrawal["status"]) =>
    rows.filter((w) => w.status === s).length
  return [
    { label: "همه برداشت‌ها", change: 12.4, value: rows.length },
    { label: "در انتظار", change: 8.1, value: count("pending") },
    { label: "تکمیل شده", change: -3.2, value: count("completed") },
    { label: "ناموفق", change: 5.7, value: count("failed") },
  ]
}

export function WithdrawalsMetrics() {
  const { data: withdrawals } = useSuspenseQuery({
    queryKey: ["finance", "withdrawals", "list"],
    queryFn: () => financeWithdrawalsService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const series = React.useMemo(
    () => (withdrawals ? buildSeries(withdrawals) : []),
    [withdrawals]
  )
  const stats = React.useMemo(
    () => buildStats(withdrawals ?? []),
    [withdrawals]
  )

  return (
    <div>
      <MetricsCard stats={stats}>
        <MetricsLineChart
          data={series as unknown as Record<string, unknown>[]}
          lines={[
            { dataKey: "pending", stroke: "var(--chart-line-secondary)" },
            { dataKey: "completed", stroke: "oklch(0.6 0.15 145)" },
          ]}
          tooltipRows={(p) => [
            {
              label: "در انتظار",
              value: p.pending as number,
              color: "var(--chart-line-secondary)",
            },
            {
              label: "تکمیل شده",
              value: p.completed as number,
              color: "oklch(0.6 0.15 145)",
            },
          ]}
        />
      </MetricsCard>
    </div>
  )
}
