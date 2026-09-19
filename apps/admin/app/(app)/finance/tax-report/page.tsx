import { PageHeader } from "@/components/layout/page-header"
import { TaxReportMetrics } from "./_components/tax-report-metrics"
import { TaxReportView } from "./_components/tax-report-view"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "گزارش مالیاتی" }
export default function FinanceTaxReportPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="گزارش مالیاتی" />
      <TaxReportMetrics />
      <div className="px-4 pb-6 lg:px-6">
        <TaxReportView />
      </div>
    </div>
  )
}
