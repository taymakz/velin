import { apiClient } from "@/lib/api"

import type { BankCard } from "@/app/(app)/finance/_data/finance"

class FinanceCardsService {
  async list() {
    const res = await apiClient.get<{ items: BankCard[] }>(
      "/admin/finance/cards"
    )
    return res.data.items
  }
}

export const financeCardsService = new FinanceCardsService()
