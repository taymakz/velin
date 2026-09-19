import { apiClient } from "@/lib/api"

import type { ReconCase } from "@/app/(app)/finance/_data/finance"

class FinanceReconciliationService {
  async list() {
    const res = await apiClient.get<{ items: ReconCase[] }>(
      "/admin/finance/reconciliation"
    )
    return res.data.items
  }
}

export const financeReconciliationService = new FinanceReconciliationService()
