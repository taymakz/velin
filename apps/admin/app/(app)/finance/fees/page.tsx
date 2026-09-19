import { PageHeader } from "@/components/layout/page-header"
import { FeesMetrics } from "./_components/fees-metrics"
import { FeesView } from "./_components/fees-view"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "کارمزد و کمیسیون" }
export default function FinanceFeesPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="کارمزد و کمیسیون" />
      <FeesMetrics />
      <div className="px-4 pb-6 lg:px-6">
        <FeesView />
      </div>
    </div>
  )
}
