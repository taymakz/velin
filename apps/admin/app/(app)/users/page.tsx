import { PageHeader } from "@/components/layout/page-header"
import { UsersMetrics } from "./_components/users-metrics"
import { UsersTable } from "./_components/users-table"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "کاربران" }
export default function UsersPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="کاربران" />
      <UsersMetrics />
      <div className="px-4 pb-6 lg:px-6">
        <UsersTable />
      </div>
    </div>
  )
}
