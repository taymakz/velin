"use client"

import { AppLogo } from "@workspace/ui/components/app-logo"

/** Full-screen bootstrap screen shown while the /admin/auth/me handshake
    runs. Mirrors the real shell's silhouette (sidebar + inset content card +
    footer strip) so the swap to the live layout is seamless - no layout
    shift when the gate lifts. The `sidebar-collapse:` variants track the
    persisted sidebar state exactly like the real shell. */
export function BootstrapLoading() {
  return (
    <div
      role="status"
      aria-label="در حال بارگذاری"
      className="bg-background-1 fixed inset-0 z-50 flex overflow-hidden"
    >
      {/* Sidebar silhouette (w-64 = 16rem = --sidebar-width; hides when
          collapsed). Gated at lg like the real sidebar, which does not
          exist below that breakpoint. */}
      <div className="bg-background-1 hidden h-full w-64 shrink-0 flex-col lg:flex sidebar-collapse:w-0">
        <div className="px-4 pt-6 pb-2">
          <div className="h-5" />
        </div>
        <div className="min-h-0 flex-1 px-4 pt-4" />
        <div className="pb-5" />
      </div>

      {/* Content column with the same inset card + footer strip as the shell;
          the brand mark + status line sit at its center. */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="flex min-h-0 w-auto flex-1 items-center justify-center overflow-hidden rounded-none border-border/60 bg-background-2 lg:me-2 lg:mt-2 lg:rounded-xl lg:border lg:sidebar-collapse:ms-2">
          <div className="flex flex-col items-center gap-5">
            <AppLogo className="size-9" />
            <p className="text-xs text-muted-foreground motion-safe:animate-pulse">
              در حال بارگذاری فضای کاری شما…
            </p>
          </div>
        </div>
        <footer className="hidden h-8 shrink-0 lg:flex" />
      </div>
    </div>
  )
}
