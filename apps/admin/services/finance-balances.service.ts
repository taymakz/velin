import { apiClient } from "@/lib/api"

import type { SellerBalance } from "@/app/(app)/finance/_data/finance"

class FinanceBalancesService {
  async list() {
    const res = await apiClient.get<{ items: SellerBalance[] }>(
      "/admin/finance/balances"
    )
    return res.data.items
  }
}

export const financeBalancesService = new FinanceBalancesService()
