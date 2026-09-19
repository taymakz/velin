import { PageHeader } from "@/components/layout/page-header"
import { AnalyticsView } from "./_components/analytics-view"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "تحلیل و بازدید" }
export default function AnalyticsPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="تحلیل و بازدید" />
      <div className="min-w-0">
        <div className="px-4 pb-6 lg:px-6">
          <AnalyticsView />
        </div>
      </div>
    </div>
  )
}
