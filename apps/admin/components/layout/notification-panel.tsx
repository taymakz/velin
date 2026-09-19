"use client"

import Link from "next/link"
import { ChevronRight, X } from "lucide-react"
import { CheckRead } from "reicon-react"

import { Badge } from "@workspace/ui/components/badge"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { Separator } from "@workspace/ui/components/separator"
import { Tip } from "@workspace/ui/components/tooltip"
import { cn } from "@workspace/ui/lib/utils"
import {
  useNotifications,
  type DisplayItem,
} from "@/components/layout/notification-store"
import type { NotificationTone } from "@workspace/ui/lib/fake-data"
import { toFa } from "@workspace/ui/lib/format"

/** Category chip colors: 600/15 in light mode, 400/15 in dark mode. */
const toneClasses: Record<NotificationTone, string> = {
  emerald: "bg-success/15 text-success dark:bg-success/15 dark:text-success",
  sky: "bg-sky-600/15 text-sky-600 dark:bg-sky-400/15 dark:text-sky-400",
  violet:
    "bg-violet-600/15 text-violet-600 dark:bg-violet-400/15 dark:text-violet-400",
  amber:
    "bg-amber-600/15 text-amber-600 dark:bg-amber-400/15 dark:text-amber-400",
  cyan: "bg-cyan-600/15 text-cyan-600 dark:bg-cyan-400/15 dark:text-cyan-400",
}

/** One shape for every row, whether or not it leads somewhere. */
const rowClass =
  "group/item flex w-full items-start gap-2.5 border-b border-border/50 px-3 py-2.5 text-start transition-colors last:border-b-0 hover:bg-accent/60"

/**
 * A single notification. Rows carrying a `href` are links to the record they
 * talk about (the customer, the order, the support chat) and show a chevron so
 * that is visible; rows without one are plain buttons that only mark
 * themselves read.
 */
function NotificationItemRow({
  item,
  onActivate,
}: {
  item: DisplayItem
  onActivate: (item: DisplayItem) => void
}) {
  const inner = (
    <>
      {/* Category icon chip (reicon, tone-colored) */}
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md [&_svg]:size-4",
          toneClasses[item.tone]
        )}
      >
        <item.icon size={16} />
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2">
          <span
            className={cn(
              "truncate text-sm",
              item.unread ? "font-medium" : "text-foreground/80"
            )}
          >
            {item.title}
          </span>
          {item.unread && (
            <>
              {/* The dot is decorative; the state is also carried by the
                  bolder title above and named here for screen readers -
                  never color alone. */}
              <span className="sr-only">خوانده‌نشده</span>
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-full bg-destructive"
              />
            </>
          )}
          <span className="ms-auto shrink-0 text-xss text-muted-foreground tabular-nums">
            {item.time}
          </span>
        </span>
        <span className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {item.body}
        </span>
      </span>

      {item.href && (
        <ChevronRight
          aria-hidden="true"
          className="size-3.5 shrink-0 self-center text-muted-foreground transition-transform group-hover/item:-translate-x-0.5 rtl:rotate-180"
        />
      )}
    </>
  )

  if (!item.href) {
    return (
      <button
        type="button"
        onClick={() => onActivate(item)}
        className={rowClass}
      >
        {inner}
      </button>
    )
  }

  return (
    <Link
      href={item.href}
      onClick={() => onActivate(item)}
      className={rowClass}
    >
      {inner}
    </Link>
  )
}

export function NotificationPanel({ onClose }: { onClose: () => void }) {
  const { items, unread, markOneRead, markAllRead } = useNotifications()

  /** Opening a notification reads it; a row that navigates also dismisses the
      panel so it isn't left hanging over the page it just opened. */
  const handleActivate = (item: DisplayItem) => {
    markOneRead(item.id)
    if (item.href) onClose()
  }

  return (
    <div className="w-full">
      {/* Header: title/badge on the left, mark-all-read + close together on the right */}
      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">اعلان‌ها</span>
          {unread > 0 && (
            <Badge className="border-transparent bg-destructive/10 text-xss text-destructive">
              {toFa(unread)} جدید
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1">
          {/* The panel renders in a popover portal; `Tip` carries its own
              delay, so it needs no provider out here. */}
          <Tip label="خواندن همه">
            <button
              type="button"
              aria-label="خواندن همه"
              onClick={markAllRead}
              disabled={unread === 0}
              className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4"
            >
              <CheckRead size={16} />
            </button>
          </Tip>
          <button
            type="button"
            aria-label="بستن اعلان‌ها"
            onClick={onClose}
            className="flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>
      <Separator />

      {/* Scrollable list with top/bottom scroll fades */}
      <div className="relative">
        <ScrollArea className="max-h-72">
          {items.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              همه را خوانده‌اید.
            </p>
          ) : (
            items.map((item) => (
              <NotificationItemRow
                key={item.id}
                item={item}
                onActivate={handleActivate}
              />
            ))
          )}
        </ScrollArea>
        {/* Scroll fades */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-5 bg-linear-to-b from-popover to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-5 bg-linear-to-t from-popover to-transparent"
        />
      </div>
    </div>
  )
}
