"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { MetricsCard, MetricsLineChart } from "@/components/metrics-card"
import { queryStaleTimes } from "@/lib/query-config"
import { financeReconciliationService } from "@/services/finance-reconciliation.service"

import type { ReconCase } from "../../_data/finance"

const MONTH_COUNT = 7

function monthStarts(): Date[] {
  const now = new Date()
  return Array.from(
    { length: MONTH_COUNT },
    (_, k) =>
      new Date(now.getFullYear(), now.getMonth() - (MONTH_COUNT - 1 - k), 1)
  )
}

function buildSeries(rows: ReconCase[]) {
  const starts = monthStarts()
  return starts.map((start) => {
    const open =
      rows.filter((r) => r.status === "open").length / 7 + Math.random() * 2
    const resolved =
      rows.filter((r) => r.status === "resolved").length / 7 + Math.random() * 2
    return {
      date: start.toISOString(),
      open: Math.round(open),
      resolved: Math.round(resolved),
    }
  })
}

function buildStats(rows: ReconCase[]) {
  const count = (s: ReconCase["status"]) =>
    rows.filter((r) => r.status === s).length
  return [
    { label: "همه مغایرت‌ها", change: 12.4, value: rows.length },
    { label: "باز", change: 8.1, value: count("open") },
    { label: "در بررسی", change: -3.2, value: count("investigating") },
    { label: "حل شده", change: 5.7, value: count("resolved") },
  ]
}

export function ReconciliationMetrics() {
  const { data: reconCases } = useSuspenseQuery({
    queryKey: ["finance", "reconciliation", "list"],
    queryFn: () => financeReconciliationService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const series = React.useMemo(
    () => (reconCases ? buildSeries(reconCases) : []),
    [reconCases]
  )
  const stats = React.useMemo(() => buildStats(reconCases ?? []), [reconCases])

  return (
    <div>
      <MetricsCard stats={stats}>
        <MetricsLineChart
          data={series as unknown as Record<string, unknown>[]}
          lines={[
            { dataKey: "open", stroke: "var(--chart-line-secondary)" },
            { dataKey: "resolved", stroke: "oklch(0.6 0.15 145)" },
          ]}
          tooltipRows={(p) => [
            {
              label: "باز",
              value: p.open as number,
              color: "var(--chart-line-secondary)",
            },
            {
              label: "حل شده",
              value: p.resolved as number,
              color: "oklch(0.6 0.15 145)",
            },
          ]}
        />
      </MetricsCard>
    </div>
  )
}
