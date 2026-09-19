"use client"

import * as React from "react"
import Link from "next/link"
import {
  BanknoteIcon,
  EyeIcon,
  ShoppingCartIcon,
  ShoppingBagIcon,
} from "lucide-react"

import { Gauge } from "@workspace/ui/components/charts/gauge"
import { AreaChart } from "@workspace/ui/components/charts/area-chart"
import { Area } from "@workspace/ui/components/charts/area"
import { ChartBrush } from "@workspace/ui/components/charts/chart-brush"
import { ChartBrushLayout } from "@workspace/ui/components/charts/chart-brush-layout"
import { RadarChart } from "@workspace/ui/components/charts/radar-chart"
import { RadarArea } from "@workspace/ui/components/charts/radar-area"
import { RadarAxis } from "@workspace/ui/components/charts/radar-axis"
import { RadarGrid } from "@workspace/ui/components/charts/radar-grid"
import { RadarLabels } from "@workspace/ui/components/charts/radar-labels"
import Grid from "@workspace/ui/components/charts/grid"
import { ChartTooltip } from "@workspace/ui/components/charts/tooltip"
import { XAxis } from "@workspace/ui/components/charts/x-axis"
import { YAxis } from "@workspace/ui/components/charts/y-axis"
import { KpiGrid } from "@workspace/ui/components/kpi-grid"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"
import { ScrollFadeBox } from "@/components/scroll-fade-box"

import {
  categoryColors,
  categoryRadarData,
  productCartAdds,
  productCategoryTotals,
  productDailyTotals,
  productRangeTotals,
  PRODUCT_ANALYTICS_RANGES,
  PRODUCT_RADAR_METRICS,
  topProducts,
  type ProductAnalyticsRange,
  type ProductDailyPoint,
} from "../_data/product-analytics"
import { useEditableProductList } from "../../_data/product-store"
import {
  PRODUCT_CATEGORIES,
  productStatusDotClass,
  type Product,
} from "../../_data/products"

import { KpiStatCard } from "../../../_components/kpi-stat-card"

/** One daily row as the brush chart consumes it - a real Date for the time axis. */
type RevenuePoint = Omit<ProductDailyPoint, "date"> & { date: Date }

/**
 * Daily revenue with a brush strip under it: drag the strip to zoom the main
 * chart into a range, and the y-scale tweens along.
 */
function RevenueBrushCard({ data }: { data: RevenuePoint[] }) {
  const rows = data as unknown as Record<string, unknown>[]

  return (
    <ChartCard
      hint="برای بزرگ‌نمایی بازه، نوار پایین را بکشید"
      title="روند درآمد روزانه"
    >
      <div className="h-72 w-full p-4 pt-2">
        <ChartBrushLayout
          brushStrip={(layout) => (
            <AreaChart
              animationDuration={0}
              aspectRatio="auto"
              className="h-full w-full"
              data={rows}
              margin={{ top: 4, right: 16, bottom: 4, left: 64 }}
              xDataKey="date"
            >
              <Area animate={false} dataKey="revenue" fillOpacity={0.15} />
              <ChartBrush
                initialSelection={layout.brushSelection ?? undefined}
                onSelectionChange={layout.onBrushSelectionChange}
              />
            </AreaChart>
          )}
          className="h-full"
          data={rows}
          enabled
          height={56}
        >
          {(layout) => (
            <AreaChart
              aspectRatio="auto"
              className="h-full w-full"
              data={rows}
              margin={{ top: 12, right: 16, bottom: 32, left: 64 }}
              tweenYDomainOnXDomainChange
              xDataKey="date"
              xDomain={layout.xDomain}
              xDomainSlotCount={layout.xDomainSlotCount}
              yDomainTween
            >
              <Grid horizontal stroke="var(--chart-grid)" />
              <Area
                dataKey="revenue"
                fill="var(--chart-line-primary)"
                fillOpacity={0.32}
              />
              <YAxis formatValue={compactToman} numTicks={4} />
              <XAxis numTicks={6} />
              <ChartTooltip
                showCrosshair={false}
                rows={(point) => [
                  {
                    label: "درآمد (تومان)",
                    value: point.revenue as number,
                    color: "var(--chart-line-primary)",
                  },
                  {
                    label: "فروش",
                    value: point.orders as number,
                    color: "#10b981",
                  },
                  {
                    label: "افزودن به سبد",
                    value: point.carts as number,
                    color: "#f59e0b",
                  },
                ]}
              />
            </AreaChart>
          )}
        </ChartBrushLayout>
      </div>
    </ChartCard>
  )
}

/** One chart tile, as the site analytics view renders them. */
function ChartCard({
  title,
  hint,
  className,
  children,
}: {
  title: string
  hint?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "flex min-h-72 min-w-0 flex-col overflow-hidden rounded-xl bg-card shadow-xs",
        className
      )}
    >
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

