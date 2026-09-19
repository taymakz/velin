// Dashboard summaries derived from the same mock modules as the domain
// pages - deterministic, so every reload shows the same numbers. Swap for
// per-domain API services (services/*.service.ts) in production.
//
// These are the queries the mock backend exposes at /admin/dashboard/* (see
// lib/mock/server.ts) and that the page fetches through dashboardService, so
// the numbers here are the single source the grid, the chart and the domain
// pages all read.

import { formatDate } from "@workspace/ui/lib/persian-date"

import { orders, type Order, type OrderStage } from "../orders/_data/orders"
import { users, type User } from "../users/_data/users"
import {
  bankCards,
  paymentRequests,
  transactions,
  withdrawals,
} from "../finance/_data/finance"

const DAY = 24 * 3600_000

export type DashboardKpi = {
  key: string
  label: string
  value: number
  /** Percent change vs the previous 30-day window (null when undefined). */
  delta: number | null
  /** True when "down" is good (returns) - flips the delta coloring. */
  invertDelta?: boolean
  format: "toman" | "number"
}

function inWindow(date: Date, from: number, to: number) {
  const time = date.getTime()
  return time >= from && time < to
}

function deltaPercent(current: number, previous: number): number | null {
  if (previous <= 0) return current > 0 ? 100 : null
  return ((current - previous) / previous) * 100
}

export function getDashboardKpis(
  now = Date.now(),
  periodDays = 30
): DashboardKpi[] {
  const currentFrom = now - periodDays * DAY
  const previousFrom = now - 2 * periodDays * DAY
  const periodLabel = periodDays === 1 ? "امروز" : `${periodDays} روز اخیر`

  const billable = orders.filter((o) => o.stage !== "cancelled")
  const currentOrders = billable.filter((o) =>
    inWindow(o.createdAt, currentFrom, now)
  )
  const previousOrders = billable.filter((o) =>
    inWindow(o.createdAt, previousFrom, currentFrom)
  )
  const revenue = (list: typeof billable) =>
    list.reduce((sum, o) => sum + o.total, 0)

  const currentJoins = users.filter((u) =>
    inWindow(u.createdAt, currentFrom, now)
  )
  const previousJoins = users.filter((u) =>
    inWindow(u.createdAt, previousFrom, currentFrom)
  )

  const currentReturns = orders.filter(
    (o) => o.stage === "returned" && inWindow(o.createdAt, currentFrom, now)
  )
  const previousReturns = orders.filter(
    (o) =>
      o.stage === "returned" && inWindow(o.createdAt, previousFrom, currentFrom)
  )

  return [
    {
      key: "revenue",
      label: `درآمد ${periodLabel}`,
      value: revenue(currentOrders),
      delta: deltaPercent(revenue(currentOrders), revenue(previousOrders)),
      format: "toman",
    },
    {
      key: "orders",
      label: `سفارش‌های ${periodLabel}`,
      value: currentOrders.length,
      delta: deltaPercent(currentOrders.length, previousOrders.length),
      format: "number",
    },
    {
      key: "users",
      label: "کاربران جدید",
      value: currentJoins.length,
      delta: deltaPercent(currentJoins.length, previousJoins.length),
      format: "number",
    },
    {
      key: "returns",
      label: `مرجوعی ${periodLabel}`,
      value: currentReturns.length,
      delta: deltaPercent(currentReturns.length, previousReturns.length),
      invertDelta: true,
      format: "number",
    },
  ]
}

export type AttentionItem = {
  key: string
  label: string
  count: number
  href: string
}

/** Every queue with pending work: tickets, in-flight orders, unverified
    bank cards, unsettled withdrawals and payment requests. */
