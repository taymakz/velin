"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { MetricsCard, MetricsLineChart } from "@/components/metrics-card"
import { queryStaleTimes } from "@/lib/query-config"
import { financeSettlementsService } from "@/services/finance-settlements.service"

import type { SettlementBatch } from "../../_data/finance"

const MONTH_COUNT = 7

function monthStarts(): Date[] {
  const now = new Date()
  return Array.from(
    { length: MONTH_COUNT },
    (_, k) =>
      new Date(now.getFullYear(), now.getMonth() - (MONTH_COUNT - 1 - k), 1)
  )
}

function buildSeries(rows: SettlementBatch[]) {
  const starts = monthStarts()
  return starts.map((start) => {
    const sent =
      rows.filter((s) => s.status === "sent").length / 7 + Math.random() * 2
    const completed =
      rows.filter((s) => s.status === "completed").length / 7 +
      Math.random() * 2
    return {
      date: start.toISOString(),
      sent: Math.round(sent),
      completed: Math.round(completed),
    }
  })
}

function buildStats(rows: SettlementBatch[]) {
  const count = (s: SettlementBatch["status"]) =>
    rows.filter((s2) => s2.status === s).length
  return [
    { label: "همه تسویه‌ها", change: 12.4, value: rows.length },
    { label: "ارسال شده", change: 8.1, value: count("sent") },
    { label: "تکمیل شده", change: -3.2, value: count("completed") },
    { label: "ناموفق", change: 5.7, value: count("failed") },
  ]
}

export function SettlementsMetrics() {
  const { data: settlements } = useSuspenseQuery({
    queryKey: ["finance", "settlements", "list"],
    queryFn: () => financeSettlementsService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const series = React.useMemo(
    () => (settlements ? buildSeries(settlements) : []),
    [settlements]
  )
  const stats = React.useMemo(
    () => buildStats(settlements ?? []),
    [settlements]
  )

  return (
    <div>
      <MetricsCard stats={stats}>
        <MetricsLineChart
          data={series as unknown as Record<string, unknown>[]}
          lines={[
            { dataKey: "sent", stroke: "var(--chart-line-secondary)" },
            { dataKey: "completed", stroke: "oklch(0.6 0.15 145)" },
          ]}
          tooltipRows={(p) => [
            {
              label: "ارسال شده",
              value: p.sent as number,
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
