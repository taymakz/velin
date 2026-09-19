import type { Metadata } from "next"
import { TelegramLinkCard } from "../_components/telegram-link-card"
import { PushNotificationsCard } from "../_components/push-notifications-card"
import { PageShell, SectionGroup } from "@/components/section"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - same opt-out as the (app) layout above.
export const instant = false
export const metadata: Metadata = { title: "پروفایل" }
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - same opt-out as the (app) layout above.
export default function ProfileNotificationsPage() {
  return (
    <div className="px-4 pb-6 lg:px-6">
      <PageShell title="اعلان‌ها">
        <SectionGroup
          title="اعلان مرورگر"
          description="اعلان‌های فشاری مرورگر را فعال یا غیرفعال کنید."
        >
          <PushNotificationsCard />
        </SectionGroup>
        <SectionGroup
          title="تلگرام"
          description="کانال‌های دریافت اعلان حساب خود را مدیریت کنید."
        >
          <TelegramLinkCard />
        </SectionGroup>
      </PageShell>
    </div>
  )
}
