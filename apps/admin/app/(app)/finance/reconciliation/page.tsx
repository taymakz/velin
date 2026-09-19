import { PageHeader } from "@/components/layout/page-header"
import { ReconciliationMetrics } from "./_components/reconciliation-metrics"
import { ReconciliationView } from "./_components/reconciliation-view"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "مغایرت‌های مالی" }
export default function FinanceReconciliationPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="مغایرت‌های مالی" />
      <ReconciliationMetrics />
      <div className="px-4 pb-6 lg:px-6">
        <ReconciliationView />
      </div>
    </div>
  )
}
