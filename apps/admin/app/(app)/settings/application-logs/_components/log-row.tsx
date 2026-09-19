"use client"

// One application-log table row. Click or Enter/Space opens the detail sheet.
// Row is RTL; technical values (time, kind, method, path, status) stay LTR mono.

import { Badge } from "@workspace/ui/components/badge"
import { toFa } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

import type { ApplicationLog } from "@/services/application-logs.service"

import {
  KIND_LABELS,
  SEVERITY_LABELS,
  fmtTime,
  methodBadgeClass,
  sevOf,
  statusBadgeClass,
} from "./log-format"

export function LogRow({
  log,
  selected,
  onSelect,
}: {
  log: ApplicationLog
  selected: boolean
  onSelect: () => void
}) {
  const sev = sevOf(log.severity)
  const isError = log.severity === "ERROR"
  return (
    <tr
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onSelect()
        }
      }}
      tabIndex={0}
      aria-label={`لاگ ${log.requestId}`}
      data-selected={selected}
      className={cn(
        "cursor-pointer border-b border-border/30 transition-colors",
        isError
          ? "bg-destructive/4 hover:bg-destructive/8"
          : "hover:bg-foreground/3",
        "data-selected:bg-foreground/6"
      )}
    >
      <td className="px-4 py-2 whitespace-nowrap text-muted-foreground tabular-nums">
        {fmtTime(log.occurredAt)}
      </td>
      <td className="px-3 py-2">
        <span className="inline-flex items-center gap-1.5">
          <span className={cn("size-1.5 shrink-0 rounded-full", sev.dot)} />
          <span className={cn("text-xs", sev.label)}>
            {SEVERITY_LABELS[log.severity] ?? log.severity}
          </span>
        </span>
      </td>
      <td className="px-3 py-2 text-muted-foreground">
        <span dir="ltr" className="font-mono text-xss">
          {log.kind}
        </span>
        {KIND_LABELS[log.kind] !== log.kind ? (
          <span className="ms-1.5 text-xss">
            ({KIND_LABELS[log.kind] ?? log.kind})
          </span>
        ) : null}
      </td>
      <td className="max-w-md px-3 py-2">
        <span className="flex items-center gap-2">
          {sev.icon ? (
            <sev.icon
              className={cn(
                "size-3.5 shrink-0",
                log.severity === "ERROR" && "text-destructive",
                log.severity === "WARN" && "text-amber-500",
                log.severity === "INFO" && "text-sky-500/70"
              )}
            />
          ) : null}
          <span dir="ltr" className="truncate font-mono text-xss">
            {log.path || "-"}
          </span>
          {log.method ? (
            <Badge
              variant="outline"
              dir="ltr"
              className={cn(
                "shrink-0 font-mono text-xss",
                methodBadgeClass(log.method)
              )}
            >
              {log.method}
            </Badge>
          ) : null}
          {log.statusCode != null ? (
            <Badge
              variant="outline"
              dir="ltr"
              className={cn(
                "ms-auto shrink-0 font-mono text-xss",
                statusBadgeClass(log.statusCode)
              )}
            >
              {log.statusCode}
            </Badge>
          ) : null}
        </span>
      </td>
      <td
        className={cn(
          "px-3 py-2 text-left text-muted-foreground tabular-nums",
          (log.durationMs ?? 0) >= 1000 && "text-amber-600 dark:text-amber-400"
        )}
      >
        <span dir="ltr" className="font-mono text-xss">
          {log.durationMs != null ? toFa(log.durationMs) : ""}
        </span>
      </td>
    </tr>
  )
}
