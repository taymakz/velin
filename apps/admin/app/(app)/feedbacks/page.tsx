import { PageHeader } from "@/components/layout/page-header"
import { FeedbacksMetrics } from "./_components/feedbacks-metrics"
import { FeedbacksTable } from "./_components/feedbacks-table"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "بازخوردها" }
export default function FeedbacksPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="بازخوردها" />
      <div className="flex min-w-0 flex-col gap-6">
        <FeedbacksMetrics />
        <div className="px-4 pb-6 lg:px-6">
          <FeedbacksTable />
        </div>
      </div>
    </div>
  )
}
