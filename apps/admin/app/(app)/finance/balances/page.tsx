import { PageHeader } from "@/components/layout/page-header"
import { BalancesMetrics } from "./_components/balances-metrics"
import { BalancesTable } from "./_components/balances-table"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "مانده حساب فروشندگان" }
export default function FinanceBalancesPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="موجودی فروشندگان" />
      <BalancesMetrics />
      <div className="px-4 pb-6 lg:px-6">
        <BalancesTable />
      </div>
    </div>
  )
}
