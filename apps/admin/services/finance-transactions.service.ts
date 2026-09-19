import { apiClient } from "@/lib/api"

import type { FinanceTransaction } from "@/app/(app)/finance/_data/finance"

class FinanceTransactionsService {
  async list() {
    const res = await apiClient.get<{ items: FinanceTransaction[] }>(
      "/admin/finance/transactions"
    )
    return res.data.items
  }
}

export const financeTransactionsService = new FinanceTransactionsService()
