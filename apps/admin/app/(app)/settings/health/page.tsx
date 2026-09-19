import { connection } from "next/server"
import { PageHeader } from "@/components/layout/page-header"
import { TooltipProvider } from "@workspace/ui/components/tooltip"
import { PageShell, SectionGroup } from "@/components/section"
import { COMPONENTS, INCIDENTS } from "./_components/status-data"
import {
  IncidentCard,
  OverallStatus,
  UptimeList,
} from "./_components/status-sections"
import { DemoDataCard } from "./_components/demo-data-card"
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata = { title: "وضعیت سرویس‌ها" }
export default async function SettingsHealthPage() {
  // Uptime bars render the trailing 60 days from the current time - a
  // per-request value, so opt this route into request-time rendering
  // (docs: caching#random-values-and-timestamps). Matches the (app)
  // architecture: AuthGate client-renders behind the /me handshake anyway.
  await connection()
  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="تنظیمات" />
      {/* Single provider for every tooltip on the page - zero open delay. */}
      <TooltipProvider delay={0}>
        <div className="px-4 pb-6 lg:px-6">
          <PageShell title="وضعیت سرویس‌ها">
            <SectionGroup
              title="وضعیت کلی"
              description="خلاصه سلامت سرویس‌ها در یک نگاه."
            >
              <OverallStatus
                components={COMPONENTS}
                ongoingIncidents={
                  INCIDENTS.filter((inc) => inc.state === "ongoing").length
                }
              />
            </SectionGroup>

            <SectionGroup
              title="آپتایم 90 روز گذشته"
              description="برای تاریخ و وضعیت هر روز، روی ستون‌های نمودار بروید."
            >
              <UptimeList components={COMPONENTS} />
            </SectionGroup>

            <SectionGroup
              title="رویدادها"
              description="اعلان‌ها و به‌روزرسانی‌های اخیر سرویس‌ها."
            >
              <div className="flex flex-col gap-4">
                {INCIDENTS.map((inc) => (
                  <IncidentCard key={inc.title} incident={inc} />
                ))}
              </div>
            </SectionGroup>

            <SectionGroup
              title="داده‌های نمایشی"
              description="این قالب همه داده‌ها را در مرورگر شما ذخیره می‌کند."
            >
              <DemoDataCard />
            </SectionGroup>
          </PageShell>
        </div>
      </TooltipProvider>
    </div>
  )
}
