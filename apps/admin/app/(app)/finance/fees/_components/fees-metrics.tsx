"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { MetricsCard } from "@/components/metrics-card"
import { queryStaleTimes } from "@/lib/query-config"
import { financeFeesService } from "@/services/finance-fees.service"

import { TwoLineTrendChart } from "../../_components/two-line-trend-chart"

const MONTH_COUNT = 7

function monthStarts(): Date[] {
  const now = new Date()
  return Array.from(
    { length: MONTH_COUNT },
    (_, k) =>
      new Date(now.getFullYear(), now.getMonth() - (MONTH_COUNT - 1 - k), 1)
  )
}

function buildSeries(channelCount: number, categoryCount: number) {
  const starts = monthStarts()
  return starts.map((start) => {
    const a = channelCount / 7 + Math.random() * 2
    const b = categoryCount / 7 + Math.random() * 2
    return {
      date: start.toISOString(),
      a: Math.round(a * 10),
      b: Math.round(b * 10),
    }
  })
}

export function FeesMetrics() {
  const { data: report } = useSuspenseQuery({
    queryKey: ["finance", "fees", "list"],
    queryFn: () => financeFeesService.report(),
    staleTime: queryStaleTimes.frequent,
  })

  const channelCount = report?.channels.length ?? 0
  const categoryCount = report?.categories.length ?? 0

  // The jittered series is memoized so refetches don't redraw the lines.
  const series = React.useMemo(
    () => buildSeries(channelCount, categoryCount),
    [channelCount, categoryCount]
  )
  const stats = React.useMemo(() => {
    const totalFees = channelCount + categoryCount
    return [
      { label: "همه کارمزدها", change: 12.4, value: totalFees },
      { label: "کانال‌ها", change: 8.1, value: channelCount },
      { label: "دسته‌ها", change: -3.2, value: categoryCount },
      {
        label: "میانگین",
        change: 5.7,
        value: Math.round((totalFees * 12345) / 1000),
      },
    ]
  }, [channelCount, categoryCount])

  return (
    <div>
      <MetricsCard stats={stats}>
        <TwoLineTrendChart series={series as Record<string, unknown>[]} />
      </MetricsCard>
    </div>
  )
}