export function getAttentionItems(): AttentionItem[] {
  return [
    {
      key: "tickets",
      label: "تیکت‌های باز",
      count: users.reduce((sum, u) => sum + u.openTickets, 0),
      href: "/users",
    },
    {
      key: "orders",
      label: "سفارش‌های در جریان",
      count: orders.filter(
        (o) =>
          o.stage === "ordered" || o.stage === "packed" || o.stage === "shipped"
      ).length,
      href: "/orders",
    },
    {
      key: "cards",
      label: "کارت‌های در انتظار تأیید",
      count: bankCards.filter((c) => c.status === "pending").length,
      href: "/finance/cards",
    },
    {
      key: "withdrawals",
      label: "برداشت‌های در انتظار",
      count: withdrawals.filter(
        (w) => w.status === "pending" || w.status === "processing"
      ).length,
      href: "/finance/withdrawals",
    },
    {
      key: "payments",
      label: "درخواست‌های پرداخت در انتظار",
      count: paymentRequests.filter((p) => p.status === "pending").length,
      href: "/finance/payment-requests",
    },
    {
      key: "failed",
      label: "تراکنش‌های ناموفق",
      count: transactions.filter((t) => t.status === "failed").length,
      href: "/finance/transactions",
    },
    {
      key: "blocked",
      label: "کاربران مسدودشده",
      count: users.filter((u) => u.status === "blocked").length,
      href: "/users",
    },
  ]
}

export type RevenuePoint = {
  date: Date
  week: string
  actual: number
  target: number
}

/** Rows shown by the dashboard's two minified tables. */
export const RECENT_ORDER_COUNT = 5
export const RECENT_USER_COUNT = 6

/** Newest orders first - what the dashboard's orders table lists. */
export function getRecentOrders(limit = RECENT_ORDER_COUNT): Order[] {
  return [...orders]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, limit)
}

/** Newest signups first - what the dashboard's users table lists. */
export function getRecentUsers(limit = RECENT_USER_COUNT): User[] {
  return [...users]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, limit)
}

// ── Transport shapes ──────────────────────────────────────────────────────
// `Date` does not survive JSON, so every row that crosses the mock transport
// is serialised here and revived by services/dashboard.service.ts. Deriving
// these with `Omit` keeps them in step when the domain types gain a field.

export type WireOrder = Omit<
  Order,
  "createdAt" | "updatedAt" | "statusHistory"
> & {
  createdAt: string
  updatedAt: string
  statusHistory: { stage: OrderStage; at: string }[]
}

export type WireUser = Omit<User, "createdAt"> & { createdAt: string }

export function serializeOrder(order: Order): WireOrder {
  return {
    ...order,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    statusHistory: order.statusHistory.map(({ stage, at }) => ({
      stage,
      at: at.toISOString(),
    })),
  }
}

export function serializeUser(user: User): WireUser {
  return { ...user, createdAt: user.createdAt.toISOString() }
}

const WEEK_COUNT = 12

/** Weekly billable revenue for the last 12 weeks + a flat target line at
    the period mean ("beat the average" goal). */
export function getRevenueTrend(now = Date.now()): {
  points: RevenuePoint[]
  latest: number
  target: number
  delta: number | null
} {
  const weeks = Array.from({ length: WEEK_COUNT }, (_, k) => {
    const end = now - (WEEK_COUNT - 1 - k) * 7 * DAY
    return { start: end - 7 * DAY, end }
  })
  const billable = orders.filter((o) => o.stage !== "cancelled")
  const actuals = weeks.map(({ start, end }) =>
    billable
      .filter((o) => inWindow(o.createdAt, start, end))
      .reduce((sum, o) => sum + o.total, 0)
  )
  const target =
    actuals.length > 0
      ? Math.round(actuals.reduce((sum, v) => sum + v, 0) / actuals.length)
      : 0
  const points = weeks.map(({ start }, i) => ({
    date: new Date(start),
    week: formatDate(new Date(start), "d MMMM"),
    actual: actuals[i]!,
    target,
  }))
  const latest = actuals[actuals.length - 1] ?? 0
  return {
    points,
    latest,
    target,
    delta: target > 0 ? ((latest - target) / target) * 100 : null,
  }
}
