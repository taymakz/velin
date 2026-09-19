import { PageHeader } from "@/components/layout/page-header"
import { AuditLogsTable } from "./_components/audit-logs-table"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "تنظیمات" }
export default function AuditLogsPage() {
  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="لاگ حسابرسی" />
      <div className="p-4 lg:p-6">
        <AuditLogsTable />
      </div>
    </div>
  )
}
