import type { Metadata } from "next"
import { PasswordCard } from "../_components/password-card"
import { SecurityMfaCard } from "../_components/security-mfa-card"
import { SecuritySessionsCard } from "../_components/security-sessions-card"
import { PageShell, SectionCard } from "@/components/section"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - same opt-out as the (app) layout above.
export const instant = false
export const metadata: Metadata = { title: "پروفایل" }
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - same opt-out as the (app) layout above.
export default function ProfileSecurityPage() {
  return (
    <div className="px-4 pb-6 lg:px-6">
      <PageShell title="امنیت">
        <SectionCard>
          <PasswordCard />
          <SecurityMfaCard />
          <SecuritySessionsCard />
        </SectionCard>
      </PageShell>
    </div>
  )
}
