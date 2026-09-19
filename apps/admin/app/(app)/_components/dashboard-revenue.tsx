"use client"

import { useSuspenseQuery } from "@tanstack/react-query"

import { AreaChart } from "@workspace/ui/components/charts/area-chart"
import { Area } from "@workspace/ui/components/charts/area"
import { Grid } from "@workspace/ui/components/charts/grid"
import { XAxis } from "@workspace/ui/components/charts/x-axis"
import { ChartTooltip } from "@workspace/ui/components/charts/tooltip"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { toFaNumber } from "@workspace/ui/lib/format"

import { queryStaleTimes } from "@/lib/query-config"
import { dashboardService } from "@/services/dashboard.service"

import { DashboardSectionError } from "./dashboard-section-error"
import { SectionErrorBoundary } from "./section-error-boundary"

const numberFormatter = new Intl.NumberFormat("fa-IR")

/** Row 2 (9 cols): weekly revenue vs the period-mean target line. */
export function DashboardRevenue() {
  return (
    <SectionErrorBoundary
      fallback={<DashboardSectionError label="روند درآمد" />}
    >
      <DashboardRevenueContent />
    </SectionErrorBoundary>
  )
}

function DashboardRevenueContent() {
  const { data } = useSuspenseQuery({
    queryKey: ["dashboard", "revenue"],
    queryFn: () => dashboardService.revenue(),
    staleTime: queryStaleTimes.realtime,
  })

  const points = data.points
  const latest = data.latest
  const delta = data.delta
  const up = (delta ?? 0) >= 0

  return (
    // Shell-less: the page wraps chart + attention in one divided card.
    <section
      aria-label="درآمد هفتگی"
      className="flex h-full min-h-0 flex-col p-4"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-xs text-muted-foreground">درآمد هفتگی</span>
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="inline-flex items-center gap-1 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
              {numberFormatter.format(latest)}
              <TomanIcon className="size-5 text-muted-foreground" />
            </span>
            {delta !== null ? (
              <span
                className={`text-sm font-medium tabular-nums ${
                  up ? "text-emerald-500" : "text-destructive"
                }`}
              >
                {up ? "+" : "−"}
                {toFaNumber(Math.round(Math.abs(delta) * 10) / 10)}٪ نسبت به هدف
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5 pt-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <svg
              className="text-foreground"
              width="18"
              height="2"
              viewBox="0 0 18 2"
              aria-hidden="true"
            >
              <line
                x1="0"
                y1="1"
                x2="18"
                y2="1"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
            واقعی
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <svg width="18" height="2" viewBox="0 0 18 2" aria-hidden="true">
              <line
                x1="0"
                y1="1"
                x2="18"
                y2="1"
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
            </svg>
            هدف
          </div>
        </div>
      </div>

      <div className="mt-4 h-64 w-full shrink-0 sm:h-72">
        <AreaChart
          data={points}
          xDataKey="date"
          yDomainTween
          className="h-full w-full"
          style={{ aspectRatio: "auto" }}
        >
          <Grid horizontal stroke="var(--chart-grid)" />
          <XAxis />
          <ChartTooltip
            rows={(point) => [
              {
                label: "واقعی",
                value: point.actual as number,
                color: "var(--foreground)",
              },
              {
                label: "هدف",
                value: point.target as number,
                color:
                  "color-mix(in oklch, var(--foreground) 55%, transparent)",
              },
            ]}
          />
          <Area
            dataKey="actual"
            fadeEdges
            fill="var(--foreground)"
            fillOpacity={0.15}
            stroke="color-mix(in oklch, var(--foreground) 45%, transparent)"
            strokeWidth={2}
          />
          {/* Target: dashed on top - use muted grey so it stands out from the white actual line */}
          <Area
            dataKey="target"
            fill="var(--foreground)"
            fillOpacity={0}
            stroke="var(--muted-foreground)"
            strokeWidth={0.3}
            dashFromIndex={0}
            dashArray="8 6"
          />
        </AreaChart>
      </div>
    </section>
  )
}
