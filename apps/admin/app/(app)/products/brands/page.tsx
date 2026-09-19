import { PageHeader } from "@/components/layout/page-header"
import { BrandsTable } from "./_components/brands-table"
import { CreateBrandButton } from "../_components/brand-form-dialog"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "برندها" }
export default function ProductBrandsPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="برندها">
        <CreateBrandButton />
      </PageHeader>
      <div className="px-4 pb-6 lg:px-6">
        <BrandsTable />
      </div>
    </div>
  )
}