/** Ranking card: header row + numbered product rows. */
function RankCard({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl bg-card shadow-xs">
      <div className="flex min-w-0 items-baseline gap-2 px-4 pt-4 pb-2">
        <span className="text-sm font-medium">{title}</span>
        {hint ? (
          <span className="text-xss text-muted-foreground">{hint}</span>
        ) : null}
      </div>
      <div className="flex flex-col">{children}</div>
    </div>
  )
}

const RANK_LIMIT = 8

/** Compact toman formatting for chart ticks: ۷۰٫۴ میلیارد. */
function compactToman(value: number): string {
  if (value >= 1_000_000_000) {
    return `${toFaNumber(Math.round(value / 100_000_000) / 10)} میلیارد`
  }
  if (value >= 1_000_000) {
    return `${toFaNumber(Math.round(value / 100_000) / 10)} م`
  }
  if (value >= 1000) {
    return `${toFaNumber(Math.round(value / 1000))} هزار`
  }
  return toFaNumber(value)
}

/** The range strip, with a scroll-aware fade that only dims a cut edge. */
function RangeTabs({
  range,
  onChange,
}: {
  range: ProductAnalyticsRange
  onChange: (range: ProductAnalyticsRange) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Tabs
        value={range}
        onValueChange={(value) => onChange(value as ProductAnalyticsRange)}
        variant="ghost"
        className="max-w-full min-w-0"
      >
        <ScrollFadeBox>
          <TabsList aria-label="بازه زمانی">
            {PRODUCT_ANALYTICS_RANGES.map((entry) => (
              <TabsTrigger key={entry.value} value={entry.value}>
                {entry.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </ScrollFadeBox>
      </Tabs>
    </div>
  )
}

/** The four range totals, as the KPI band renders them. */
function ProductKpiBand({
  totals,
}: {
  totals: ReturnType<typeof productRangeTotals>
}) {
  const cards = [
    {
      label: "بازدید محصول",
      hint: "بازدید صفحات محصول در بازه",
      value: toFaNumber(totals.views),
      dot: "bg-sky-500",
      icon: <EyeIcon aria-hidden="true" />,
    },
    {
      label: "افزودن به سبد",
      hint: "دفعات افزودن محصول به سبد خرید",
      value: toFaNumber(totals.carts),
      dot: "bg-amber-500",
      icon: <ShoppingCartIcon aria-hidden="true" />,
    },
    {
      label: "فروش",
      hint: "تعداد فروش موفق در بازه",
      value: toFaNumber(totals.orders),
      dot: "bg-emerald-500",
      icon: <ShoppingBagIcon aria-hidden="true" />,
    },
    {
      label: "درآمد محصولات",
      hint: "جمع فروش بازه",
      value: (
        <span className="inline-flex items-baseline gap-1">
          {toFaNumber(totals.revenue)}
          <TomanIcon className="size-4 text-muted-foreground" />
        </span>
      ),
      dot: "bg-violet-500",
      icon: <BanknoteIcon aria-hidden="true" />,
    },
  ]

  return (
    <KpiGrid variant="charts">
      {cards.map((card) => (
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
  )
}

/** View-to-purchase conversion, as a notch gauge. */
function ConversionGaugeCard({ conversion }: { conversion: number }) {
  return (
    <ChartCard
      className="xl:col-span-4"
      hint="کل بازه"
      title="نرخ تبدیل بازدید به خرید"
    >
      <div className="flex h-full min-h-0 w-full items-center justify-center p-4 pt-2">
        <Gauge
          value={conversion}
          centerValue={conversion}
          defaultLabel="نرخ تبدیل"
          suffix="٪"
          spacing={30}
          totalNotches={36}
          notchCornerRadius={3}
          inactiveFillOpacity={0.4}
          className="w-full max-w-72"
        />
      </div>
    </ChartCard>
  )
}

/**
 * Each top category's profile across every metric, with a view-count rail
 * beside it that also drives the hover.
 */
function CategoryRadarCard({
  radarData,
  viewsByCategory,
  peakCategoryViews,
}: {
  radarData: ReturnType<typeof categoryRadarData>
  viewsByCategory: Map<string, number>
  peakCategoryViews: number
}) {
  const [hoveredCategory, setHoveredCategory] = React.useState<number | null>(
    null
  )

  return (
    <ChartCard
      className="xl:col-span-8"
      title="مقایسه دسته‌بندی‌ها"
      hint={`${toFaNumber(radarData.length)} دستهٔ پربازدید · هر ضلع یک شاخص`}
    >
      <div className="flex h-full min-h-0 w-full flex-col items-center justify-center gap-4 p-4 pt-2 sm:flex-row sm:gap-6">
        <RadarChart
          className="shrink-0"
          data={radarData}
          hoveredIndex={hoveredCategory}
          metrics={PRODUCT_RADAR_METRICS}
          onHoverChange={setHoveredCategory}
          size={320}
        >
          <RadarGrid showLabels={false} />
          <RadarAxis />
          <RadarLabels />
          {radarData.map((entry, index) => (
            <RadarArea index={index} key={entry.label} />
          ))}
        </RadarChart>
        <ul className="flex w-full min-w-0 flex-col gap-2.5 sm:max-w-sm">
          {radarData.map((entry, index) => {
            const views = viewsByCategory.get(entry.label) ?? 0
            return (
              <li
                className={cn(
                  "flex min-w-0 flex-col gap-1 transition-opacity",
                  hoveredCategory !== null &&
                    hoveredCategory !== index &&
                    "opacity-40"
                )}
                key={entry.label}
                onMouseEnter={() => setHoveredCategory(index)}
                onMouseLeave={() => setHoveredCategory(null)}
              >
                <span className="flex min-w-0 items-center gap-2 text-xs">
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: entry.color }}
                  />
                  <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {toFaNumber(views)}
                  </span>
                </span>
                <span className="h-1 w-full overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full"
                    style={{
                      backgroundColor: entry.color,
                      width: `${Math.round(
                        (views / peakCategoryViews) * 100
                      )}%`,
                    }}
                  />
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </ChartCard>
  )
}

/**
 * Per-category sales as share bars that spread to fill the card - the exact
 * counts the radar above only shows as shape.
 */
function CategorySalesCard({
  byCategory,
  peakCategoryOrders,
}: {
  byCategory: ReturnType<typeof productCategoryTotals>
  peakCategoryOrders: number
}) {
  return (
    <ChartCard
      title="فروش به تفکیک دسته"
      hint="جمع کل بازه"
      className="min-h-0"
    >
      {/* Single column on small screens, two columns on desktop. */}
      <div className="grid h-full min-h-0 grid-cols-1 content-between gap-x-8 gap-y-3 p-4 sm:grid-cols-2 lg:gap-x-12">
        {byCategory.map((entry) => {
          const share =
            peakCategoryOrders > 0
              ? (entry.orders / peakCategoryOrders) * 100
              : 0
          const color = categoryColors[entry.category] ?? "var(--chart-1)"
          return (
            <div className="flex min-w-0 flex-col gap-1.5" key={entry.category}>
              <span className="flex min-w-0 items-baseline gap-2 text-xs">
                <span
                  aria-hidden
                  className="size-2 shrink-0 self-center rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span className="min-w-0 flex-1 truncate">
                  {entry.category}
                </span>
                <span className="shrink-0 font-medium tabular-nums">
                  {toFaNumber(entry.orders)}
                </span>
                <span className="hidden w-9 shrink-0 text-end text-muted-foreground tabular-nums sm:block">
                  {toFaNumber(Math.round(share))}٪
                </span>
              </span>
              <span className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <span
                  className="block h-full rounded-full"
                  style={{ backgroundColor: color, width: `${share}%` }}
                />
              </span>
            </div>
          )
        })}
      </div>
    </ChartCard>
  )
}

/**
 * The three leaderboards. One category filter drives all of them, so it sits
 * on a header row above the cards rather than inside one of them.
 */
function RankingsSection({ products }: { products: Product[] }) {
  const [rankCategory, setRankCategory] = React.useState<string>("all")

  const rankedPool = React.useMemo(
    () =>
      rankCategory === "all"
        ? products
        : products.filter((product) => product.category === rankCategory),
    [products, rankCategory]
  )
  const mostSold = React.useMemo(
    () => topProducts(rankedPool, (product) => product.sales, RANK_LIMIT),
    [rankedPool]
  )
  const mostViewed = React.useMemo(
    () => topProducts(rankedPool, (product) => product.views, RANK_LIMIT),
    [rankedPool]
  )
  const mostCarted = React.useMemo(
    () => topProducts(rankedPool, productCartAdds, RANK_LIMIT),
    [rankedPool]
  )

  const rankings = [
    {
      title: "پرفروش‌ترین محصولات",
      hint: "تعداد فروش",
      rows: mostSold,
      value: (product: Product) => product.sales,
      valueLabel: "فروش",
    },
    {
      title: "پربازدیدترین محصولات",
      hint: "بازدید صفحه محصول",
      rows: mostViewed,
      value: (product: Product) => product.views,
      valueLabel: "بازدید",
    },
    {
      title: "پرسبدترین محصولات",
      hint: "افزودن به سبد خرید",
      rows: mostCarted,
      value: productCartAdds,
      valueLabel: "سبد",
    },
  ]

  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <div className="flex flex-wrap items-center justify-between gap-3 xl:col-span-3">
        <span className="text-sm font-medium">محصولات برتر</span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">دسته‌بندی</span>
          <Select
            value={rankCategory}
            onValueChange={(value) => setRankCategory(value ?? "all")}
          >
            <SelectTrigger className="h-8 w-44 text-xs">
              <SelectValue>
                {rankCategory === "all" ? "همه دسته‌ها" : rankCategory}
              </SelectValue>
            </SelectTrigger>
            <SelectContent alignItemWithTrigger>
              <SelectItem value="all">همه دسته‌ها</SelectItem>
              {PRODUCT_CATEGORIES.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {rankings.map((ranking) => (
        <RankCard hint={ranking.hint} key={ranking.title} title={ranking.title}>
          {ranking.rows.length === 0 ? (
            <p className="border-t px-4 py-4 text-sm text-muted-foreground">
              محصولی در این دسته نیست.
            </p>
          ) : (
            ranking.rows.map((product, index) => (
              <Link
                className="flex items-center gap-3 border-t px-4 py-2.5 transition-colors hover:bg-accent/40"
                href={`/products/${product.id}`}
                key={product.id}
              >
                <span className="w-5 shrink-0 text-center text-xs text-muted-foreground tabular-nums">
                  {toFaNumber(index + 1)}
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element -- seeded catalog images are bare remote paths; the list pages do the same */}
                <img
                  alt=""
                  className="size-9 shrink-0 rounded-md border object-cover"
                  src={product.image}
                />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium">
                    {product.name}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span
                      aria-hidden
                      className={cn(
                        "size-1.5 rounded-full",
                        productStatusDotClass[product.status]
                      )}
                    />
                    موجودی {toFaNumber(product.stock)}
                    <span className="opacity-50">·</span>
                    {ranking.valueLabel} {toFaNumber(ranking.value(product))}
                  </span>
                </div>
              </Link>
            ))
          )}
        </RankCard>
      ))}
    </div>
  )
}

export function ProductAnalyticsView() {
  const [range, setRange] = React.useState<ProductAnalyticsRange>("days-30")
  const products = useEditableProductList()

  const days =
    PRODUCT_ANALYTICS_RANGES.find((entry) => entry.value === range)?.days ?? 30

  // The chart's time axis needs real Date objects, as the site analytics view
  // hands it - the raw rows carry a display string only.
  const daily = React.useMemo<RevenuePoint[]>(
    () =>
      productDailyTotals(days).map((point) => ({
        ...point,
        date: new Date(point.dateKey),
      })),
    [days]
  )
  const totals = React.useMemo(() => productRangeTotals(days), [days])
  const byCategory = React.useMemo(() => productCategoryTotals(days), [days])

  const conversion =
    totals.views > 0
      ? Math.min(100, Math.round((totals.orders / totals.views) * 10000) / 100)
      : 0

  // ── radar over the top categories ─────────────────────────────────────────
  // Every category's profile across the same metrics; values are normalised
  // against the highest category per metric so the axes are comparable.
  const radarData = React.useMemo(
    () => categoryRadarData(byCategory, 6),
    [byCategory]
  )
  // Views per category, for the rail beside the radar: the bar is sized against
  // the top category, mirroring how the radar normalises each metric.
  const viewsByCategory = React.useMemo(
    () =>
      new Map<string, number>(
        byCategory.map((entry) => [entry.category, entry.views])
      ),
    [byCategory]
  )
  const peakCategoryOrders = React.useMemo(
    () => Math.max(...byCategory.map((entry) => entry.orders), 1),
    [byCategory]
  )
  const peakCategoryViews = React.useMemo(
    () =>
      Math.max(
        ...radarData.map((entry) => viewsByCategory.get(entry.label) ?? 0),
        1
      ),
    [radarData, viewsByCategory]
  )

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <RangeTabs range={range} onChange={setRange} />

      <ProductKpiBand totals={totals} />

      {/* Daily revenue, full row. Remounted per range so any brush selection
          resets with it. */}
      <RevenueBrushCard data={daily} key={range} />

      {/* Conversion gauge (4) beside the per-category radar (8) */}
      <div className="grid gap-4 xl:grid-cols-12">
        <ConversionGaugeCard conversion={conversion} />
        <CategoryRadarCard
          radarData={radarData}
          viewsByCategory={viewsByCategory}
          peakCategoryViews={peakCategoryViews}
        />
      </div>

      <CategorySalesCard
        byCategory={byCategory}
        peakCategoryOrders={peakCategoryOrders}
      />

      <RankingsSection products={products} />
    </div>
  )
}
