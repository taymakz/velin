import { PageHeader } from "@/components/layout/page-header"
import { DashboardAttention } from "./_components/dashboard-attention"
import { DashboardKpi } from "./_components/dashboard-kpi"
import { DashboardProvinces } from "./_components/dashboard-provinces"
import { DashboardQuickActions } from "./_components/dashboard-quick-actions"
import { DashboardRecentOrders } from "./_components/dashboard-recent-orders"
import { DashboardRecentUsers } from "./_components/dashboard-recent-users"
import { DashboardRevenue } from "./_components/dashboard-revenue"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
// Every section fetches its own slice through dashboardService via suspense
// queries: the (app) layout's single Suspense boundary stays pending until
// every slice lands, so the page paints complete - no skeletons anywhere.
export default function Page() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="پنل مدیریت غرفه مشترک" showDate />
      <div className="flex min-w-0 flex-col gap-4 px-4 pb-6 lg:px-6">
        <DashboardQuickActions />
        <DashboardKpi />
        {/* One divided card: chart on the visual right (first in RTL
            flow), attention on the left - 9 + 3 of 12. */}
        <section
          aria-label="درآمد و موارد نیازمند بررسی"
          className="grid min-w-0 grid-cols-1 divide-y divide-border/50 overflow-hidden rounded-lg bg-card shadow-xs xl:grid-cols-12 xl:divide-x xl:divide-y-0"
        >
          <div className="min-w-0 xl:col-span-9">
            <DashboardRevenue />
          </div>
          <div className="min-w-0 xl:col-span-3">
            <DashboardAttention />
          </div>
        </section>
        <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="min-w-0 xl:col-span-6">
            <DashboardRecentOrders />
          </div>
          <div className="min-w-0 xl:col-span-6">
            <DashboardRecentUsers />
          </div>
        </div>
        <DashboardProvinces />
      </div>
    </div>
  )
}
