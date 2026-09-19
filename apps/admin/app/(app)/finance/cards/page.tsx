import { PageHeader } from "@/components/layout/page-header"
import { CardsMetrics } from "./_components/cards-metrics"
import { CardsTable } from "./_components/cards-table"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "کارت‌های بانکی" }
export default function FinanceCardsPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="کارت‌های بانکی" />
      <CardsMetrics />
      <div className="px-4 pb-6 lg:px-6">
        <CardsTable />
      </div>
    </div>
  )
}
