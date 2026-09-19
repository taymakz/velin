import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { PageHeader } from "@/components/layout/page-header"
import { CreateProductForm } from "./_components/create-product-form"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "محصول جدید" }
export default function CreateProductPage() {
  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="محصول جدید">
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/products" />}
        >
          بازگشت به فهرست
        </Button>
      </PageHeader>
      <div className="px-4 pb-6 lg:px-6">
        <CreateProductForm />
      </div>
    </div>
  )
}
