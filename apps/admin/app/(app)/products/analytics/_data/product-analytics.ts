// Product analytics dataset - seeded the same way as the site analytics
// module (deterministic PRNG, no hydration drift). Daily traffic is generated
// per category so the charts can re-aggregate per range on the client; the
// per-product rankings (فروش/بازدید/سبد) come straight from the live product
// store so edits, deletions and locally created rows are reflected.

import {
  PRODUCT_CATEGORIES,
  productMinPrice,
  type Product,
} from "../../_data/products"

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = seed ^ (seed >>> 15)
    t = Math.imul(t, 1 | t)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Deterministic int from a string - per-product/per-category randomness. */
function hashString(value: string): number {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

const FA_DAY_FORMATTER = new Intl.DateTimeFormat("fa-IR", {
  month: "short",
  day: "numeric",
})

export const PRODUCT_ANALYTICS_RANGES = [
  { value: "days-7", label: "۷ روز اخیر", days: 7 },
  { value: "days-30", label: "۳۰ روز اخیر", days: 30 },
  { value: "days-90", label: "۹۰ روز اخیر", days: 90 },
] as const

export type ProductAnalyticsRange =
  (typeof PRODUCT_ANALYTICS_RANGES)[number]["value"]

/** One stable color per category, across every chart on the page. */
const CATEGORY_PALETTE = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#d946ef",
  "#06b6d4",
  "#8b5cf6",
  "#ef4444",
  "#84cc16",
  "#f97316",
  "#14b8a6",
]

export const categoryColors: Record<string, string> = Object.fromEntries(
  PRODUCT_CATEGORIES.map((category, index) => [
    category,
    CATEGORY_PALETTE[index % CATEGORY_PALETTE.length]!,
  ])
)

// ── daily series ─────────────────────────────────────────────────────────────

const DAYS = 90
const DAY_MS = 24 * 3600_000

type CategoryDailyRow = {
  dateKey: string
  date: string
  category: string
  views: number
  carts: number
  orders: number
  revenue: number
}

/**
 * 90 days of per-category product traffic. The funnel is generated in order -
 * views → cart adds → purchases - so every derived rate is honest (orders are
 * a strict subset of carts, carts of views). Friday gets a weekend bump and
 * the whole window rides a slow growth trend, as the site analytics does.
 */
function generateCategoryDaily(): CategoryDailyRow[] {
  const rows: CategoryDailyRow[] = []
  const start = Date.now() - (DAYS - 1) * DAY_MS
  for (let day = 0; day < DAYS; day += 1) {
    const date = new Date(start + day * DAY_MS)
    const dateKey = date.toISOString().slice(0, 10)
    const label = FA_DAY_FORMATTER.format(date)
    const weekday = date.getDay()
    const weekendFactor = weekday === 5 ? 1.2 : weekday === 4 ? 1.07 : 1
    const trend = 0.85 + (day / DAYS) * 0.35
    for (const category of PRODUCT_CATEGORIES) {
      const rand = mulberry32(hashString(category) + (day + 1) * 733)
      // Fixed per-category traffic weight: electronics shelves draw more
      // eyes than consumables, and the weight never changes day to day.
      const weight = 0.35 + ((hashString(category) % 100) / 100) * 1.3
      const baseViews = 5200 * weight * weekendFactor * trend
      const views = Math.round(baseViews * (0.8 + rand() * 0.4))
      const cartRate = 0.055 + rand() * 0.05
      const carts = Math.round(views * cartRate)
      const orderRate = 0.3 + rand() * 0.25
      const orders = Math.round(carts * orderRate)
      const aov = Math.round((350_000 + rand() * 1_400_000) / 1000) * 1000
      rows.push({
        dateKey,
        date: label,
        category,
        views,
        carts,
        orders,
        revenue: orders * aov,
      })
    }
  }
  return rows
}

const CATEGORY_DAILY = generateCategoryDaily()

export type ProductDailyPoint = {
  dateKey: string
  date: string
  views: number
  carts: number
  orders: number
  revenue: number
}

/** Daily totals across all categories, trimmed to the last `days` days. */
export function productDailyTotals(days: number): ProductDailyPoint[] {
  const window = new Set(
    CATEGORY_DAILY.slice(-PRODUCT_CATEGORIES.length * days).map(
      (row) => row.dateKey
    )
  )
  const byDay = new Map<string, ProductDailyPoint>()
  for (const row of CATEGORY_DAILY) {
    if (!window.has(row.dateKey)) continue
    let point = byDay.get(row.dateKey)
    if (!point) {
      point = {
        dateKey: row.dateKey,
        date: row.date,
        views: 0,
        carts: 0,
        orders: 0,
        revenue: 0,
      }
      byDay.set(row.dateKey, point)
    }
    point.views += row.views
    point.carts += row.carts
    point.orders += row.orders
    point.revenue += row.revenue
  }
  return [...byDay.values()]
}

