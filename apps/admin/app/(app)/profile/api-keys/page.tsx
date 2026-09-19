import type { Metadata } from "next"
import { ApiKeysManager } from "./_components/api-keys-manager"
import { PageShell, SectionGroup } from "@/components/section"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - same opt-out as the (app) layout above.
export const instant = false
export const metadata: Metadata = { title: "پروفایل" }
export default function ProfileApiKeysPage() {
  return (
    <div className="px-4 pb-6 lg:px-6">
      <PageShell title="پروفایل" className="max-w-3xl">
        <SectionGroup
          title="کلیدهای API"
          description="کلیدهای شخصی برای دسترسی برنامه‌نویسی به حساب شما."
        >
          <ApiKeysManager />
        </SectionGroup>
      </PageShell>
    </div>
  )
}
