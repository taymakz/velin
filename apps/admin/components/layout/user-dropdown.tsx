"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { ArrowDown2, Bell, SearchNormal, Xmark } from "reicon-react"

import { ArrowBigUp } from "lucide-react"

import { Kbd } from "@workspace/ui/components/kbd"
import { Tip, TooltipProvider } from "@workspace/ui/components/tooltip"
import { NotificationPanel } from "@/components/layout/notification-panel"
import { useUnreadCount } from "@/components/layout/notification-store"
import { useSidebar } from "@workspace/ui/components/sidebar"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { toStorageUrl } from "@/lib/storage-url"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { currentUser } from "@workspace/ui/lib/fake-data"
import { toFa } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"
import { usePwaInstall } from "@/components/pwa-register"
import { useAuthStore } from "@/lib/stores/auth.store"
import { performLogout } from "@/components/auth/auth-bootstrap"

/**
 * The profile identity shown in the sidebar header + dropdown. Reads the
 * real authenticated user from the auth store (populated by the bootstrap
 * /me handshake); falls back to the demo identity only before the first
 * handshake settles so the silhouette never flashes empty.
 */
function useDisplayUser() {
  // Select the user object (stable reference) and derive display fields in
  // useMemo - returning a fresh object from the selector itself would
  // re-render on every store update.
  const user = useAuthStore((s) => s.user)
  return React.useMemo(() => {
    if (!user) return { ...currentUser, avatarUrl: null }
    const fullName =
      [user.firstName, user.lastName].filter(Boolean).join(" ") || user.phone
    const initials =
      [user.firstName?.[0], user.lastName?.[0]].filter(Boolean).join("") ||
      currentUser.initials
    return {
      name: fullName,
      phone: user.phone,
      initials,
      avatarUrl: user.avatarUrl,
    }
  }, [user])
}

function UserAvatar() {
  const displayUser = useDisplayUser()
  const avatarUrl = toStorageUrl(displayUser.avatarUrl)
  return (
    <Avatar className="size-5 rounded-full">
      {avatarUrl ? (
        <AvatarImage src={avatarUrl} alt={displayUser.name} />
      ) : null}
      <AvatarFallback className="text-background-1 rounded-full bg-foreground text-xss font-medium">
        {displayUser.initials}
      </AvatarFallback>
    </Avatar>
  )
}

function LogoutMenuItem() {
  const router = useRouter()
  const [leaving, setLeaving] = React.useState(false)

  const onLogout = React.useCallback(async () => {
    if (leaving) return
    setLeaving(true)
    try {
      await performLogout()
    } finally {
      setLeaving(false)
    }
    router.replace("/auth")
  }, [leaving, router])

  return (
    <DropdownMenuItem
      variant="destructive"
      disabled={leaving}
      onClick={() => void onLogout()}
    >
      <span className="flex-1 text-start">خروج از حساب</span>
      <span dir="ltr" className="ms-auto flex shrink-0 items-center gap-0.5">
        <Kbd size="sm">Alt</Kbd>
        <Kbd size="sm" aria-label="Shift">
          <ArrowBigUp className="size-2.5" />
        </Kbd>
        <Kbd size="sm">Q</Kbd>
      </span>
    </DropdownMenuItem>
  )
}

/** Linear-style kbd hint pinned to the row end (always LTR). */
function MenuHint({ children }: { children: React.ReactNode }) {
  return (
    <span dir="ltr" className="ms-auto flex shrink-0 items-center gap-1">
      {children}
    </span>
  )
}

function InstallAppMenuItem() {
  const { canInstall, install } = usePwaInstall()
  if (!canInstall) return null
  return (
    <DropdownMenuItem onClick={install}>
      <span className="flex-1 text-start">نصب اپلیکیشن</span>
    </DropdownMenuItem>
  )
}

