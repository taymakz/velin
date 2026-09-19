import { apiClient } from "@/lib/api"

import type { Order } from "@/app/(app)/orders/_data/orders"

class OrdersService {
  async list() {
    const res = await apiClient.get<{ items: Order[] }>("/admin/orders")
    return res.data.items
  }
}

export const ordersService = new OrdersService()
