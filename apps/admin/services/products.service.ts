import { apiClient } from "@/lib/api"

import type { Product } from "@/app/(app)/products/_data/products"

class ProductsService {
  async list() {
    // The mock transport is in-process, so `Date` fields arrive as real
    // Dates - no wire mapping needed until a real backend replaces it.
    const res = await apiClient.get<{ items: Product[] }>("/admin/products")
    return res.data.items
  }
}

export const productsService = new ProductsService()
