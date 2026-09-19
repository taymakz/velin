"use client"

import * as React from "react"
import { Printer } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import {
  buildProduct,
  getOrderCustomer,
  orderIndex,
  orderShippingAddress,
  paymentLabels,
  paymentStatusLabels,
  stageLabels,
  type Order,
} from "../_data/orders"
import { useOrder } from "../_data/order-store"

/** Builds the order's line rows (seeded orders materialize deterministic
    items) and POSTs them to the invoice-pdf route, downloading the result.
    Reads the store so locally patched edits (status, items) are printed. */
export function PrintOrderButton({ order }: { order: Order }) {
  const [loading, setLoading] = React.useState(false)
  const current = useOrder(order.id, order) ?? order

  const print = async () => {
    setLoading(true)
    try {
      const customer = getOrderCustomer(current)
      const address = orderShippingAddress(current)
      const items =
        current.lineItems ??
        Array.from({ length: current.items }, (_, seq) =>
          buildProduct(orderIndex(current), seq)
        )
      const res = await fetch("/api/orders/invoice-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: current.id,
          customerName: customer.name,
          customerPhone: customer.phone,
          addressLine: address.line,
          postalCode: address.postalCode,
          stage: stageLabels[current.stage],
          payment: paymentLabels[current.payment],
          paymentStatus: paymentStatusLabels[current.paymentStatus],
          trackingCode: current.trackingCode,
          createdAt: current.createdAt.toISOString(),
          total: current.total,
          discount: current.discount,
          shippingCost: current.shippingCost,
          items: items.map((item) => ({
            name: item.name,
            variant: item.variant,
            qty: item.qty,
            price: item.price,
          })),
        }),
      })
      if (!res.ok) throw new Error("invoice-pdf-failed")
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement("a")
      anchor.href = url
      anchor.download = `order-${current.id}.pdf`
      anchor.click()
      URL.revokeObjectURL(url)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      leadingIcon={Printer}
      variant="outline"
      size="sm"
      loading={loading}
      onClick={print}
    >
      چاپ
    </Button>
  )
}
