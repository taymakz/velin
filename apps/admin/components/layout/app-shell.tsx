"use client"

import * as React from "react"

import { AppSidebar } from "@/components/layout/app-sidebar"
import { AccountHotkeys } from "@/components/account-hotkeys"
import { DataSync } from "@/components/data-sync"
import { BootstrapLoading } from "@/components/auth/bootstrap-loading"
import {
  startAuthBootstrap,
  useAuthBootstrap,
} from "@/components/auth/auth-bootstrap"
import { CommandPalette } from "@/components/layout/command-palette"
import { ShellActivityFooter } from "@/components/layout/shell-activity"
import { matchesKey } from "@workspace/ui/lib/keyboard"
import { useSidebarPeekStore } from "@workspace/ui/lib/sidebar-peek-store"
import {
  SidebarInset,
  SidebarProvider,
  useSidebar,
} from "@workspace/ui/components/sidebar"
import { cn } from "@workspace/ui/lib/utils"

/** Dismisses the peek preview whenever the sidebar becomes expanded, so the
    overlay can't linger over the now-docked panel. */
function PeekDismissOnExpand() {
  const { state } = useSidebar()
  const setPeeking = useSidebarPeekStore((s) => s.setPeeking)

  React.useEffect(() => {
    if (state === "expanded") setPeeking(false)
  }, [state, setPeeking])

  return null
}

/** Start-edge hover zone that previews a hidden sidebar. Rendered only while
    the sidebar is collapsed, so grazing the edge over the docked panel can
    never dim the screen. Lives inside the provider to read sidebar state. */
function EdgeHoverZone() {
  const { state } = useSidebar()
  const setPeeking = useSidebarPeekStore((s) => s.setPeeking)
  if (state !== "collapsed") return null
  return (
    <div
      aria-hidden="true"
      onMouseEnter={() => setPeeking(true)}
      className="fixed inset-y-0 inset-s-0 z-30 hidden w-2 xl:block"
    />
  )
}

export function AppShell({
  defaultOpen = true,
  children,
}: {
  defaultOpen?: boolean
  children?: React.ReactNode
}) {
  return <AppShellInner defaultOpen={defaultOpen}>{children}</AppShellInner>
}

function AppShellInner({
  defaultOpen = true,
  children,
}: {
  defaultOpen?: boolean
  children?: React.ReactNode
}) {
  const booting = useAuthBootstrap()
  const [commandOpen, setCommandOpen] = React.useState(false)
  const peeking = useSidebarPeekStore((s) => s.peeking)
  const setPeeking = useSidebarPeekStore((s) => s.setPeeking)

  // The boot → content handoff: content stays mounted but hidden while the
  // auth handshake runs; `revealed` flips once it settles.
  const [revealed, setRevealed] = React.useState(!booting)
  React.useEffect(() => {
    if (booting || revealed) return
    // Deliberate one-shot sync set: the handshake can finish while the tab
    // is hidden (a slow dev compile, a background tab).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRevealed(true)
  }, [booting, revealed])

  // Real auth handshake (one-shot /admin/auth/me); content stays mounted
  // but hidden while it runs.
  React.useEffect(() => startAuthBootstrap(), [])

  // Escape dismisses the peek preview (never the pinned state).
  React.useEffect(() => {
    if (!peeking) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setPeeking(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [peeking, setPeeking])

  // So does the pointer leaving the browser window entirely: mouseleave on
  // <html> fires only for real viewport exits, not element transitions.
  React.useEffect(() => {
    if (!peeking) return
    const root = document.documentElement
    function onMouseLeave() {
      setPeeking(false)
    }
    root.addEventListener("mouseleave", onMouseLeave)
    return () => root.removeEventListener("mouseleave", onMouseLeave)
  }, [peeking, setPeeking])

  const handleOpenChange = React.useCallback((open: boolean) => {
    document.cookie = `sidebar-open=${open}; path=/; max-age=31536000; samesite=lax`
    document.documentElement.classList.toggle("sidebar-collapsed", !open)
  }, [])

  // Keep <html> in sync with the server-provided initial state (the inline
  // script normally handles this; this covers any edge where it did not run).
  React.useEffect(() => {
    document.documentElement.classList.toggle("sidebar-collapsed", !defaultOpen)
  }, [defaultOpen])

  // ⌘K / Ctrl+K opens the command palette
  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (matchesKey(event, "k") && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setCommandOpen((open) => !open)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <div className="flex h-svh overflow-hidden">
      {!revealed && <BootstrapLoading />}
      <SidebarProvider
        defaultOpen={defaultOpen}
        onOpenChange={handleOpenChange}
      >
        {/* Expanding the sidebar (icon click / Ctrl+B) dismisses the peek,
            so the overlay can't linger over the now-docked panel. */}
        <PeekDismissOnExpand />
        <EdgeHoverZone />
        {/* Skip link: first focusable element in the shell, hidden until
            focused. Lands on #main so keyboard users bypass the sidebar. */}
        <a
          href="#main"
          className="focus:bg-background-1 sr-only focus:not-sr-only focus:fixed focus:inset-s-2 focus:top-2 focus:z-50 focus:rounded-md focus:px-3 focus:py-1.5 focus:text-sm focus:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          پرش به محتوای اصلی
        </a>
        <div
          aria-hidden="true"
          onClick={() => setPeeking(false)}
          className={cn(
            // Peek overlay (collapsed + hover only): plain dim, no blur.
            // Above the sticky page header (z-30) so the whole page dims
            // uniformly; below the floating preview panel and its pin
            // toggle clone.
            "fixed inset-0 z-40 hidden bg-black/25 transition-opacity duration-(--sidebar-duration) ease-(--sidebar-ease) xl:block",
            peeking ? "opacity-100" : "pointer-events-none opacity-0"
          )}
        />
        <AppSidebar onOpenSearch={() => setCommandOpen(true)} />
        <div
          // z-0 walls the whole content subtree into its own stacking
          // context: without it, transformed/animated content (the pin
          // morph) and the sticky header compete in the root context and
          // can paint above the docked sidebar panel (z-40).
          className="relative z-0 flex min-w-0 flex-1 flex-col"
        >
          <SidebarInset className="flex min-h-0 w-auto flex-col overflow-hidden bg-background-2 transition-[margin] duration-(--sidebar-duration) ease-(--sidebar-ease) lg:me-2 lg:mt-2 lg:rounded-xl lg:border lg:border-border/60 lg:sidebar-collapse:ms-2">
            <main
              id="main"
              tabIndex={-1}
              className="content-scroll min-h-0 flex-1 overflow-y-auto outline-none"
            >
              {/* Children stay mounted (instant-navigation validation walks
                  the tree); the BootstrapLoading overlay hides them while
                  booting instead of omitting them. */}
              <div
                inert={!revealed}
                aria-hidden={!revealed}
                className={
                  revealed ? "visible min-h-full" : "invisible min-h-full"
                }
              >
                {children}
              </div>
            </main>
          </SidebarInset>
          {/* Same footer strip during bootstrap, just empty: keeps the
              layout identical so nothing shifts when content arrives. */}
          {!revealed ? (
            <footer className="hidden h-8 shrink-0 lg:flex" />
          ) : (
            <ShellActivityFooter />
          )}
        </div>
      </SidebarProvider>
      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
      <AccountHotkeys />
      <DataSync />
    </div>
  )
}
