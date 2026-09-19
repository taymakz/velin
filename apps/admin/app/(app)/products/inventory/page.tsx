import { PagePlaceholder } from "@/components/page-placeholder"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "موجودی انبار" }
export default function ProductInventoryPage() {
  return (
    <PagePlaceholder
      title="موجودی انبار"
      description="این بخش در حال ساخت است - مدیریت موجودی و انبار به‌زودی اینجا اضافه می‌شود."
    />
  )
}
