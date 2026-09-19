import { PageHeader } from "@/components/layout/page-header"

import { ProfileBackHotkey } from "./_components/back-hotkey"
import { ProfileSidebarLock } from "./_components/sidebar-lock"

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-full flex-col">
      {/* Desktop (lg+): the sidebar is pinned open here - no header chrome.
          Mobile: a standard page header with the sidebar opener. The header
          stays a direct flex child so its sticky position tracks the whole
          scroll container (a sized wrapper would pin it to its own box). */}
      <ProfileSidebarLock />
      <ProfileBackHotkey />
      <PageHeader title="پروفایل" className="lg:hidden" />
      {children}
    </div>
  )
}
