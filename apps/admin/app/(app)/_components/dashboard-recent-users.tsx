"use client"

import {
  ButtonLink,
  ChevronSpreadIcon,
} from "@workspace/ui/components/button-link"
import Link from "next/link"
import { useSuspenseQuery } from "@tanstack/react-query"

import { useTimeAgo } from "@workspace/ui/hooks/use-time-ago"
import { formatDate } from "@workspace/ui/lib/persian-date"

import { queryStaleTimes } from "@/lib/query-config"
import { dashboardService } from "@/services/dashboard.service"

import { OpenTicketsCell, UserNameCell } from "../users/_components/users-table"
import { userIndex } from "../users/_data/users"
import { DashboardSectionError } from "./dashboard-section-error"
import { SectionErrorBoundary } from "./section-error-boundary"

function JoinedAt({ date }: { date: Date }) {
  const ago = useTimeAgo(date, { max: "month", updateInterval: 60_000 })
  return (
    <span
      title={formatDate(date, "yyyy/MM/dd HH:mm")}
      className="text-xs whitespace-nowrap text-muted-foreground"
    >
      {ago}
    </span>
  )
}

/** Last row (6 cols): newest signups - the exact user cell and ticket
    hover-card from the users page, minified to user / tickets / joined. */
export function DashboardRecentUsers() {
  return (
    <SectionErrorBoundary
      fallback={<DashboardSectionError label="کاربران اخیر" />}
    >
      <DashboardRecentUsersContent />
    </SectionErrorBoundary>
  )
}

function DashboardRecentUsersContent() {
  const { data } = useSuspenseQuery({
    queryKey: ["dashboard", "recent-users"],
    queryFn: () => dashboardService.recentUsers(),
    staleTime: queryStaleTimes.realtime,
  })

  return (
    <section
      aria-label="کاربران اخیر"
      className="flex h-full min-h-0 flex-col rounded-lg bg-card p-4 shadow-xs"
    >
      <div className="mb-1 flex items-center justify-between">
        <h2 className="text-sm font-medium">کاربران اخیر</h2>
        <ButtonLink
          href="/users"
          variant="link"
          size="sm"
          className="h-auto text-xs text-muted-foreground hover:text-foreground"
          trailingIcon={ChevronSpreadIcon}
        >
          مشاهده همه
        </ButtonLink>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] table-fixed text-right">
          <thead>
            <tr className="text-xss text-muted-foreground">
              <th scope="col" className="px-1 py-1 text-right font-normal">
                کاربر
              </th>
              <th
                scope="col"
                className="w-[20%] px-1 py-1 text-right font-normal"
              >
                تیکت‌ها
              </th>
              <th
                scope="col"
                className="w-[24%] px-1 py-1 text-right font-normal"
              >
                عضویت
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {data.map((user) => (
              <tr key={user.id}>
                <td className="px-1 py-2">
                  <UserNameCell user={user} />
                </td>
                <td className="px-1 py-2">
                  <OpenTicketsCell user={user} index={userIndex(user.id)} />
                </td>
                <td className="px-1 py-2">
                  <JoinedAt date={user.createdAt} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
