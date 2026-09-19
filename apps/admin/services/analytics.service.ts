import { apiClient } from "@/lib/api"

import type { TrafficRow } from "@/app/(app)/analytics/_data/analytics"

class AnalyticsService {
  async list() {
    // In-process mock - `Date` values pass through intact, so no wire/revive
    // mapping is needed here.
    const res = await apiClient.get<{ items: TrafficRow[] }>("/admin/analytics")
    return res.data.items
  }
}

export const analyticsService = new AnalyticsService()
