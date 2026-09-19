import { PageHeader } from "@/components/layout/page-header"
import { WithdrawalsMetrics } from "./_components/withdrawals-metrics"
import { WithdrawalsTable } from "./_components/withdrawals-table"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "درخواست‌های برداشت" }
export default function FinanceWithdrawalsPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="درخواست‌های برداشت" />
      <WithdrawalsMetrics />
      <div className="px-4 pb-6 lg:px-6">
        <WithdrawalsTable />
      </div>
    </div>
  )
}