export type ProductCategoryTotals = ReturnType<
  typeof productCategoryTotals
>[number]

/** Per-category totals over the last `days` days, in seed order. */
export function productCategoryTotals(days: number) {
  const window = new Set(
    CATEGORY_DAILY.slice(-PRODUCT_CATEGORIES.length * days).map(
      (row) => row.dateKey
    )
  )
  return PRODUCT_CATEGORIES.map((category) => {
    const rows = CATEGORY_DAILY.filter(
      (row) => row.category === category && window.has(row.dateKey)
    )
    const sum = (pick: (row: CategoryDailyRow) => number) =>
      rows.reduce((total, row) => total + pick(row), 0)
    return {
      category,
      views: sum((row) => row.views),
      carts: sum((row) => row.carts),
      orders: sum((row) => row.orders),
      revenue: sum((row) => row.revenue),
    }
  })
}

/** Range sums for the KPI band and the funnel. */
export function productRangeTotals(days: number) {
  return productDailyTotals(days).reduce(
    (acc, point) => ({
      views: acc.views + point.views,
      carts: acc.carts + point.carts,
      orders: acc.orders + point.orders,
      revenue: acc.revenue + point.revenue,
    }),
    { views: 0, carts: 0, orders: 0, revenue: 0 }
  )
}

// ── per-product metrics (live store) ────────────────────────────────────────

/**
 * Add-to-cart count for a product. There is no store for it, so it is derived
 * deterministically from the id: a per-product cart rate applied to views,
 * floored at the product's sales (a purchase always passed through a cart).
 * The same product therefore always shows the same number.
 */
export function productCartAdds(product: Product): number {
  const rand = mulberry32(hashString(product.id))
  const rate = 0.05 + rand() * 0.07
  return Math.max(product.sales, Math.round(product.views * rate))
}

/** Gross revenue a product has brought in, at its current lowest price. */
export function productRevenue(product: Product): number {
  return product.sales * productMinPrice(product)
}

/** Top `count` products by `metric`, highest first, zeros dropped. */
export function topProducts(
  list: Product[],
  metric: (product: Product) => number,
  count: number
): Product[] {
  return list
    .filter((product) => metric(product) > 0)
    .slice()
    .sort((a, b) => metric(b) - metric(a))
    .slice(0, count)
}

// ── category radar (multi-metric comparison) ────────────────────────────

/**
 * The radar's axes: every category is measured on the same set of product
 * metrics, so a polygon reads as that category's profile - traffic-heavy but
 * low-converting, expensive-per-order, and so on.
 */
export const PRODUCT_RADAR_METRICS: { key: string; label: string }[] = [
  { key: "views", label: "بازدید" },
  { key: "carts", label: "سبد خرید" },
  { key: "orders", label: "خرید" },
  { key: "revenue", label: "درآمد" },
  { key: "conversion", label: "نرخ تبدیل" },
  { key: "averageOrder", label: "میانگین سفارش" },
]

type RadarRawMetrics = Record<string, number>

/**
 * Per-category metric profile, normalised 0–100 against the highest value of
 * each metric so one polygon's spikes are comparable across axes (views and
 * tomans live on wildly different scales). Categories come back ordered by
 * views, capped at `limit`, and carry their stable palette color.
 */
export function categoryRadarData(
  rows: ProductCategoryTotals[],
  limit = 6
): { label: string; color: string; values: Record<string, number> }[] {
  const raw = rows.map((row) => {
    const metrics: RadarRawMetrics = {
      views: row.views,
      carts: row.carts,
      orders: row.orders,
      revenue: row.revenue,
      conversion: row.views > 0 ? (row.orders / row.views) * 100 : 0,
      averageOrder: row.orders > 0 ? row.revenue / row.orders : 0,
    }
    return { category: row.category, metrics }
  })

  const maxima: RadarRawMetrics = {}
  for (const entry of raw) {
    for (const [key, value] of Object.entries(entry.metrics)) {
      maxima[key] = Math.max(maxima[key] ?? 0, value)
    }
  }

  return raw
    .slice()
    .sort((a, b) => b.metrics.views! - a.metrics.views!)
    .slice(0, limit)
    .map((entry) => ({
      label: entry.category,
      color: categoryColors[entry.category] ?? "var(--chart-1)",
      values: Object.fromEntries(
        Object.entries(entry.metrics).map(([key, value]) => [
          key,
          maxima[key] ? Math.round((value / maxima[key]!) * 100) : 0,
        ])
      ),
    }))
}
