"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Bell,
  ChevronLeft,
  KeyRound,
  ShieldCheck,
  UserRound,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@workspace/ui/components/sidebar"
import { cn } from "@workspace/ui/lib/utils"
import { Tip } from "@workspace/ui/components/tooltip"
import { useAuthBootstrap } from "@/components/auth/auth-bootstrap"
import { SidebarDrillDownNav } from "@/components/drill-down-nav"
import { SidebarProfileHeader } from "@/components/layout/user-dropdown"
import { SidebarHelpMenu } from "@/components/layout/sidebar-help-menu"
import { SidebarPromoBanner } from "@/components/layout/sidebar-promo-banner"
import type { NavSection } from "@workspace/ui/lib/fake-data"
import { toFaNumber } from "@workspace/ui/lib/format"
import { useNavSections } from "@/components/layout/nav.config"
import { UserDetailNav } from "@/components/layout/user-detail-nav"
import { ProductDetailNav } from "@/components/layout/product-detail-nav"

// Static mock for the media sidebar storage card - replace with a real
// quota endpoint (per the template backend checklist) once it exists.
const STORAGE_TOTAL_GB = 15

const STORAGE_SEGMENTS = [
  { key: "images", label: "تصاویر", value: 2.4, color: "#8B5CF6" },
  { key: "videos", label: "ویدیوها", value: 3.2, color: "#EC4899" },
  { key: "documents", label: "اسناد", value: 1.5, color: "#F59E0B" },
  { key: "archives", label: "بایگانی", value: 1.2, color: "#10B981" },
  { key: "other", label: "سایر", value: 0.6, color: "#6B7280" },
] as const

const STORAGE_USED_GB =
  Math.round(
    STORAGE_SEGMENTS.reduce((sum, segment) => sum + segment.value, 0) * 10
  ) / 10

const STORAGE_PERCENT = Math.round((STORAGE_USED_GB / STORAGE_TOTAL_GB) * 100)

// Single-segment products routes that are list views, not a product
// detail page - those keep the main nav.
const PRODUCT_STATIC_SEGMENTS = new Set([
  "analytics",
  "brands",
  "categories",
  "classes",
  "create",
  "variants",
])

/** English mono size ("2.4 GB" / "614 MB") for the dense legend rows -
    Latin digits need no Persianization here and stay stable in mono. */
function formatStorageSize(gb: number): string {
  if (gb < 1) return `${Math.round(gb * 1024)} MB`
  return `${parseFloat(gb.toFixed(1))} GB`
}

const PROFILE_SECTIONS: NavSection[] = [
  {
    label: "حساب کاربری",
    items: [
      {
        key: "profile-general",
        label: "عمومی",
        href: "/profile/general",
        icon: UserRound,
      },
      {
        key: "profile-notifications",
        label: "اعلان‌ها",
        href: "/profile/notifications",
        icon: Bell,
      },
    ],
  },
  {
    label: "امنیت و دسترسی",
    items: [
      {
        key: "profile-security",
        label: "امنیت",
        href: "/profile/security",
        icon: ShieldCheck,
      },
      {
        key: "profile-api-keys",
        label: "کلیدهای API",
        href: "/profile/api-keys",
        icon: KeyRound,
      },
    ],
  },
]

