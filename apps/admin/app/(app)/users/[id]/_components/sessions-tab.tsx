"use client"

import * as React from "react"
import { LogOutIcon, MonitorSmartphoneIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { toastManager } from "@workspace/ui/components/toast"
import { useTimeAgo } from "@workspace/ui/hooks/use-time-ago"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"

import {
  PageShell,
  SectionCard,
  SectionGroup,
  SectionRow,
} from "@/components/section"

import { useUser } from "../../_data/user-store"
import { buildUserSessions, userIndex, type User } from "../../_data/users"

function SessionAge({ at }: { at: Date }) {
  const ago = useTimeAgo(at, { updateInterval: 60_000 })
  return (
    <span className="text-xs text-muted-foreground tabular-nums">
      {formatDate(at, "yyyy/MM/dd HH:mm")}
      {ago ? ` (${ago})` : ""}
    </span>
  )
}

/** Active sessions of one user with per-device and bulk termination. */
export function SessionsTab({ initialUser }: { initialUser: User }) {
  const user = useUser(initialUser.id, initialUser) ?? initialUser
  const index = userIndex(user.id)
  const all = React.useMemo(
    () => buildUserSessions(Number.isNaN(index) ? 0 : index),
    [index]
  )
  const [terminated, setTerminated] = React.useState<Set<string>>(new Set())
  const live = all.filter((s) => !terminated.has(s.id))
  const others = live.filter((s) => !s.current)

  const terminate = (sessionId: string, label: string) => {
    setTerminated((prev) => new Set(prev).add(sessionId))
    toastManager.add({ title: label, type: "success" })
  }

  return (
    <PageShell title="نشست‌ها" className="max-w-3xl">
      <SectionGroup
        title="نشست‌های فعال"
        description="دستگاه‌هایی که هم‌اکنون وارد حساب کاربر هستند."
      >
        <SectionCard>
          {live.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              نشست فعالی پیدا نشد.
            </p>
          ) : (
            live.map((session) => (
              <div key={session.id} className="flex items-center gap-3 p-4">
                <span
                  aria-hidden="true"
                  className={
                    session.current
                      ? "flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
                  }
                >
                  <MonitorSmartphoneIcon className="size-5" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <span className="truncate">
                      {session.device} - {session.browser}
                    </span>
                    {session.current ? (
                      <span className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xss text-emerald-600 dark:text-emerald-400">
                        جاری
                      </span>
                    ) : null}
                  </span>
                  <span
                    dir="ltr"
                    className="truncate text-right font-mono text-xs text-muted-foreground"
                  >
                    {session.ip} · {session.location}
                  </span>
                  <SessionAge at={session.lastActive} />
                </span>
                {session.current ? null : (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`خاتمه نشست ${session.device}`}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                    onClick={() => terminate(session.id, "نشست خاتمه یافت")}
                  >
                    <LogOutIcon />
                  </Button>
                )}
              </div>
            ))
          )}
          {others.length > 0 ? (
            // Stacked on small screens so the long action label never squeezes the count.
            <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm text-muted-foreground">
                {toFaNumber(others.length)} نشست دیگر
              </span>
              <Button
                size="sm"
                variant="destructive"
                leadingIcon={LogOutIcon}
                onClick={() => {
                  setTerminated(
                    (prev) => new Set([...prev, ...others.map((s) => s.id)])
                  )
                  toastManager.add({
                    title: "همه نشست‌های دیگر خاتمه یافتند",
                    type: "success",
                  })
                }}
              >
                خروج از همه دستگاه‌های دیگر
              </Button>
            </div>
          ) : null}
        </SectionCard>
      </SectionGroup>

      <SectionGroup title="خلاصه">
        <SectionCard>
          <SectionRow label="نشست‌های فعال">
            <span className="text-sm tabular-nums">
              {toFaNumber(live.length)}
            </span>
          </SectionRow>
          <SectionRow label="خاتمه‌یافته این نشست">
            <span className="text-sm tabular-nums">
              {toFaNumber(terminated.size)}
            </span>
          </SectionRow>
        </SectionCard>
      </SectionGroup>
    </PageShell>
  )
}
