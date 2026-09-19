import type { Metadata } from "next"
import { ProfileGeneralForm } from "../_components/profile-general-form"
import { InterfacePreferencesCard } from "../_components/interface-preferences-card"
import { DangerZoneCard } from "../_components/danger-zone-card"
import { PageShell, SectionGroup } from "@/components/section"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - same opt-out as the (app) layout above.
export const instant = false
export const metadata: Metadata = { title: "پروفایل" }
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - same opt-out as the (app) layout above.
export default function ProfileGeneralPage() {
  return (
    <div className="px-4 pb-6 lg:px-6">
      <PageShell title="پروفایل">
        <SectionGroup
          title="اطلاعات عمومی"
          description="اطلاعات شخصی و راه‌های ارتباطی خود را مدیریت کنید."
        >
          <ProfileGeneralForm />
        </SectionGroup>
        <SectionGroup
          title="رابط کاربری"
          description="پوسته، نشانگر و اندازه فونت برنامه را تنظیم کنید."
        >
          <InterfacePreferencesCard />
        </SectionGroup>
        <SectionGroup
          title="منطقه خطر"
          description="اقدامات غیرقابل بازگشت. این‌ها را با احتیاط انجام دهید."
        >
          <DangerZoneCard />
        </SectionGroup>
      </PageShell>
    </div>
  )
}
