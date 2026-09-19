import { PageHeader } from "@/components/layout/page-header"
import { AppLogsTable } from "./_components/app-logs-table"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "تنظیمات" }
export default function ApplicationLogsPage() {
  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="لاگ برنامه" />
      <div className="p-4 lg:p-6">
        <AppLogsTable />
      </div>
    </div>
  )
}
