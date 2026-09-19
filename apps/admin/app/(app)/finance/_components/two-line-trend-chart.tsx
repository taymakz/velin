"use client"

// The fees and payment-request pages chart the same two-line mock series;
// this keeps that shared LineChart wiring in one place.

import Grid from "@workspace/ui/components/charts/grid"
import LineChart, { Line } from "@workspace/ui/components/charts/line-chart"
import { ChartTooltip } from "@workspace/ui/components/charts/tooltip"

export function TwoLineTrendChart({
  series,
}: {
  series: Record<string, unknown>[]
}) {
  return (
    <LineChart
      className="max-h-[320px] md:aspect-3/1!"
      data={series}
      margin={{ top: 16, right: 32, bottom: 40, left: 32 }}
      style={{ maxHeight: 320 }}
      yDomainTween={false}
    >
      <Grid horizontal stroke="var(--chart-grid)" />
      <Line dataKey="a" stroke="var(--chart-line-secondary)" strokeWidth={2} />
      <Line dataKey="b" stroke="oklch(0.6 0.15 145)" strokeWidth={2} />
      <ChartTooltip />
    </LineChart>
  )
}
