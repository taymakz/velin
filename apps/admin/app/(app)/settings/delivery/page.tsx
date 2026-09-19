import { PageHeader } from "@/components/layout/page-header"
import { PageShell, SectionGroup } from "@/components/section"
import { AddDeliveryMethodButton } from "./_components/add-delivery-method-button"
import { DeliveryMethodsList } from "./_components/delivery-methods-list"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "تنظیمات" }
export default function SettingsDeliveryPage() {
  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="تنظیمات">
        <AddDeliveryMethodButton />
      </PageHeader>
      <div className="px-4 pb-6 lg:px-6">
        <PageShell title="حمل و نقل">
          <SectionGroup
            title="روش‌های ارسال"
            description="شرکت حمل، هزینه، نحوه پرداخت و محدوده پوشش هر روش را تنظیم کنید."
          >
            <DeliveryMethodsList />
          </SectionGroup>
        </PageShell>
      </div>
    </div>
  )
}
