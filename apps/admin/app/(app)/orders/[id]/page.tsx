import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { PageHeader } from "@/components/layout/page-header"
import { OrderDetailView } from "../_components/order-detail-view"
import { PrintOrderButton } from "../_components/print-order-button"
import { findOrderById } from "../_data/orders"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{
    id: string
  }>
}) {
  const { id } = await params
  // Seeded orders resolve on the server for the first paint; orders created in
  // this browser live in localStorage and resolve inside the client screen.
  const seed = findOrderById(id) ?? null
  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="جزئیات سفارش">
        {/* Seed order for the print payload; the button re-reads the local
            store so patched edits are reflected. Null for locally created
            orders - the store resolves them on the client. */}
        {seed ? <PrintOrderButton order={seed} /> : null}
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/orders" />}
        >
          بازگشت به فهرست
        </Button>
      </PageHeader>
      <div className="px-4 pb-6 lg:px-6">
        <OrderDetailView orderId={id} initialOrder={seed} />
      </div>
    </div>
  )
}
