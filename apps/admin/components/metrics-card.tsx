"use client"

// Shared metrics band used by every list page (orders, finance, users, …):
// a full-bleed stat grid over a chart area.

import * as React from "react"

import Grid from "@workspace/ui/components/charts/grid"
import LineChart, { Line } from "@workspace/ui/components/charts/line-chart"
import { ChartTooltip } from "@workspace/ui/components/charts/tooltip"
import {
  Metric,
  MetricChange,
  MetricLabel,
  MetricValue,
} from "@workspace/ui/components/metric"
import { Tip } from "@workspace/ui/components/tooltip"
import { useCompactNumber } from "@workspace/ui/hooks/use-compact-number"
import { cn } from "@workspace/ui/lib/utils"

export type MetricStat = {
  label: React.ReactNode
  /** Fake period-over-period change (%) shown next to the label. */
  change?: number
  value: number
  /** Stable key when the label isn't a plain string. */
  statKey?: string
}

export type MetricsChartLine = {
  dataKey: string
  stroke: string
}

export type MetricsChartTooltipRow = {
  label: string
  value: number
  color: string
}

/** The line chart inside the metrics band - one shared shape so the band
 *  geometry (heights, margins, grid shimmer) never drifts between pages.
 *  Per-page variation is data only: the series, the lines and the tooltip
 *  rows. Data arrives via suspense before this renders, so the chart is
 *  always ready. */
export function MetricsLineChart({
  data,
  lines,
  tooltipRows,
}: {
  data: Record<string, unknown>[]
  lines: MetricsChartLine[]
  tooltipRows?: (point: Record<string, unknown>) => MetricsChartTooltipRow[]
}) {
  return (
    <LineChart
      className="max-h-80 md:aspect-3/1!"
      data={data}
      margin={{ top: 16, right: 32, bottom: 40, left: 32 }}
      style={{ maxHeight: 320 }}
      yDomainTween={false}
    >
      <Grid
        horizontal
        loadingStroke="color-mix(in oklch, var(--chart-grid) 50%, transparent)"
        shimmer
        shimmerSync
        stroke="var(--chart-grid)"
      />
      {lines.map((line) => (
        <Line
          key={line.dataKey}
          dataKey={line.dataKey}
          stroke={line.stroke}
          strokeWidth={2}
        />
      ))}
      {tooltipRows ? <ChartTooltip rows={tooltipRows} /> : <ChartTooltip />}
    </LineChart>
  )
}

/* Decorative block bars (interfaces.dev stat-card anatomy): 7 columns of
   stacked ticks with ONE fully-lit "active" column, the rest at 25%. Static
   - no animation. The shape and the active column derive deterministically
   from the stat's key/label, so every card gets a different but stable
   pattern (SSR and client agree; re-renders don't reshuffle). */
export function MetricBars({
  seed,
  className,
}: {
  /** Stable string (stat key or label) the pattern is derived from. */
  seed: string
  className?: string
}) {
  // FNV-1a-ish hash: tiny, stable across server/client, no deps.
  let hash = 2166136261
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  // Mulberry32 step: stretch the hash into enough entropy for 8 numbers.
  const rand = (n: number) => {
    hash = Math.imul(hash ^ (hash >>> 15), 2246822519)
    hash = Math.imul(hash ^ (hash >>> 13), 3266489917)
    return (((hash ^ (hash >>> 16)) >>> 0) / 4294967296) * n
  }
  const active = Math.floor(rand(7))
  // Bars grow up from the bottom edge, so tick count IS the clearance from
  // the label row: 2–3 ticks (18px max) leaves ~8px under «Up by …%» in the
  // standard cell; the active column reads via full color, not height.
  const heights = Array.from({ length: 7 }, () => 2 + Math.floor(rand(2)))
  heights[active] = Math.max(heights[active]!, 3)

  return (
    <div aria-hidden="true" className={cn("flex items-end gap-1", className)}>
      {heights.map((count, column) => (
        <span key={column} className="flex flex-col-reverse gap-0.25">
          {Array.from({ length: count }, (_, tick) => (
            <span
              key={tick}
              className={cn(
                "h-1.5 w-1.25",
                column === active ? "bg-chart-2" : "bg-chart-2/25"
              )}
            />
          ))}
        </span>
      ))}
    </div>
  )
}

/** KPI value: rounded compact units (`۶ میلیارد`) with the exact digits
    in a hover tooltip whenever anything was actually compacted. */
function CompactMetricValue({ value }: { value: number }) {
  const { text, full, compacted } = useCompactNumber(value)
  if (!compacted) return <>{text}</>
  return (
    <Tip label={full} side="bottom">
      <span>{text}</span>
    </Tip>
  )
}

/** One stat row: overlay column separators + the metric cells. */
export function MetricStatGrid({
  stats,
  caption,
}: {
  stats: MetricStat[]
  caption?: string
}) {
  return (
    <div className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 grid grid-cols-2 md:grid-cols-4"
      >
        <div className="border-e border-border" />
        <div className="border-e border-border max-md:hidden" />
        <div className="border-e border-border max-md:hidden" />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-border md:hidden"
      />
      <dl className="grid grid-cols-2 md:grid-cols-4">
        {stats.map((stat) => (
          <Metric
            key={
              stat.statKey ??
              (typeof stat.label === "string" ? stat.label : undefined)
            }
            className="relative"
          >
            <MetricLabel>
              {stat.label}
              {stat.change !== undefined && (
                <MetricChange value={stat.change} />
              )}
            </MetricLabel>
            <MetricValue>
              <CompactMetricValue value={stat.value} />
            </MetricValue>
            {caption && (
              <span className="mt-1 block text-xs text-muted-foreground">
                {caption}
              </span>
            )}
            {/* Inside the cell (absolute, so it can't stretch the row):
                top-10 clears the label row below «Up by …%», the insets
                match the cell's own p-4 padding. justify-end parks the
                bars at the inline-end edge, mirroring in RTL. Hidden on
                phones, where the numbers crowd the decoration. */}
            <MetricBars
              seed={
                stat.statKey ??
                (typeof stat.label === "string" ? stat.label : "stat")
              }
              className="absolute inset-x-4 top-13 bottom-4 justify-end max-sm:hidden"
            />
          </Metric>
        ))}
      </dl>
    </div>
  )
}

/** Full-bleed metrics band: stat grid over a chart area. */
export function MetricsCard({
  stats,
  statsSlot,
  chartClassName,
  divider = true,
  children,
}: {
  stats: MetricStat[]
  /** Replaces the stat grid while data is loading (same geometry expected). */
  statsSlot?: React.ReactNode
  chartClassName?: string
  /** Separator line between the stat grid and the chart. Defaults to on. */
  divider?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="max-w-screen overflow-x-clip">
      <div className="container mx-auto px-4">
        <div>
          <div>
            {statsSlot ?? <MetricStatGrid stats={stats} />}
            <div
              className={cn(
                "max-h-[320px] overflow-hidden",
                divider && "border-t border-border",
                chartClassName
              )}
            >
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
