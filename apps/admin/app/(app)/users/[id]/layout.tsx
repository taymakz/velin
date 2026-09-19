import {
  DetailMobileHeader,
  UserSidebarLock,
} from "./_components/detail-chrome"

export default function UserDetailLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    // One tall flex column for header + content so the sticky mobile
    // header tracks the whole scroll container (same as profile layout).
    <div className="flex min-h-full flex-col">
      {/* Desktop (lg+): the sidebar is pinned open with per-user tabs - no
          header chrome. Mobile: a standard page header with back action. */}
      <UserSidebarLock />
      <DetailMobileHeader />
      {children}
    </div>
  )
}
