import { apiClient } from "@/lib/api"

import type {
  AttentionItem,
  DashboardKpi,
  RevenuePoint,
  WireOrder,
  WireUser,
} from "@/app/(app)/_data/dashboard"
import type { Order } from "@/app/(app)/orders/_data/orders"
import type { User } from "@/app/(app)/users/_data/users"

/** The revenue payload as the dashboard's chart consumes it. */
export interface RevenueTrend {
  points: RevenuePoint[]
  latest: number
  target: number
  delta: number | null
}

/**
 * Revive the transport shapes the mock serialises: `Date` cannot cross JSON,
 * so the backend sends ISO strings and this is the one place that turns them
 * back into domain objects. Callers therefore only ever see `Order` / `User`.
 */
function reviveOrder(row: WireOrder): Order {
  return {
    ...row,
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt),
    statusHistory: row.statusHistory.map(({ stage, at }) => ({
      stage,
      at: new Date(at),
    })),
  }
}

function reviveUser(row: WireUser): User {
  return { ...row, createdAt: new Date(row.createdAt) }
}

function reviveRevenue(payload: {
  points: (Omit<RevenuePoint, "date"> & { date: string })[]
  latest: number
  target: number
  delta: number | null
}): RevenueTrend {
  return {
    ...payload,
    points: payload.points.map((point) => ({
      ...point,
      date: new Date(point.date),
    })),
  }
}

class DashboardService {
  async kpis() {
    const res = await apiClient.get<{ items: DashboardKpi[] }>(
      "/admin/dashboard/kpis"
    )
    return res.data.items
  }

  async attention() {
    const res = await apiClient.get<{ items: AttentionItem[] }>(
      "/admin/dashboard/attention"
    )
    return res.data.items
  }

  async revenue() {
    const res = await apiClient.get<Parameters<typeof reviveRevenue>[0]>(
      "/admin/dashboard/revenue"
    )
    return reviveRevenue(res.data)
  }

  async recentOrders() {
    const res = await apiClient.get<{ items: WireOrder[] }>(
      "/admin/dashboard/recent-orders"
    )
    return res.data.items.map(reviveOrder)
  }

  async recentUsers() {
    const res = await apiClient.get<{ items: WireUser[] }>(
      "/admin/dashboard/recent-users"
    )
    return res.data.items.map(reviveUser)
  }
}

export const dashboardService = new DashboardService()
