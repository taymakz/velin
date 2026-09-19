import { PageHeader } from "@/components/layout/page-header"
import { PageShell, SectionGroup } from "@/components/section"
import { StoreInfoCard } from "./_components/store-info-card"
import { RegionalCard } from "./_components/regional-card"
import { PaymentGatewayCard } from "./_components/payment-gateway-card"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "تنظیمات" }
export default function SettingsGeneralPage() {
  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="تنظیمات" />
      <div className="px-4 pb-6 lg:px-6">
        <PageShell title="عمومی">
          <SectionGroup
            title="اطلاعات فروشگاه"
            description="نام، راه‌های ارتباطی و وضعیت فروشگاه."
          >
            <StoreInfoCard />
          </SectionGroup>
          <SectionGroup
            title="پول و مالیات"
            description="واحد پول و نحوه اعمال مالیات در فاکتورها."
          >
            <RegionalCard />
          </SectionGroup>
          <PaymentGatewayCard />
        </PageShell>
      </div>
    </div>
  )
}
