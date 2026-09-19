"use client"

import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query"
import {
  CheckCircle2Icon,
  LogOutIcon,
  MonitorSmartphoneIcon,
  XIcon,
} from "lucide-react"

import { Button, type ButtonIcon } from "@workspace/ui/components/button"
import { toastManager } from "@workspace/ui/components/toast"
import { cn } from "@workspace/ui/lib/utils"

import { meService, type SessionRow } from "@/services/me.service"
import { parseUserAgent } from "@/lib/ua-parser"

import { SectionRow } from "@/components/section"

const SessionCloseIcon: ButtonIcon = ({ className, ...props }) => (
  <XIcon {...props} className={cn(className, "size-3")} />
)

const formatDateTime = (value: string | null) => {
  if (!value) return "-"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("fa-IR")
}

export function SecuritySessionsCard() {
  const queryClient = useQueryClient()

  // With useSuspenseQuery the (app) layout boundary holds the previous page
  // until the sessions land, so `data` is always the selected shape below.
  const sessionsQuery = useSuspenseQuery({
    queryKey: ["me", "sessions"],
    queryFn: () => meService.listSessions(),
    /** Current session first, matching the reference implementation. */
    select: (data) => ({
      currentSessionId: data.currentSessionId,
      sessions: [
        ...data.sessions.filter((s) => s.isCurrent),
        ...data.sessions.filter((s) => !s.isCurrent),
      ],
    }),
  })

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: ["me", "sessions"] })

  const terminate = useMutation({
    mutationFn: (sessionId: string) => meService.terminateSession(sessionId),
    onSuccess: () => {
      invalidate()
      toastManager.add({
        id: "session-terminated",
        title: "نشست حذف شد",
        type: "success",
      })
    },
    onError: (error: unknown) => {
      toastManager.add({
        id: "session-terminate-error",
        title: "خطا",
        description:
          error instanceof Error ? error.message : "حذف نشست ناموفق بود",
        type: "error",
      })
    },
  })

  const terminateAll = useMutation({
    mutationFn: () => meService.terminateAllSessions(),
    onSuccess: () => {
      invalidate()
      toastManager.add({
        id: "all-sessions-terminated",
        title: "همه نشست‌ها خاتمه یافتند",
        type: "success",
      })
    },
    onError: (error: unknown) => {
      toastManager.add({
        id: "all-sessions-terminate-error",
        title: "خطا",
        description:
          error instanceof Error ? error.message : "عملیات ناموفق بود",
        type: "error",
      })
    },
  })

  const sessions: SessionRow[] = sessionsQuery.data.sessions
  const currentSessionId = sessionsQuery.data.currentSessionId

  const busy = terminate.isPending || terminateAll.isPending

  // The current-session row is tinted green, so the divider sitting on top
  // of it is suppressed - whether that divider belongs to the header row
  // (current session listed first) or to the previous session row.
  const firstIsCurrent = sessions[0]?.id === currentSessionId
  const nextIsCurrent = (index: number) =>
    sessions[index + 1]?.id === currentSessionId

  return (
    <>
      <SectionRow
        label="نشست‌های فعال"
        className={firstIsCurrent ? "after:hidden" : undefined}
      >
        <Button
          leadingIcon={LogOutIcon}
          size="sm"
          variant="destructive"
          className="shrink-0"
          disabled={busy || sessions.length === 0}
          loading={terminateAll.isPending}
          onClick={() => terminateAll.mutate()}
        >
          خروج از همه
        </Button>
      </SectionRow>

      {sessions.length === 0 ? (
        <div className="p-8 text-center text-sm text-muted-foreground">
          نشست فعالی پیدا نشد.
        </div>
      ) : (
        sessions.map((session, index) => {
          const isCurrent = session.id === currentSessionId

          return (
            <div
              key={session.id}
              className={cn(
                "flex items-center gap-3 p-4",
                isCurrent && "bg-success/5",
                nextIsCurrent(index) && "after:hidden"
              )}
            >
              <div
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full",
                  isCurrent
                    ? "bg-success/15 text-success"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {isCurrent ? (
                  <CheckCircle2Icon className="size-4" />
                ) : (
                  <MonitorSmartphoneIcon className="size-4" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className="truncate text-right text-sm font-medium"
                    title={session.userAgent || undefined}
                    dir="ltr"
                  >
                    {session.userAgent
                      ? parseUserAgent(session.userAgent)
                      : (session.authMethod ?? "دستگاه نامشخص")}
                  </span>
                  {isCurrent ? (
                    <span className="shrink-0 text-xss text-muted-foreground">
                      این دستگاه
                    </span>
                  ) : null}
                </div>

                <div className="text-xs text-muted-foreground">
                  IP: {session.ipAddress || "-"} · آخرین فعالیت:{" "}
                  {formatDateTime(session.lastAccessAt)}
                </div>
              </div>

              {!isCurrent ? (
                <Button
                  leadingIcon={SessionCloseIcon}
                  size="sm"
                  variant="outline"
                  className="shrink-0 text-destructive hover:text-destructive"
                  loading={busy && terminate.variables === session.id}
                  onClick={() => terminate.mutate(session.id)}
                >
                  خروج
                </Button>
              ) : null}
            </div>
          )
        })
      )}
    </>
  )
}
