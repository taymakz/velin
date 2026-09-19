"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { analyticsService } from "@/services/analytics.service"
import { ScrollFadeBox } from "@/components/scroll-fade-box"
import { queryStaleTimes } from "@/lib/query-config"

import { BarChart } from "@workspace/ui/components/charts/bar-chart"
import { Bar } from "@workspace/ui/components/charts/bar"
import { BarXAxis } from "@workspace/ui/components/charts/bar-x-axis"
import { Grid } from "@workspace/ui/components/charts/grid"
import {
  Legend,
  LegendItem,
  LegendLabel,
  LegendMarker,
  LegendValue,
  type LegendItemData,
} from "@workspace/ui/components/charts/legend"
import { Line, LineChart } from "@workspace/ui/components/charts/line-chart"
import { Ring } from "@workspace/ui/components/charts/ring"
import { RingCenter } from "@workspace/ui/components/charts/ring-center"
import { RingChart } from "@workspace/ui/components/charts/ring-chart"
import type { RingData } from "@workspace/ui/components/charts/ring-context"
import { ChartTooltip } from "@workspace/ui/components/charts/tooltip"
import { XAxis } from "@workspace/ui/components/charts/x-axis"
import { KpiGrid } from "@workspace/ui/components/kpi-grid"
import {
  BanknoteIcon,
  EyeIcon,
  PercentIcon,
  ShoppingBagIcon,
} from "lucide-react"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { toFaNumber } from "@workspace/ui/lib/format"

import {
  utmSourceColors,
  utmSourceLabels,
  type DailyTotals,
  type TrafficRow,
  type UtmSource,
} from "../_data/analytics"

import { KpiStatCard } from "../../_components/kpi-stat-card"

function toFaPercent(value: number) {
  return `${toFaNumber(Math.round(value * 1000) / 10)}٪`
}

/* Row-taking mirrors of the module aggregations in ../_data/analytics -
   same output, but computed from the rows the query fetched. */
function dailyTotalsFrom(
  rows: TrafficRow[],
  source: UtmSource | "all"
): DailyTotals[] {
  const byDay = new Map<string, DailyTotals>()
  for (const row of rows) {
    if (source !== "all" && row.source !== source) continue
    let day = byDay.get(row.dateKey)
    if (!day) {
      day = {
        dateKey: row.dateKey,
        date: row.date,
        visitors: 0,
        orders: 0,
        revenue: 0,
      }
      byDay.set(row.dateKey, day)
    }
    day.visitors += row.visitors
    day.orders += row.orders
    day.revenue += row.revenue
  }
  return [...byDay.values()]
}

function sourceTotalsFrom(rows: TrafficRow[]) {
  return (Object.keys(utmSourceLabels) as UtmSource[]).map((source) => {
    const sourceRows = rows.filter((r) => r.source === source)
    return {
      source,
      label: utmSourceLabels[source],
      visitors: sourceRows.reduce((s, r) => s + r.visitors, 0),
      orders: sourceRows.reduce((s, r) => s + r.orders, 0),
      revenue: sourceRows.reduce((s, r) => s + r.revenue, 0),
    }
  })
}

type RangeKey = "days-30" | "days-90"

const RANGES: { value: RangeKey; label: string; days: number }[] = [
  { value: "days-30", label: "30 روز اخیر", days: 30 },
  { value: "days-90", label: "90 روز اخیر", days: 90 },
]

function ChartCard({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    // h-fit on mobile so stacked content (e.g. the sources ring + legend
    // in column mode) is never clipped; fixed height from sm up.
    <div className="flex h-fit min-w-0 flex-col overflow-hidden rounded-xl bg-card shadow-xs sm:h-72">
      <div className="flex items-baseline justify-between gap-2 px-4 pt-4">
        <span className="text-sm font-medium">{title}</span>
        {hint ? (
          <span className="text-xss text-muted-foreground">{hint}</span>
        ) : null}
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  )
}

const PRIMARY_COLOR = "oklch(0.6 0.15 145)"

