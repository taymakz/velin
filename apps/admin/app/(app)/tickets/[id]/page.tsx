import Link from "next/link"
import { notFound } from "next/navigation"

import { PageHeader } from "@/components/layout/page-header"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import { formatTimeAgo } from "@workspace/ui/hooks/use-time-ago"
import { toFaNumber } from "@workspace/ui/lib/format"

import { TicketsChat } from "../_components/tickets-chat"
import { getChat } from "../_data/chats"
import { findTicketById } from "../../users/_data/users"

// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell - every page under (app) needs this opt-out.
export const instant = false

const dateFormatter = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "full",
  timeStyle: "short",
})

/** Shared `/tickets/[id]` route: Telegram-style chat ids open the chat
    shell, legacy ticket ids render the classic ticket detail. */
export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const chat = getChat(decodeURIComponent(id))
  if (chat) {
    return <TicketsChat chatId={chat.id} />
  }

  const ticket = findTicketById(decodeURIComponent(id))
  if (!ticket) notFound()

  return (
    <div className="flex min-h-full flex-col gap-6">
      <PageHeader title={`تیکت - ${ticket.title}`}>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/users" />}
        >
          بازگشت به کاربران
        </Button>
      </PageHeader>
      <div className="px-4 pb-6 lg:px-6">
        <Card>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <h2 className="font-medium">{ticket.title}</h2>
              <Badge
                variant={ticket.status === "open" ? "info" : "outline"}
                className="ms-auto"
              >
                {ticket.status === "open" ? "باز" : "در انتظار پاسخ"}
              </Badge>
            </div>
            <dl className="flex flex-col gap-2 text-sm">
              <div className="flex items-center justify-between border-b pb-2">
                <dt className="text-muted-foreground">شناسه تیکت</dt>
                <dd dir="ltr" className="font-mono text-xs">
                  {ticket.id}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b pb-2">
                <dt className="text-muted-foreground">تاریخ ثبت</dt>
                <dd>{dateFormatter.format(ticket.createdAt)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">آخرین به‌روزرسانی</dt>
                <dd>{formatTimeAgo(ticket.createdAt)}</dd>
              </div>
            </dl>
            <p className="rounded-lg bg-muted/60 p-3 text-sm leading-6">
              این یک تیکت نمایشی است - پس از اتصال به داده‌های واقعی، متن گفتگو
              و پاسخ پشتیبانی در همین صفحه نمایش داده می‌شود.
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {toFaNumber(3)} پیام در این تیکت
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
