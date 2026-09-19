"use client"

import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { History } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { useTimeAgo } from "@workspace/ui/hooks/use-time-ago"
import { cn } from "@workspace/ui/lib/utils"
import { auditService, type AuditLog } from "@/services/audit.service"
import { translateAuditEvent } from "@/app/(app)/settings/audit-logs/_components/audit-logs-table"
import { queryStaleTimes } from "@/lib/query-config"
import { useAuthStore } from "@/lib/stores/auth.store"

const PAGE_SIZE = 20

const faDateTime = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Tehran",
})

function outcomeDot(outcome: AuditLog["outcome"]): string {
  switch (outcome) {
    case "SUCCESS":
      return "bg-success"
    case "FAILURE":
      return "bg-destructive"
    case "DENIED":
      return "bg-amber-500"
    default:
      return "bg-muted-foreground"
  }
}

function ActivityRow({ log }: { log: AuditLog }) {
  const ago = useTimeAgo(log.occurredAt)
  return (
    <li className="flex items-center gap-2 py-1.5">
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          outcomeDot(log.outcome)
        )}
      />
      <span className="min-w-0 flex-1 truncate text-xs">
        {log.actionLabel || translateAuditEvent(log.eventType)}
      </span>
      <span className="shrink-0 text-xss text-muted-foreground tabular-nums">
        {ago ?? faDateTime.format(new Date(log.occurredAt))}
      </span>
    </li>
  )
}

/**
 * Shell footer strip: the old help (?) affordance is now a history icon
 * that opens the current user's recent action logs (newest first, via the
 * audit API's actor filter) with a link to the full audit-logs page.
 */
export function ShellActivityFooter() {
  const userId = useAuthStore((s) => s.user?.id)

  const logsQuery = useQuery({
    queryKey: ["shell-activity", userId ?? "anon"],
    queryFn: () =>
      auditService.list({
        page: 1,
        pageSize: PAGE_SIZE,
        actorUserId: userId ?? undefined,
      }),
    staleTime: queryStaleTimes.frequent,
  })

  const items = logsQuery.data?.items ?? []

  return (
    <footer className="hidden h-8 shrink-0 items-center justify-end px-1.5 py-0.5 lg:flex">
      <Popover>
        <PopoverTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label="فعالیت‌های اخیر"
              className="size-7 rounded-full text-muted-foreground"
            />
          }
        >
          <History />
        </PopoverTrigger>
        <PopoverContent align="start" side="top" className="w-80 p-0">
          <p className="px-3 pt-3 pb-1 text-sm font-medium">
            فعالیت‌های اخیر شما
          </p>
          {logsQuery.isPending ? (
            <p className="px-3 py-4 text-center text-xs text-muted-foreground">
              در حال بارگذاری…
            </p>
          ) : logsQuery.isError || items.length === 0 ? (
            <p className="px-3 py-4 text-center text-xs text-muted-foreground">
              فعالیتی ثبت نشده است.
            </p>
          ) : (
            <ScrollArea className="max-h-72">
              <ul className="px-3 py-1">
                {items.map((log) => (
                  <ActivityRow key={log.id} log={log} />
                ))}
              </ul>
            </ScrollArea>
          )}
        </PopoverContent>
      </Popover>
    </footer>
  )
}
