"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { MetricsCard, MetricsLineChart } from "@/components/metrics-card"
import { queryStaleTimes } from "@/lib/query-config"
import { commentsService } from "@/services/comments.service"

import type { ContentComment } from "../_data/comments"

const MONTH_COUNT = 7
function monthStarts(): Date[] {
  const now = new Date()
  return Array.from(
    { length: MONTH_COUNT },
    (_, k) =>
      new Date(now.getFullYear(), now.getMonth() - (MONTH_COUNT - 1 - k), 1)
  )
}
function buildSeries(comments: ContentComment[]) {
  const starts = monthStarts()
  return starts.map((start, i) => {
    const end =
      i + 1 < starts.length
        ? starts[i + 1]!
        : new Date(start.getFullYear(), start.getMonth() + 1, 1)
    const pending = comments.filter(
      (c) => c.createdAt >= start && c.createdAt < end && c.status === "pending"
    ).length
    const accepted = comments.filter(
      (c) =>
        c.createdAt >= start && c.createdAt < end && c.status === "accepted"
    ).length
    return { date: start.toISOString(), pending, accepted }
  })
}

function buildStats(comments: ContentComment[]) {
  return [
    { label: "همه نظرات", change: 12.4, value: comments.length },
    {
      label: "در انتظار",
      change: 8.1,
      value: comments.filter((c) => c.status === "pending").length,
    },
    {
      label: "تأیید شده",
      change: -3.2,
      value: comments.filter((c) => c.status === "accepted").length,
    },
    {
      label: "رد شده",
      change: 5.7,
      value: comments.filter((c) => c.status === "rejected").length,
    },
  ]
}

export function CommentsMetrics() {
  const { data: comments } = useSuspenseQuery({
    queryKey: ["comments", "list"],
    queryFn: () => commentsService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const series = React.useMemo(() => buildSeries(comments), [comments])
  const stats = React.useMemo(() => buildStats(comments), [comments])

  return (
    <div>
      <MetricsCard stats={stats}>
        <MetricsLineChart
          data={series as unknown as Record<string, unknown>[]}
          lines={[
            { dataKey: "pending", stroke: "var(--chart-line-secondary)" },
            { dataKey: "accepted", stroke: "oklch(0.6 0.15 145)" },
          ]}
          tooltipRows={(p) => [
            {
              label: "در انتظار",
              value: p.pending as number,
              color: "var(--chart-line-secondary)",
            },
            {
              label: "تأیید شده",
              value: p.accepted as number,
              color: "oklch(0.6 0.15 145)",
            },
          ]}
        />
      </MetricsCard>
    </div>
  )
}
