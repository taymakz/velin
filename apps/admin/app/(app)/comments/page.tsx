import { PageHeader } from "@/components/layout/page-header"
import { CommentsMetrics } from "./_components/comments-metrics"
import { CommentsTable } from "./_components/comments-table"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "نظرات و پرسش‌ها" }
export default function CommentsPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="نظرات و پرسش‌ها" />
      <div className="flex min-w-0 flex-col gap-6">
        <CommentsMetrics />
        <div className="px-4 pb-6 lg:px-6">
          <CommentsTable />
        </div>
      </div>
    </div>
  )
}
