"use client"

// Application logs viewer - RTL table + row-click detail sheet.
// Chrome (headers, filters, pagination) is Persian; only technical values
// (ids, paths, methods, status codes) stay English/LTR mono.
// Filters live in the URL (nuqs) so views are shareable and survive reloads.

import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs"
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { toFa } from "@workspace/ui/lib/format"

import {
  applicationLogsService,
  type ApplicationLog,
  type ApplicationLogPage,
} from "@/services/application-logs.service"

import { AppLogDetailSheet } from "./app-log-detail-sheet"
import { LogRow } from "./log-row"
import { LogsToolbar } from "./logs-toolbar"

const PAGE_SIZE = 50

export function AppLogsTable() {
  const [filters, setFilters] = useQueryStates({
    severity: parseAsString,
    kind: parseAsString,
    page: parseAsInteger.withDefault(1),
  })
  const { severity, kind, page } = filters
  const [live, setLive] = useState(true)
  const [selected, setSelected] = useState<ApplicationLog | null>(null)

  // The list is filter/page-keyed and nuqs' shallow updates render outside
  // React transitions, so this table deliberately does NOT suspend: a filter
  // or page change keeps painting the previous result set (lastGood) while
  // the next fetch runs - the keepPreviousData feel without re-entering the
  // layout hold. Only the very first load shows a text row. Live tail keeps
  // polling either way.
  const { data } = useQuery({
    queryKey: ["application-logs", page, severity, kind],
    queryFn: () =>
      applicationLogsService.list({
        page,
        pageSize: PAGE_SIZE,
        severity: severity ?? undefined,
        kind: kind ?? undefined,
      }),
    // Live tail: poll while enabled so the table stays current.
    refetchInterval: live ? 10_000 : false,
    staleTime: 10_000,
  })

  const [lastGood, setLastGood] = useState<ApplicationLogPage | null>(null)
  useEffect(() => {
    if (data) setLastGood(data)
  }, [data])
  const view = data ?? lastGood

  const items: ApplicationLog[] = view?.items ?? []
  const total = view?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <LogsToolbar
        severity={severity}
        kind={kind}
        live={live}
        total={total}
        onFilterChange={(patch) => {
          // Changing a filter resets paging; page: null removes it from the URL.
          setFilters({ ...patch, page: null })
        }}
        onToggleLive={() => setLive((v) => !v)}
      />

      {/* Table - RTL chrome, LTR technical cells */}
      <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-xs/5">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-background-1/95 border-b border-border/60 text-muted-foreground">
                <th scope="col" className="px-4 py-2.5 text-right font-medium">
                  زمان
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">
                  سطح
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">
                  نوع
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">
                  پیام
                </th>
                <th scope="col" className="px-3 py-2.5 text-left font-medium">
                  مدت (ms)
                </th>
              </tr>
            </thead>
            <tbody>
              {!view ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-muted-foreground"
                  >
                    در حال بارگذاری…
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-sm text-muted-foreground"
                  >
                    لاگ برنامه‌ای یافت نشد.
                  </td>
                </tr>
              ) : (
                items.map((log) => (
                  <LogRow
                    key={log.id}
                    log={log}
                    selected={selected?.id === log.id}
                    onSelect={() => setSelected(log)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        <LogsFooter
          page={page}
          total={total}
          totalPages={totalPages}
          shown={items.length}
          onPageChange={(next) => setFilters({ page: next })}
        />
      </div>

      {/* Detail sheet */}
      {selected ? (
        <AppLogDetailSheet entry={selected} onClose={() => setSelected(null)} />
      ) : null}
    </div>
  )
}

function LogsFooter({
  page,
  total,
  totalPages,
  shown,
  onPageChange,
}: {
  page: number
  total: number
  totalPages: number
  shown: number
  onPageChange: (page: number) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-border/60 px-4 py-2.5">
      <p className="text-xss text-muted-foreground">
        نمایش {toFa(shown)} از {toFa(total)} لاگ · صفحه {toFa(page)} از{" "}
        {toFa(totalPages)} ·{" "}
        <span className="text-foreground/80">
          برای جزئیات روی ردیف کلیک کنید
        </span>
      </p>
      <div className="flex items-center gap-1.5">
        <Button
          size="icon-sm"
          variant="ghost"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          aria-label="صفحه قبل"
        >
          <ArrowRightIcon className="size-3.5" />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="صفحه بعد"
        >
          <ArrowLeftIcon className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}
