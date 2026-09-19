import { PermissionsPageClient } from "./_components/permissions-page-client"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "دسترسی‌ها" }
export default function PermissionsPage() {
  return (
    <div className="flex min-h-full flex-col">
      <PermissionsPageClient />
    </div>
  )
}
