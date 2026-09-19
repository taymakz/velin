import { PageHeader } from "@/components/layout/page-header"
import { PageShell } from "@/components/section"
import { CHANGELOG_ENTRIES } from "./_content/releases"
import { ChangelogCard } from "./_components/changelog-card"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "گزارش تغییرات" }

export default function ChangelogPage() {
  return (
    <div className="flex min-h-full flex-col">
      {/* Sticky header on all sizes (carries the sidebar toggle). Direct
          flex child so sticky tracks the whole scroll container. */}
      <PageHeader title="گزارش تغییرات" />
      <div className="px-4 pb-6 lg:px-6">
        <PageShell title="گزارش تغییرات">
        {/* One card per row, newest first - each opens its detail page. */}
        <div className="flex flex-col gap-3">
          {CHANGELOG_ENTRIES.map((release) => (
            <ChangelogCard key={release.slug} release={release} />
          ))}
        </div>
        </PageShell>
      </div>
    </div>
  )
}
