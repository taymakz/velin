// Mock analytics dataset for the تحلیل و بازدید section - seeded PRNG so
// every reload renders the same series (no hydration drift). Traffic is
// generated per UTM source per day so the source filter can re-aggregate
// deterministically on the client.

const FA_DAY_FORMATTER = new Intl.DateTimeFormat("fa-IR", {
  month: "short",
  day: "numeric",
})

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

export type UtmSource =
  "direct" | "google" | "instagram" | "telegram" | "email" | "referral"

export const utmSourceLabels: Record<UtmSource, string> = {
  direct: "ورود مستقیم",
  google: "گوگل",
  instagram: "اینستاگرام",
  telegram: "تلگرام",
  email: "ایمیل",
  referral: "معرفی (رفرال)",
}

export const utmSourceColors: Record<UtmSource, string> = {
  direct: "#64748b",
  google: "#3b82f6",
  instagram: "#d946ef",
  telegram: "#06b6d4",
  email: "#f59e0b",
  referral: "#10b981",
}

export type TrafficRow = {
  date: string
  dateKey: string
  source: UtmSource
  visitors: number
  orders: number
  /** Order revenue (Toman). */
  revenue: number
}

const DAYS = 90
const DAY_MS = 24 * 3600_000

function generateTraffic(): TrafficRow[] {
  const rows: TrafficRow[] = []
  const sources = Object.keys(utmSourceLabels) as UtmSource[]
  // Per-source share of traffic and conversion quality, fixed per source.
  const share: Record<UtmSource, number> = {
    direct: 0.24,
    google: 0.3,
    instagram: 0.2,
    telegram: 0.12,
    email: 0.06,
    referral: 0.08,
  }
  const conversion: Record<UtmSource, number> = {
    direct: 0.05,
    google: 0.04,
    instagram: 0.025,
    telegram: 0.035,
    email: 0.06,
    referral: 0.045,
  }
  const start = Date.now() - (DAYS - 1) * DAY_MS
  for (let d = 0; d < DAYS; d++) {
    const ts = start + d * DAY_MS
    const date = new Date(ts)
    const dateKey = date.toISOString().slice(0, 10)
    // Weekend (Persian weekend = Friday) sees a traffic bump.
    const weekday = date.getDay()
    const weekendFactor = weekday === 5 ? 1.18 : weekday === 4 ? 1.08 : 1
    // Slow overall growth trend across the 90 days.
    const trend = 0.85 + (d / DAYS) * 0.35
    for (const source of sources) {
      const rand = mulberry32(
        (d + 1) * 977 + source.charCodeAt(0) * 31 + source.length
      )
      const base = 4200 * share[source] * weekendFactor * trend
      const visitors = Math.round(base * (0.82 + rand() * 0.36))
      const orders = Math.round(
        visitors * conversion[source] * (0.8 + rand() * 0.4)
      )
      const revenue =
        orders * Math.round((450_000 + rand() * 900_000) / 1000) * 1000
      rows.push({
        dateKey,
        date: FA_DAY_FORMATTER.format(date),
        source,
        visitors,
        orders,
        revenue,
      })
    }
  }
  return rows
}

export const trafficRows = generateTraffic()

export type DailyTotals = {
  dateKey: string
  date: string
  visitors: number
  orders: number
  revenue: number
}

/** Aggregate traffic rows per day, optionally filtered by UTM source. */
export function dailyTotals(source: UtmSource | "all"): DailyTotals[] {
  const byDay = new Map<string, DailyTotals>()
  for (const row of trafficRows) {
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

/** Per-source totals across the whole window, for the donut + tabs badges. */
export function sourceTotals() {
  return (Object.keys(utmSourceLabels) as UtmSource[]).map((source) => {
    const rows = trafficRows.filter((r) => r.source === source)
    return {
      source,
      label: utmSourceLabels[source],
      visitors: rows.reduce((s, r) => s + r.visitors, 0),
      orders: rows.reduce((s, r) => s + r.orders, 0),
      revenue: rows.reduce((s, r) => s + r.revenue, 0),
    }
  })
}
