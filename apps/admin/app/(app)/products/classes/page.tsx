import { PageHeader } from "@/components/layout/page-header"
import { ClassesTable } from "./_components/classes-table"
import { CreateClassButton } from "../_components/create-class-button"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "کلاس‌های محصول" }
export default function ProductClassesPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="کلاس‌های محصول">
        <CreateClassButton />
      </PageHeader>
      <div className="px-4 pb-6 lg:px-6">
        <ClassesTable />
      </div>
    </div>
  )
}
