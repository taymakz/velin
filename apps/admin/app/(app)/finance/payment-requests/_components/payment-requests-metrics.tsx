"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { MetricsCard, MetricsLineChart } from "@/components/metrics-card"
import { queryStaleTimes } from "@/lib/query-config"
import { financePaymentRequestsService } from "@/services/finance-payment-requests.service"

import { type PaymentRequest } from "../../_data/finance"

const MONTH_COUNT = 7

function monthStarts(): Date[] {
  const now = new Date()
  return Array.from(
    { length: MONTH_COUNT },
    (_, k) =>
      new Date(now.getFullYear(), now.getMonth() - (MONTH_COUNT - 1 - k), 1)
  )
}

function buildSeries(rows: PaymentRequest[]) {
  const starts = monthStarts()
  return starts.map((start) => {
    const pending =
      rows.filter((p) => p.status === "pending").length / 7 + Math.random() * 2
    const completed =
      rows.filter((p) => p.status === "completed").length / 7 +
      Math.random() * 2
    return {
      date: start.toISOString(),
      pending: Math.round(pending),
      completed: Math.round(completed),
    }
  })
}

function buildStats(rows: PaymentRequest[]) {
  const count = (s: PaymentRequest["status"]) =>
    rows.filter((p) => p.status === s).length
  return [
    { label: "همه درخواست‌ها", change: 12.4, value: rows.length },
    { label: "در انتظار", change: 8.1, value: count("pending") },
    { label: "تکمیل‌شده", change: -3.2, value: count("completed") },
    { label: "ناموفق", change: 5.7, value: count("failed") },
  ]
}

export function PaymentRequestsMetrics() {
  const { data: paymentRequests } = useSuspenseQuery({
    queryKey: ["finance", "payment-requests", "list"],
    queryFn: () => financePaymentRequestsService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const series = React.useMemo(
    () => (paymentRequests ? buildSeries(paymentRequests) : []),
    [paymentRequests]
  )
  const stats = React.useMemo(
    () => buildStats(paymentRequests ?? []),
    [paymentRequests]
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
          tooltipRows={(point) => [
            {
              label: "در انتظار",
              value: point.pending as number,
              color: "var(--chart-line-secondary)",
            },
            {
              label: "تکمیل‌شده",
              value: point.completed as number,
              color: "oklch(0.6 0.15 145)",
            },
          ]}
        />
      </MetricsCard>
    </div>
  )
}
