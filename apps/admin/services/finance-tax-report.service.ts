import { apiClient } from "@/lib/api"

import type { TaxMonth } from "@/app/(app)/finance/_data/finance"

class FinanceTaxReportService {
  async list() {
    const res = await apiClient.get<{ months: TaxMonth[] }>(
      "/admin/finance/tax-report"
    )
    return res.data.months
  }
}

export const financeTaxReportService = new FinanceTaxReportService()
