"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { MetricsCard, MetricsLineChart } from "@/components/metrics-card"
import { queryStaleTimes } from "@/lib/query-config"
import { usersService } from "@/services/users.service"

import type { User } from "../_data/users"

const MONTH_COUNT = 7

function monthStarts(): Date[] {
  const now = new Date()
  return Array.from(
    { length: MONTH_COUNT },
    (_, k) =>
      new Date(now.getFullYear(), now.getMonth() - (MONTH_COUNT - 1 - k), 1)
  )
}

function buildSeries(users: User[]) {
  const starts = monthStarts()
  return starts.map((start, i) => {
    const end =
      i + 1 < starts.length
        ? starts[i + 1]!
        : new Date(start.getFullYear(), start.getMonth() + 1, 1)
    const total = users.filter((u) => u.createdAt < end).length
    const fresh = users.filter(
      (u) => u.createdAt >= start && u.createdAt < end
    ).length
    return {
      date: start.toISOString(),
      total,
      fresh,
    }
  })
}

function startsMinus30() {
  return new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
}

function buildStats(users: User[]) {
  return [
    { label: "کل کاربران", change: 12.4, value: users.length },
    {
      label: "فعال",
      change: 8.1,
      value: users.filter((u) => u.status === "active").length,
    },
    {
      label: "مسدود",
      change: -3.2,
      value: users.filter((u) => u.status === "blocked").length,
    },
    {
      label: "۳۰ روز اخیر",
      change: 5.7,
      value: users.filter((u) => u.createdAt >= startsMinus30()).length,
    },
  ]
}

export function UsersMetrics() {
  const { data: users } = useSuspenseQuery({
    queryKey: ["users", "list"],
    queryFn: () => usersService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const series = React.useMemo(() => buildSeries(users), [users])
  const stats = React.useMemo(() => buildStats(users), [users])

  return (
    <div>
      <MetricsCard stats={stats}>
        <MetricsLineChart
          data={series as unknown as Record<string, unknown>[]}
          lines={[
            { dataKey: "fresh", stroke: "var(--chart-line-secondary)" },
            { dataKey: "total", stroke: "oklch(0.6 0.15 145)" },
          ]}
          tooltipRows={(point) => [
            {
              label: "۳۰ روز اخیر",
              value: point.fresh as number,
              color: "var(--chart-line-secondary)",
            },
            {
              label: "کل کاربران",
              value: point.total as number,
              color: "oklch(0.6 0.15 145)",
            },
          ]}
        />
      </MetricsCard>
    </div>
  )
}
