"use client"

// Toolbar for the application-logs table: severity/kind filters, live toggle,
// and the entry count. RTL + Persian, matching the audit-logs page.

import { PauseIcon, PlayIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@workspace/ui/components/select"
import { toFa } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

import { KIND_LABELS, KINDS, SEVERITIES, SEVERITY_LABELS } from "./log-format"

export function LogsToolbar({
  severity,
  kind,
  live,
  total,
  onFilterChange,
  onToggleLive,
}: {
  severity: string | null
  kind: string | null
  live: boolean
  total: number
  onFilterChange: (patch: {
    severity?: string | null
    kind?: string | null
  }) => void
  onToggleLive: () => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={severity ?? "ALL"}
        onValueChange={(v) =>
          onFilterChange({
            severity: v === "ALL" || v == null ? null : (v as string),
          })
        }
      >
        <SelectTrigger
          aria-label="فیلتر بر اساس شدت"
          className="bg-background-1/40 w-40"
        >
          {severity ? (
            <span data-slot="select-value" className="min-w-0 truncate">
              {SEVERITY_LABELS[severity] ?? severity}
            </span>
          ) : (
            <span
              data-slot="select-value"
              className="min-w-0 truncate text-muted-foreground"
            >
              شدت
            </span>
          )}
        </SelectTrigger>
        <SelectContent dir="rtl">
          <SelectItem value="ALL">همه شدت‌ها</SelectItem>
          {SEVERITIES.map((s) => (
            <SelectItem key={s} value={s}>
              {SEVERITY_LABELS[s] ?? s}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={kind ?? "ALL"}
        onValueChange={(v) =>
          onFilterChange({
            kind: v === "ALL" || v == null ? null : (v as string),
          })
        }
      >
        <SelectTrigger
          aria-label="فیلتر بر اساس نوع"
          className="bg-background-1/40 w-36"
        >
          {kind ? (
            <span data-slot="select-value" className="min-w-0 truncate">
              {KIND_LABELS[kind] ?? kind}
            </span>
          ) : (
            <span
              data-slot="select-value"
              className="min-w-0 truncate text-muted-foreground"
            >
              نوع
            </span>
          )}
        </SelectTrigger>
        <SelectContent dir="rtl">
          <SelectItem value="ALL">همه نوع‌ها</SelectItem>
          {KINDS.map((k) => (
            <SelectItem key={k} value={k}>
              {KIND_LABELS[k] ?? k}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        leadingIcon={live ? PauseIcon : PlayIcon}
        size="sm"
        variant={live ? "default" : "outline"}
        onClick={onToggleLive}
        aria-label={live ? "توقف به‌روزرسانی زنده" : "شروع به‌روزرسانی زنده"}
      >
        {live ? `زنده (${toFa(10)} ثانیه)` : "متوقف"}
      </Button>

      <span className="ms-auto inline-flex items-center gap-2">
        <span
          className={cn(
            "size-1.5 rounded-full",
            live
              ? "bg-success motion-safe:animate-pulse"
              : "bg-muted-foreground/60"
          )}
        />
        <span className="text-xss text-muted-foreground tabular-nums">
          {toFa(total)} لاگ
        </span>
      </span>
    </div>
  )
}
