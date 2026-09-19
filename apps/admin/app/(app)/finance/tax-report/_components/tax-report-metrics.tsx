"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { MetricsCard, MetricsLineChart } from "@/components/metrics-card"
import { queryStaleTimes } from "@/lib/query-config"
import { financeTaxReportService } from "@/services/finance-tax-report.service"

import type { TaxMonth } from "../../_data/finance"

const MONTH_COUNT = 7

function monthStarts(): Date[] {
  const now = new Date()
  return Array.from(
    { length: MONTH_COUNT },
    (_, k) =>
      new Date(now.getFullYear(), now.getMonth() - (MONTH_COUNT - 1 - k), 1)
  )
}

function buildSeries() {
  const starts = monthStarts()
  return starts.map((start) => {
    const a = 100 + Math.random() * 50
    const b = 80 + Math.random() * 40
    return { date: start.toISOString(), a: Math.round(a), b: Math.round(b) }
  })
}

function buildStats(months: TaxMonth[]) {
  const totalTax = months.reduce((s, m) => s + m.vat, 0)
  const totalIncome = months.reduce((s, m) => s + m.netTaxable, 0)
  return [
    { label: "درآمد مشمول", change: 12.4, value: totalIncome },
    { label: "مالیات", change: 8.1, value: totalTax },
    { label: "ماه‌ها", change: -3.2, value: months.length },
  ]
}

export function TaxReportMetrics() {
  const { data: taxMonths } = useSuspenseQuery({
    queryKey: ["finance", "tax-report", "list"],
    queryFn: () => financeTaxReportService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const series = React.useMemo(buildSeries, [])
  const stats = React.useMemo(() => buildStats(taxMonths ?? []), [taxMonths])

  return (
    <div>
      <MetricsCard stats={stats}>
        <MetricsLineChart
          data={series as unknown as Record<string, unknown>[]}
          lines={[
            { dataKey: "a", stroke: "var(--chart-line-secondary)" },
            { dataKey: "b", stroke: "oklch(0.6 0.15 145)" },
          ]}
        />
      </MetricsCard>
    </div>
  )
}
