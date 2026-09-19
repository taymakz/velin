import { apiClient } from "@/lib/api"

import type { SettlementBatch } from "@/app/(app)/finance/_data/finance"

class FinanceSettlementsService {
  async list() {
    const res = await apiClient.get<{ items: SettlementBatch[] }>(
      "/admin/finance/settlements"
    )
    return res.data.items
  }
}

export const financeSettlementsService = new FinanceSettlementsService()