export function AppSidebar({
  onOpenSearch,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  onOpenSearch?: () => void
}) {
  const pathname = usePathname()
  const booting = useAuthBootstrap()
  const inProfile = pathname.startsWith("/profile")
  const inMedia = pathname === "/media" || pathname.startsWith("/media/")
  // User detail tabs (overview/orders/security/…) - the list page itself
  // (/users) keeps the main nav; only a nested detail route swaps it.
  const userDetailMatch = pathname.match(/^\/users\/([^/]+)\//)
  // Product detail is a single segment like the list's static routes
  // (/products/analytics, /create, …) - those keep the main nav; anything
  // else swaps in the product header.
  const productDetailMatch = pathname.match(/^\/products\/([^/]+)$/)
  const productId =
    productDetailMatch && !PRODUCT_STATIC_SEGMENTS.has(productDetailMatch[1]!)
      ? productDetailMatch[1]!
      : null
  const navFromConfig = useNavSections()
  const sections = inProfile ? PROFILE_SECTIONS : navFromConfig

  return (
    <Sidebar
      collapsible="offcanvas"
      side="right"
      className="border-e-0!"
      // Mobile drawer only: same 16rem width as the desktop panel (not the
      // wider sheet default) - important so it beats the sheet's w-3/4 and
      // the sidebar-width var in the cascade - capped so a peek of the page
      // stays visible, with the same inner-edge rounding as the desktop card.
      mobileClassName="w-64! max-w-[calc(100vw-3rem)] rounded-e-xl"
      {...props}
    >
      <SidebarHeader className="p-0">
        {!booting && inProfile ? (
          <div className="px-4 pt-6 pb-2">
            <Tip
              side="bottom"
              label={
                <>
                  <span>بازگشت به اپلیکیشن</span>
                  <span dir="ltr" className="text-popover-foreground/60">
                    Ctrl Esc
                  </span>
                </>
              }
            >
              <Link
                href="/"
                className="flex h-7 w-fit items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              >
                {/* Back points toward the inline start (right in RTL): the base
                    icon points left, so flip it under RTL. */}
                <ChevronLeft className="size-4 shrink-0 rtl:rotate-180" />
                <span>بازگشت به اپلیکیشن</span>
              </Link>
            </Tip>
          </div>
        ) : (
          !booting && (
            <SidebarProfileHeader onOpenSearch={() => onOpenSearch?.()} />
          )
        )}
      </SidebarHeader>
      {/* The app's primary navigation landmark - the only <nav> in the
          shell, so a screen-reader user can jump straight to it. */}
      <SidebarContent
        className="pt-4"
        role="navigation"
        aria-label="ناوبری اصلی"
      >
        {!booting &&
          (userDetailMatch ? (
            <UserDetailNav userId={userDetailMatch[1]!} />
          ) : productId ? (
            <ProductDetailNav productId={productId} />
          ) : (
            <SidebarDrillDownNav
              sections={sections}
              showGroupLabels={inProfile}
            />
          ))}
      </SidebarContent>
      {/* Footer stack: the media-only storage card, the template promo
          banner, then the help button at the very bottom - all pinned below
          the scrollable nav, so they never cover page content or items. */}
      {!booting ? (
        <SidebarFooter>
          {inMedia ? (
            <div className="rounded-lg border bg-card p-3">
              {/* Segmented usage bar. Logical rounding (s/e) keeps the pill
                ends correct in RTL - physical l/r would round the wrong
                ends once flex reverses direction. */}
              <div
                role="img"
                aria-label={`حجم مصرفی حافظه: ${toFaNumber(STORAGE_USED_GB)} گیگابایت از ${toFaNumber(STORAGE_TOTAL_GB)} گیگابایت`}
                className="relative mb-2 h-2 overflow-hidden rounded-full bg-muted"
              >
                <div className="absolute inset-0 flex overflow-hidden rounded-full">
                  {STORAGE_SEGMENTS.map((segment, index) => (
                    <div
                      key={segment.key}
                      className={cn(
                        "h-full",
                        index === 0 && "rounded-s-full",
                        index === STORAGE_SEGMENTS.length - 1 &&
                          "rounded-e-full"
                      )}
                      style={{
                        width: `${(segment.value / STORAGE_TOTAL_GB) * 100}%`,
                        backgroundColor: segment.color,
                      }}
                    />
                  ))}
                </div>
              </div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="truncate text-muted-foreground">
                  {toFaNumber(STORAGE_USED_GB)} از{" "}
                  {toFaNumber(STORAGE_TOTAL_GB)} گیگابایت
                </span>
                <span className="shrink-0 font-medium tabular-nums">
                  {toFaNumber(STORAGE_PERCENT)}٪
                </span>
              </div>
              <div className="flex flex-col gap-1">
                {STORAGE_SEGMENTS.map((segment) => (
                  <div
                    key={segment.key}
                    className="flex items-center justify-between gap-1.5 text-xs"
                  >
                    <div
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: segment.color }}
                    />
                    <span className="truncate text-muted-foreground">
                      {segment.label}
                    </span>
                    <span
                      dir="ltr"
                      className="me-auto shrink-0 text-left font-mono num-en text-xs font-medium text-muted-foreground"
                    >
                      {formatStorageSize(segment.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          <SidebarPromoBanner />
          <SidebarHelpMenu />
        </SidebarFooter>
      ) : null}
      <SidebarRail />
    </Sidebar>
  )
}
