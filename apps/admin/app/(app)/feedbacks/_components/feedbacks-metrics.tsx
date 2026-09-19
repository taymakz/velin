"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { MetricsCard, MetricsLineChart } from "@/components/metrics-card"
import { queryStaleTimes } from "@/lib/query-config"
import { feedbacksService } from "@/services/feedbacks.service"

import type { Feedback } from "../_data/feedbacks"

const MONTH_COUNT = 7
function monthStarts(): Date[] {
  const now = new Date()
  return Array.from(
    { length: MONTH_COUNT },
    (_, k) =>
      new Date(now.getFullYear(), now.getMonth() - (MONTH_COUNT - 1 - k), 1)
  )
}
function buildSeries(feedbacks: Feedback[]) {
  const starts = monthStarts()
  return starts.map((start, i) => {
    const end =
      i + 1 < starts.length
        ? starts[i + 1]!
        : new Date(start.getFullYear(), start.getMonth() + 1, 1)
    const neW = feedbacks.filter(
      (f) => f.createdAt >= start && f.createdAt < end && f.status === "new"
    ).length
    const replied = feedbacks.filter(
      (f) => f.createdAt >= start && f.createdAt < end && f.status === "replied"
    ).length
    return { date: start.toISOString(), neW, replied }
  })
}

function buildStats(feedbacks: Feedback[]) {
  return [
    { label: "همه بازخوردها", change: 12.4, value: feedbacks.length },
    {
      label: "جدید",
      change: 8.1,
      value: feedbacks.filter((f) => f.status === "new").length,
    },
    {
      label: "پاسخ داده شد",
      change: -3.2,
      value: feedbacks.filter((f) => f.status === "replied").length,
    },
    {
      label: "بایگانی",
      change: 5.7,
      value: feedbacks.filter((f) => f.status === "archived").length,
    },
  ]
}

export function FeedbacksMetrics() {
  const { data: feedbacks } = useSuspenseQuery({
    queryKey: ["feedbacks", "list"],
    queryFn: () => feedbacksService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const series = React.useMemo(() => buildSeries(feedbacks), [feedbacks])
  const stats = React.useMemo(() => buildStats(feedbacks), [feedbacks])

  return (
    <div>
      <MetricsCard stats={stats}>
        <MetricsLineChart
          data={series as unknown as Record<string, unknown>[]}
          lines={[
            { dataKey: "neW", stroke: "var(--chart-line-secondary)" },
            { dataKey: "replied", stroke: "oklch(0.6 0.15 145)" },
          ]}
          tooltipRows={(p) => [
            {
              label: "جدید",
              value: p.neW as number,
              color: "var(--chart-line-secondary)",
            },
            {
              label: "پاسخ داده شد",
              value: p.replied as number,
              color: "oklch(0.6 0.15 145)",
            },
          ]}
        />
      </MetricsCard>
    </div>
  )
}
