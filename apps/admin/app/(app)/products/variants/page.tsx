import { PageHeader } from "@/components/layout/page-header"
import { CreateVariantButton } from "../_components/variant-dialog"
import { VariantsTable } from "./_components/variants-table"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "تنوع‌های محصول" }
export default function ProductVariantsPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="تنوع‌های محصول">
        <CreateVariantButton />
      </PageHeader>
      <div className="px-4 pb-6 lg:px-6">
        <VariantsTable />
      </div>
    </div>
  )
}
