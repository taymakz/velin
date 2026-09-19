"use client"

// Real notification state, backed by the admin API (list + mark-read) and
// kept live by the WebSocket stream in notification-stream.tsx, which
// invalidates the ["notifications"] query whenever the backend pushes an
// event. Both the sidebar bell and the panel read this single source.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  BagShopping,
  Banknote,
  Flag,
  Sale,
  ShieldUser as ShieldUserIcon,
  Ticket,
  User,
  type IconComponent,
} from "reicon-react"

import { queryStaleTimes } from "@/lib/query-config"
import { parseUserAgent } from "@/lib/ua-parser"
import {
  meService,
  type NotificationRow,
  type NotificationType,
} from "@/services/me.service"
import type { NotificationTone } from "@workspace/ui/lib/fake-data"

// Module-level formatter: constructing Intl formatters per call is the
// expensive part.
const faNum = new Intl.NumberFormat("fa-IR")

export type DisplayItem = {
  id: string
  title: string
  body: string
  unread: boolean
  /** Persian relative time, e.g. «5 دقیقه پیش». */
  time: string
  /** reicon component, rendered as `<Icon size={16} />`. */
  icon: IconComponent
  tone: NotificationTone
  /** Row destination - `null` for informational rows that go nowhere. */
  href: string | null
}

/**
 * Chip icon and tone per notification category, so a purchase, a new customer
 * and a support message are told apart at a glance rather than sharing one
 * generic bell. Tones are reused where the palette runs out (five tones, seven
 * categories).
 */
const TYPE_VISUALS: Record<
  NotificationType,
  { icon: IconComponent; tone: NotificationTone }
> = {
  SYSTEM: { icon: ShieldUserIcon, tone: "sky" },
  USER: { icon: User, tone: "emerald" },
  ORDER: { icon: BagShopping, tone: "violet" },
  PAYMENT: { icon: Banknote, tone: "amber" },
  TICKET: { icon: Ticket, tone: "cyan" },
  MODERATION: { icon: Flag, tone: "amber" },
  PROMOTION: { icon: Sale, tone: "violet" },
}

/** Backend titles are English catalog strings; render the Persian label when
    the title is one of them, otherwise show the title as-is. */
const TITLE_LABELS: Record<string, string> = {
  "New sign-in to your account": "ورود جدید به حساب شما",
}

/** Sign-in body: "Chrome 152 · Windows 10 · IP 1.2.3.4" from metadata's raw
    user agent (parsed like the security-sessions card). Legacy rows stored
    "IP x · <raw UA>" in body - parse those too. */
function loginBody(row: NotificationRow): string {
  const meta = row.metadata as { ip?: string; userAgent?: string } | null
  let ua = meta?.userAgent
  let ip = meta?.ip

  if (!ua && row.body) {
    const [maybeIp = "", ...rest] = row.body.split(" · ")
    if (rest.length > 0) {
      ip = ip || maybeIp.replace(/^IP /, "")
      ua = rest.join(" · ")
    }
  }

  const parts: string[] = []
  if (ua) parts.push(parseUserAgent(ua))
  if (ip) parts.push(`IP ${ip}`)
  return parts.join(" · ") || row.body || ""
}

function itemOf(row: NotificationRow): DisplayItem {
  const kind = (row.metadata as { kind?: string } | null)?.kind
  const isLogin = kind === "login" || row.type === "SYSTEM"
  const minutes = Math.max(
    0,
    Math.round((Date.now() - new Date(row.createdAt).getTime()) / 60_000)
  )
  let time: string
  if (minutes < 1) time = "همین حالا"
  else if (minutes < 60) time = `${faNum.format(minutes)} دقیقه پیش`
  else if (minutes < 60 * 24)
    time = `${faNum.format(Math.floor(minutes / 60))} ساعت پیش`
  else time = `${faNum.format(Math.floor(minutes / (60 * 24)))} روز پیش`

  // Fall back rather than index blindly: the demo DB persists in localStorage,
  // so a row written before a category existed can still be in there.
  const visuals = TYPE_VISUALS[row.type] ?? TYPE_VISUALS.SYSTEM

  return {
    id: row.id,
    title: TITLE_LABELS[row.title] ?? row.title,
    body: isLogin ? loginBody(row) : (row.body ?? ""),
    unread: !row.isRead,
    time,
    icon: visuals.icon,
    tone: visuals.tone,
    href: row.linkUrl,
  }
}

export function useNotificationsQuery() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const page = await meService.listNotifications({ page: 1, pageSize: 20 })
      return { items: page.items.map(itemOf), unreadCount: page.unreadCount }
    },
    staleTime: queryStaleTimes.frequent,
  })
}

/** Unread count for badges and the document-title prefix. */
export function useUnreadCount() {
  const { data } = useNotificationsQuery()
  return data?.unreadCount ?? 0
}

export function useNotifications() {
  const queryClient = useQueryClient()
  const query = useNotificationsQuery()

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: ["notifications"] })

  const markOneRead = useMutation({
    mutationFn: (id: string) => meService.markNotificationRead(id),
    // Optimistic: flip the row immediately, roll back on failure.
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["notifications"] })
      const prev = queryClient.getQueryData<{
        items: DisplayItem[]
        unreadCount: number
      }>(["notifications"])
      if (prev) {
        queryClient.setQueryData(["notifications"], {
          items: prev.items.map((n) =>
            n.id === id ? { ...n, unread: false } : n
          ),
          unreadCount: Math.max(
            0,
            prev.unreadCount -
              (prev.items.find((n) => n.id === id)?.unread ? 1 : 0)
          ),
        })
      }
      return { prev }
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(["notifications"], ctx.prev)
    },
    onSettled: invalidate,
  })

  const markAllRead = useMutation({
    mutationFn: () => meService.markAllNotificationsRead(),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["notifications"] })
      const prev = queryClient.getQueryData<{
        items: DisplayItem[]
        unreadCount: number
      }>(["notifications"])
      if (prev) {
        queryClient.setQueryData(["notifications"], {
          items: prev.items.map((n) => ({ ...n, unread: false })),
          unreadCount: 0,
        })
      }
      return { prev }
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(["notifications"], ctx.prev)
    },
    onSettled: invalidate,
  })

  return {
    items: query.data?.items ?? [],
    unread: query.data?.unreadCount ?? 0,
    isLoading: query.isLoading,
    markOneRead: (id: string) => void markOneRead.mutate(id),
    markAllRead: () => void markAllRead.mutate(),
  }
}
