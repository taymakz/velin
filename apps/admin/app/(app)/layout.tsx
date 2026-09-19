import type { Metadata } from "next"
import { Suspense } from "react"
import { cookies } from "next/headers"

import { AppShell } from "@/components/layout/app-shell"
import { AuthGate } from "@/components/auth/auth-gate"
import { Spinner } from "@workspace/ui/components/spinner"
import { NotificationStream } from "@/components/layout/notification-stream"
import { PageTitleSync } from "@/components/layout/page-title-sync"

// This subtree reads the sidebar cookie, so none of its segments can
// prerender a static shell - opt the whole group out of
// instant-navigation validation (the shell still paints first via the
// blocking script + bootstrap skeleton at runtime).
export const instant = false
// Head titles show the section name only (e.g. «پروفایل»), no app suffix.
export const metadata: Metadata = {
  title: {
    default: "پیشخوان",
    template: "%s",
  },
}

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Seed the persisted sidebar state on the server (the next-themes
  // pattern): the blocking script in the root layout sets the
  // `sidebar-collapsed` class on <html> before first paint, and
  // SidebarProvider initializes to this same value - so the bootstrap
  // skeleton and the real shell agree from the very first paint and the
  // panel never pops open/closed seconds later when the handshake lifts.
  // (Previously defaultOpen was hardcoded true: collapsed users saw the
  // correct collapsed skeleton, then the sidebar sprang open after boot.)
  const cookieStore = await cookies()
  const defaultOpen = cookieStore.get("sidebar-open")?.value !== "false"
  return (
    <AppShell defaultOpen={defaultOpen}>
      <AuthGate>
        <NotificationStream />
        <PageTitleSync />
        {/* The single loading boundary for the whole authenticated area.
            Every route fetches through suspense queries, so while a
            navigation's data is in flight React keeps painting the previous
            page (Linear-style hold) instead of skeleton shells. The
            BootstrapLoading splash is reserved for the auth handshake only
            (AppShell): with no previous page yet, the boundary below holds
            a centered spinner until the first page's data lands. No route
            under (app) ships a loading.tsx. */}
        <Suspense
          fallback={
            <div
              role="status"
              aria-label="در حال بارگذاری"
              className="grid min-h-[50svh] w-full place-items-center"
            >
              <Spinner className="size-6 text-muted-foreground" />
            </div>
          }
        >
          {children}
        </Suspense>
      </AuthGate>
    </AppShell>
  )
}
