import { apiClient } from "@/lib/api"

import type { Withdrawal } from "@/app/(app)/finance/_data/finance"

class FinanceWithdrawalsService {
  async list() {
    const res = await apiClient.get<{ items: Withdrawal[] }>(
      "/admin/finance/withdrawals"
    )
    return res.data.items
  }
}

export const financeWithdrawalsService = new FinanceWithdrawalsService()
