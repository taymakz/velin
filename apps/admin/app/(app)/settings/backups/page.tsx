import { BackupsPageClient } from "./_components/backups-page-client"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "پشتیبان‌گیری" }
export default function SettingsBackupsPage() {
  return (
    <div className="flex min-h-full flex-col">
      <BackupsPageClient />
    </div>
  )
}