export function AnalyticsView() {
  const [range, setRange] = React.useState<RangeKey>("days-30")
  const [source, setSource] = React.useState<UtmSource | "all">("all")

  // With useSuspenseQuery the (app) layout boundary holds the previous page
  // until the traffic rows land, so `rows` is always defined below.
  const { data: rows } = useSuspenseQuery({
    queryKey: ["analytics", "list"],
    queryFn: () => analyticsService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const days = RANGES.find((r) => r.value === range)?.days ?? 30
  const daily = React.useMemo(
    () =>
      dailyTotalsFrom(rows, source)
        .slice(-days)
        .map((d) => ({ ...d, date: new Date(d.dateKey) })),
    [rows, source, days]
  )
  const totals = React.useMemo(() => sourceTotalsFrom(rows), [rows])

  const filteredTotals = React.useMemo(() => {
    const sum = daily.reduce(
      (acc, d) => ({
        visitors: acc.visitors + d.visitors,
        orders: acc.orders + d.orders,
        revenue: acc.revenue + d.revenue,
      }),
      { visitors: 0, orders: 0, revenue: 0 }
    )
    return {
      ...sum,
      conversion: sum.orders / Math.max(sum.visitors, 1),
    }
  }, [daily])

  const ringData = React.useMemo<RingData[]>(() => {
    const total = totals.reduce((s, t) => s + t.visitors, 0)
    return totals.map((t) => ({
      label: t.label,
      value: t.visitors,
      maxValue: total,
      color: utmSourceColors[t.source],
    }))
  }, [totals])

  const barData = React.useMemo(
    () =>
      totals.map((t) => ({
        ...t,
        color: utmSourceColors[t.source],
      })),
    [totals]
  )

  const legendItems = React.useMemo<LegendItemData[]>(
    () =>
      ringData.map((d) => ({
        label: d.label,
        value: d.value,
        maxValue: d.maxValue,
        color: d.color ?? "var(--chart-1)",
      })),
    [ringData]
  )

  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null)

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Range + UTM source filters */}
      <div className="flex flex-wrap items-center gap-3">
        <Tabs
          value={range}
          onValueChange={(v) => setRange(v as RangeKey)}
          variant="ghost"
          className="max-w-full min-w-0"
        >
          <ScrollFadeBox>
            <TabsList aria-label="بازه زمانی">
              {RANGES.map((r) => (
                <TabsTrigger key={r.value} value={r.value}>
                  {r.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </ScrollFadeBox>
        </Tabs>
        <Tabs
          value={source}
          onValueChange={(v) => setSource(v as UtmSource | "all")}
          variant="ghost"
          className="max-w-full min-w-0"
        >
          <ScrollFadeBox>
            <TabsList aria-label="منبع UTM">
              <TabsTrigger value="all">همه منابع</TabsTrigger>
              {(Object.keys(utmSourceLabels) as UtmSource[]).map((s) => (
                <TabsTrigger key={s} value={s}>
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full"
                    style={{ backgroundColor: utmSourceColors[s] }}
                  />
                  {utmSourceLabels[s]}
                </TabsTrigger>
              ))}
            </TabsList>
          </ScrollFadeBox>
        </Tabs>
      </div>

      <KpiGrid variant="charts">
        {[
          {
            label: "بازدید کل",
            hint: "بازدید یکتا در بازه انتخابی",
            value: toFaNumber(filteredTotals.visitors),
            dot: "bg-sky-500",
            icon: <EyeIcon aria-hidden="true" />,
          },
          {
            label: "سفارش‌ها",
            hint: "سفارش‌های ثبت‌شده در بازه",
            value: toFaNumber(filteredTotals.orders),
            dot: "bg-emerald-500",
            icon: <ShoppingBagIcon aria-hidden="true" />,
          },
          {
            label: "نرخ تبدیل",
            hint: "سفارش به ازای هر بازدید",
            value: toFaPercent(filteredTotals.conversion),
            dot: "bg-amber-500",
            icon: <PercentIcon aria-hidden="true" />,
          },
          {
            label: "درآمد سفارش‌ها",
            hint:
              source === "all"
                ? "جمع درآمد همه منابع"
                : `فقط منبع ${utmSourceLabels[source]}`,
            value: (
              <span className="inline-flex items-baseline gap-1">
                {toFaNumber(filteredTotals.revenue)}
                <TomanIcon className="size-4 text-muted-foreground" />
              </span>
            ),
            dot: "bg-violet-500",
            icon: <BanknoteIcon aria-hidden="true" />,
          },
        ].map((card) => (
          <KpiStatCard
            key={card.label}
            label={card.label}
            value={card.value}
            hint={card.hint}
            dot={card.dot}
            icon={card.icon}
          />
        ))}
      </KpiGrid>

      <ChartCard
        title="روند بازدید روزانه"
        hint={
          source === "all" ? "همه منابع" : `منبع: ${utmSourceLabels[source]}`
        }
      >
        <div className="flex h-full min-h-0 w-full flex-col p-4 pt-2">
          <div className="h-48 w-full shrink-0 sm:h-56">
            <LineChart
              className="h-full w-full"
              data={daily as unknown as Record<string, unknown>[]}
              margin={{ top: 16, right: 32, bottom: 40, left: 32 }}
              style={{ aspectRatio: "auto" }}
              yDomainTween={false}
            >
              <Grid horizontal stroke="var(--chart-grid)" />
              <XAxis />
              <Line dataKey="visitors" stroke={PRIMARY_COLOR} strokeWidth={2} />
              <ChartTooltip
                rows={(point) => [
                  {
                    label: "بازدید",
                    value: point.visitors as number,
                    color: PRIMARY_COLOR,
                  },
                ]}
              />
            </LineChart>
          </div>
        </div>
      </ChartCard>

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="سفارش‌ها به تفکیک منبع" hint="جمع کل بازه">
          <div className="flex h-full min-h-0 w-full flex-col p-4 pt-2">
            <div className="h-48 w-full shrink-0 sm:h-56">
              <BarChart
                className="h-full w-full"
                data={barData as unknown as Record<string, unknown>[]}
                margin={{ top: 16, right: 16, bottom: 40, left: 16 }}
                xDataKey="label"
                aspectRatio="auto"
              >
                <Grid horizontal stroke="var(--chart-grid)" />
                <Bar dataKey="orders" colorDataKey="color" />
                <BarXAxis />
                <ChartTooltip
                  rows={(point) => [
                    {
                      label: "سفارش‌ها",
                      value: point.orders as number,
                      color:
                        typeof point.color === "string"
                          ? point.color
                          : "var(--chart-line-primary)",
                    },
                  ]}
                />
              </BarChart>
            </div>
          </div>
        </ChartCard>

        <ChartCard title="سهم منابع از بازدید" hint="کل بازه 90 روزه">
          {/* Stacked on small screens, side-by-side on desktop. */}
          <div className="flex h-full min-h-0 w-full flex-col items-center justify-center gap-5 overflow-hidden p-4 pt-2 sm:flex-row">
            <RingChart
              data={ringData}
              hoveredIndex={hoveredIndex}
              onHoverChange={setHoveredIndex}
              size={210}
            >
              {ringData.map((item, index) => (
                <Ring color={item.color} index={index} key={item.label} />
              ))}
              <RingCenter defaultLabel="بازدید کل" />
            </RingChart>

            <Legend
              className="min-w-0 flex-1 gap-1.5"
              hoveredIndex={hoveredIndex}
              items={legendItems}
              onHoverChange={setHoveredIndex}
            >
              <LegendItem className="flex items-center gap-2 py-0">
                <LegendMarker className="size-2" />
                <LegendLabel className="flex-1 text-xs" />
                <LegendValue
                  className="text-xs"
                  showPercentage
                  formatPercentage={(p) => `${toFaNumber(Math.round(p))}٪`}
                />
              </LegendItem>
            </Legend>
          </div>
        </ChartCard>
      </div>
    </div>
  )
}
