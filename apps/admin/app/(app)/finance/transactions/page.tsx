import { PageHeader } from "@/components/layout/page-header"
import { TransactionsMetrics } from "./_components/transactions-metrics"
import { TransactionsTable } from "./_components/transactions-table"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "تراکنش‌های مالی" }
export default function FinanceTransactionsPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="تراکنش‌های مالی" />
      <TransactionsMetrics />
      <div className="px-4 pb-6 lg:px-6">
        <TransactionsTable />
      </div>
    </div>
  )
}
