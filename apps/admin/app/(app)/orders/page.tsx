import { PageHeader } from "@/components/layout/page-header"
import { CreateOrderButton } from "./_components/create-order-button"
import { OrdersMetrics } from "./_components/orders-metrics"
import { OrdersTable } from "./_components/orders-table"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "سفارش‌ها" }
export default function OrdersPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="سفارش‌ها">
        <CreateOrderButton />
      </PageHeader>
      <OrdersMetrics />
      <div className="px-4 pb-6 lg:px-6">
        <OrdersTable />
      </div>
    </div>
  )
}
