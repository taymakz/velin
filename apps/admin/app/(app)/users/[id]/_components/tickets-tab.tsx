"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowUpLeftIcon, LifeBuoyIcon } from "lucide-react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"

import { PageShell, SectionCard, SectionGroup } from "@/components/section"

import { useUser } from "../../_data/user-store"
import {
  fetchUserTickets,
  listUserTickets,
  userIndex,
  type Ticket,
  type User,
} from "../../_data/users"

const PAGE_SIZE = 5

/** Open tickets of one user with deep links into the tickets area. The
    first page renders synchronously (deterministic mock data) so the tab
    never shows a skeleton stage - the route `loading.tsx` owns that. Only
    "load more" fetches, behind its own button spinner. */
export function TicketsTab({ initialUser }: { initialUser: User }) {
  const user = useUser(initialUser.id, initialUser) ?? initialUser
  const index = userIndex(user.id)
  const [loadingMore, setLoadingMore] = React.useState(false)

  const safeIndex = Number.isNaN(index) ? 0 : index

  type Cache = { id: string; items: Ticket[]; hasMore: boolean }
  const fresh = (): Cache => {
    const first = listUserTickets(safeIndex, user.openTickets, 0, PAGE_SIZE)
    return { id: user.id, items: first.items, hasMore: first.hasMore }
  }
  const [cache, setCache] = React.useState<Cache>(fresh)
  // Same user, new identity (route swap without remount): re-seed during
  // render instead of an effect, which would flash one frame of stale rows.
  if (cache.id !== user.id) setCache(fresh())
  const { items, hasMore } = cache

  const loadMore = async () => {
    if (loadingMore) return
    setLoadingMore(true)
    try {
      const res = await fetchUserTickets(
        safeIndex,
        user.openTickets,
        Math.floor(cache.items.length / PAGE_SIZE),
        PAGE_SIZE
      )
      setCache((prev) => ({
        ...prev,
        items: [...prev.items, ...res.items],
        hasMore: res.hasMore,
      }))
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <PageShell title="تیکت‌ها" className="max-w-3xl">
      <SectionGroup
        title={`تیکت‌های باز (${toFaNumber(user.openTickets)})`}
        description="برای پاسخ و بستن تیکت، وارد جزئیات آن شوید."
      >
        <SectionCard>
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-8 text-center">
              <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <LifeBuoyIcon className="size-5" />
              </span>
              <p className="text-sm text-muted-foreground">
                تیکت بازی برای این کاربر ثبت نشده است.
              </p>
            </div>
          ) : (
            items.map((ticket) => (
              <Link
                key={ticket.id}
                href={`/tickets/${ticket.id}`}
                className="flex items-center gap-3 p-4 transition-colors outline-none hover:bg-muted/50 focus-visible:bg-muted/50"
              >
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {ticket.title}
                </span>
                <Badge
                  variant={ticket.status === "open" ? "destructive" : "warning"}
                >
                  {ticket.status === "open" ? "باز" : "در انتظار"}
                </Badge>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {formatDate(ticket.createdAt, "yyyy/MM/dd")}
                </span>
              </Link>
            ))
          )}
          {hasMore ? (
            <div className="flex justify-center p-4">
              <Button
                size="sm"
                variant="outline"
                loading={loadingMore}
                onClick={() => void loadMore()}
              >
                نمایش بیشتر
              </Button>
            </div>
          ) : null}
          <div className="flex justify-end p-4">
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              leadingIcon={ArrowUpLeftIcon}
              render={<Link href="/tickets" />}
            >
              مدیریت در تیکت‌ها
            </Button>
          </div>
        </SectionCard>
      </SectionGroup>
    </PageShell>
  )
}
