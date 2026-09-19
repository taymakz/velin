import { apiClient } from "@/lib/api"

import type {
  FeeCategoryRow,
  FeeChannel,
} from "@/app/(app)/finance/_data/finance"

type FeesReport = {
  channels: FeeChannel[]
  categories: FeeCategoryRow[]
}

class FinanceFeesService {
  async report() {
    const res = await apiClient.get<FeesReport>("/admin/finance/fees")
    return res.data
  }
}

export const financeFeesService = new FinanceFeesService()
