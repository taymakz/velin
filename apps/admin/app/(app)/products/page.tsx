import { PageHeader } from "@/components/layout/page-header"
import { CreateProductButton } from "./_components/create-product-button"
import { ProductsMetrics } from "./_components/products-metrics"
import { ProductsTable } from "./_components/products-table"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "محصولات" }
export default function ProductsListPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="محصولات">
        <CreateProductButton />
      </PageHeader>
      <div className="flex min-w-0 flex-col gap-6">
        <ProductsMetrics />
        <div className="px-4 pb-6 lg:px-6">
          <ProductsTable />
        </div>
      </div>
    </div>
  )
}
