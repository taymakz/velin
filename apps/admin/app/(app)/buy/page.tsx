import type { Metadata } from "next"

import { PageHeader } from "@/components/layout/page-header"
import { PageShell, SectionGroup } from "@/components/section"

import { BuyFaq } from "./_components/buy-faq"
import { BuyPricingCard } from "./_components/buy-pricing-card"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false
export const metadata: Metadata = { title: "خرید قالب" }

export default function BuyPage() {
  return (
    <div className="flex min-h-full flex-col">
      {/* Sticky header on all sizes (carries the sidebar toggle). Direct
          flex child so sticky tracks the whole scroll container. */}
      <PageHeader title="خرید قالب" />
      <div className="px-4 pb-6 lg:px-6">
      <PageShell title="خرید قالب">
        <SectionGroup
          title="پلن خرید"
          description="قیمت و تخفیف از تنظیمات محیط خوانده می‌شود؛ بدون نیاز به تغییر کد."
        >
          <BuyPricingCard />
        </SectionGroup>
        <SectionGroup
          title="سوالات متداول"
          description="پاسخ پرسش‌هایی که معمولاً قبل از خرید پرسیده می‌شود."
        >
          <BuyFaq />
        </SectionGroup>
      </PageShell>
      </div>
    </div>
  )
}
