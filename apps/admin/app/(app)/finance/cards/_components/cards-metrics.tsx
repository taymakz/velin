"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { MetricsCard, MetricsLineChart } from "@/components/metrics-card"
import { queryStaleTimes } from "@/lib/query-config"
import { financeCardsService } from "@/services/finance-cards.service"

import type { BankCard } from "../../_data/finance"

const MONTH_COUNT = 7

function monthStarts(): Date[] {
  const now = new Date()
  return Array.from(
    { length: MONTH_COUNT },
    (_, k) =>
      new Date(now.getFullYear(), now.getMonth() - (MONTH_COUNT - 1 - k), 1)
  )
}

function buildSeries(list: BankCard[]) {
  const starts = monthStarts()
  return starts.map((start) => {
    const pending =
      list.filter((c) => c.status === "pending").length / 7 + Math.random() * 2
    const verified =
      list.filter((c) => c.status === "verified").length / 7 + Math.random() * 2
    return {
      date: start.toISOString(),
      pending: Math.round(pending),
      verified: Math.round(verified),
    }
  })
}

function buildStats(list: BankCard[]) {
  return [
    { label: "همه کارت‌ها", change: 12.4, value: list.length },
    {
      label: "در انتظار",
      change: 8.1,
      value: list.filter((c) => c.status === "pending").length,
    },
    {
      label: "تأیید شده",
      change: -3.2,
      value: list.filter((c) => c.status === "verified").length,
    },
    {
      label: "رد شده",
      change: 5.7,
      value: list.filter((c) => c.status === "rejected").length,
    },
  ]
}

export function CardsMetrics() {
  const { data: bankCards } = useSuspenseQuery({
    queryKey: ["finance", "cards", "list"],
    queryFn: () => financeCardsService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  // The jittered series is memoized so refetches don't redraw the lines.
  const series = React.useMemo(
    () => (bankCards ? buildSeries(bankCards) : []),
    [bankCards]
  )
  const stats = React.useMemo(
    () => (bankCards ? buildStats(bankCards) : []),
    [bankCards]
  )

  return (
    <div>
      <MetricsCard stats={stats}>
        <MetricsLineChart
          data={series as unknown as Record<string, unknown>[]}
          lines={[
            { dataKey: "pending", stroke: "var(--chart-line-secondary)" },
            { dataKey: "verified", stroke: "oklch(0.6 0.15 145)" },
          ]}
          tooltipRows={(p) => [
            {
              label: "در انتظار",
              value: p.pending as number,
              color: "var(--chart-line-secondary)",
            },
            {
              label: "تأیید شده",
              value: p.verified as number,
              color: "oklch(0.6 0.15 145)",
            },
          ]}
        />
      </MetricsCard>
    </div>
  )
}