function UserDropdown({ children }: { children: React.ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="flex min-w-0 items-center gap-1.5 rounded-md px-1 py-1 text-start transition-colors outline-none hover:bg-sidebar-accent focus-visible:bg-sidebar-accent data-popup-open:bg-sidebar-accent"
          />
        }
      >
        {children}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        side="bottom"
        sideOffset={6}
        className="w-60"
      >
        <DropdownMenuGroup>
          <DropdownMenuItem render={<Link href="/profile/general" />}>
            <span className="flex-1 text-start">تنظیمات</span>
            <MenuHint>
              <Kbd size="sm">G</Kbd>
              <span className="text-xss text-muted-foreground">then</span>
              <Kbd size="sm">S</Kbd>
            </MenuHint>
          </DropdownMenuItem>
          <InstallAppMenuItem />
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <LogoutMenuItem />
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function IconButton({
  label,
  onClick,
  className,
  children,
  tooltip = true,
}: {
  label: string
  onClick?: () => void
  className?: string
  children?: React.ReactNode
  /** Delayed bottom tooltip on hover. @default true */
  tooltip?: boolean
}) {
  const button = (
    <button
      type="button"
      aria-label={label}
      title={tooltip ? undefined : label}
      onClick={onClick}
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        className
      )}
    >
      {children}
    </button>
  )

  if (!tooltip) return button

  return (
    <Tip label={label} side="bottom">
      {button}
    </Tip>
  )
}

/** Bell with unread dot that opens the notifications panel in a popover
    anchored to it. Badge and panel read the same zustand store. */
function NotificationBell() {
  const [open, setOpen] = React.useState(false)
  const unread = useUnreadCount()

  // Demo ticker (badge animation showcase): on mount, count up to 5 over
  // ~10s - first tick after 2s, then one every 2s. Real unread wins: the
  // ticker only fills in while there is nothing real to show.
  const [demoCount, setDemoCount] = React.useState(0)
  React.useEffect(() => {
    const timers: number[] = []
    for (let i = 1; i <= 5; i += 1) {
      timers.push(window.setTimeout(() => setDemoCount(i), i * 2000))
    }
    return () => {
      for (const timer of timers) window.clearTimeout(timer)
    }
  }, [])
  const displayCount = unread > 0 ? unread : demoCount

  // Keyed by count below, so every tick remounts the badge and both the
  // slide and pop keyframes replay in full - no frame-timing tricks needed.

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tip label="اعلان‌ها" side="bottom">
        <PopoverTrigger
          render={
            <button
              type="button"
              aria-label={`اعلان‌ها${displayCount ? `، ${toFa(displayCount)} خوانده‌نشده` : ""}`}
              className="relative flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
            >
              <Bell size={16} />
              {displayCount > 0 && (
                <span key={displayCount} className="t-badge" data-open="true">
                  <span className="t-badge-dot min-w-3.5 rounded-full bg-destructive px-0.5 text-xss leading-3.5 font-medium text-white tabular-nums">
                    {toFa(displayCount)}
                  </span>
                </span>
              )}
            </button>
          }
        />
      </Tip>
      <PopoverContent
        align="end"
        side="bottom"
        sideOffset={6}
        className="w-80 overflow-hidden p-0 max-lg:w-[min(300px,calc(100vw-16px))]"
      >
        <NotificationPanel onClose={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  )
}

/** First item of the sidebar: profile (dropdown on click) with notification,
    search and a mobile-only close button pinned to the end of the row. */
export function SidebarProfileHeader({
  onOpenSearch,
}: {
  onOpenSearch: () => void
}) {
  const { setOpenMobile } = useSidebar()
  const displayUser = useDisplayUser()

  // One shared provider for the row: hovering straight from the bell to
  // search (or close) skips the delay, Base UI group-cohesion style.
  return (
    <TooltipProvider delay={600}>
      <div className="flex items-center justify-between gap-1 px-4 pt-4 pb-2">
        <UserDropdown>
          <UserAvatar />
          <span className="min-w-0 truncate text-xs">{displayUser.name}</span>
          <ArrowDown2 size={14} className="shrink-0 text-muted-foreground" />
        </UserDropdown>

        <div className="flex shrink-0 items-center gap-0.5">
          <NotificationBell />
          <IconButton label="جستجو" onClick={onOpenSearch}>
            <SearchNormal size={16} />
          </IconButton>
          <IconButton
            label="بستن نوار کناری"
            onClick={() => setOpenMobile(false)}
            className="lg:hidden"
          >
            <Xmark size={16} />
          </IconButton>
        </div>
      </div>
    </TooltipProvider>
  )
}
