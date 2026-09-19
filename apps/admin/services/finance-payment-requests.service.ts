import { apiClient } from "@/lib/api"

import type { PaymentRequest } from "@/app/(app)/finance/_data/finance"

class FinancePaymentRequestsService {
  async list() {
    const res = await apiClient.get<{ items: PaymentRequest[] }>(
      "/admin/finance/payment-requests"
    )
    return res.data.items
  }
}

export const financePaymentRequestsService = new FinancePaymentRequestsService()
