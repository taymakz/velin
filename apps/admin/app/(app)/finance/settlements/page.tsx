import { PageHeader } from "@/components/layout/page-header"
import { SettlementsMetrics } from "./_components/settlements-metrics"
import { SettlementsTable } from "./_components/settlements-table"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "دسته‌های تسویه" }
export default function FinanceSettlementsPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="تسویه حساب‌ها" />
      <SettlementsMetrics />
      <div className="px-4 pb-6 lg:px-6">
        <SettlementsTable />
      </div>
    </div>
  )
}
