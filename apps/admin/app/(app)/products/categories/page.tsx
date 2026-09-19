import { PageHeader } from "@/components/layout/page-header"
import { CategoriesTable } from "./_components/categories-table"
import { CreateCategoryButton } from "../_components/category-form-dialog"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "دسته‌بندی‌ها" }
export default function ProductCategoriesPage() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title="دسته‌بندی‌ها">
        <CreateCategoryButton />
      </PageHeader>
      <div className="px-4 pb-6 lg:px-6">
        <CategoriesTable />
      </div>
    </div>
  )
}
