"use client"

// Detail sheet for a single application log entry.
// RTL chrome with Persian labels; technical values stay LTR mono.

import { MonitorSmartphoneIcon } from "lucide-react"

import { Badge } from "@workspace/ui/components/badge"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { toFa } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

import { parseUserAgent } from "@/lib/ua-parser"
import type { ApplicationLog } from "@/services/application-logs.service"

import {
  SEVERITY_LABELS,
  fmtDate,
  parseContext,
  sevOf,
  statusBadgeClass,
} from "./log-format"

export function AppLogDetailSheet({
  entry,
  onClose,
}: {
  entry: ApplicationLog
  onClose: () => void
}) {
  const sev = sevOf(entry.severity)
  const contextPairs = parseContext(entry.context)

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent dir="rtl" side="start" className="max-w-xl p-0">
        <SheetHeader className="border-b border-border/60 px-6 py-4 text-right">
          <SheetTitle className="flex items-center gap-2 text-sm">
            <span className={cn("size-1.5 shrink-0 rounded-full", sev.dot)} />
            <span className={cn("text-xs", sev.label)}>
              {SEVERITY_LABELS[entry.severity] ?? entry.severity}
            </span>
            {entry.statusCode != null ? (
              <Badge
                variant="outline"
                dir="ltr"
                className={cn(
                  "font-mono text-xss",
                  statusBadgeClass(entry.statusCode)
                )}
              >
                {entry.statusCode}
              </Badge>
            ) : null}
          </SheetTitle>
          <p className="text-xss text-muted-foreground">
            {fmtDate(entry.occurredAt)} ·{" "}
            <span dir="ltr" className="font-mono text-xss">
              {entry.service} · {entry.requestId}
            </span>
          </p>
        </SheetHeader>

        <div className="flex flex-col gap-6 overflow-y-auto px-6 py-6">
          <DetailSection title="پیام">
            <pre
              dir="ltr"
              className="rounded-md border border-border/60 bg-foreground/3 p-3 text-left font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground/90"
            >
              {entry.message ||
                `${entry.method || ""} ${entry.path || ""}`.trim()}
            </pre>
          </DetailSection>

          <DetailSection title="شناسه‌ها">
            <KeyVal label="درخواست" value={entry.requestId} mono />
            {entry.correlationId ? (
              <KeyVal label="همبستگی" value={entry.correlationId} mono />
            ) : null}
            <KeyVal
              label="سرویس"
              value={`${entry.service} · ${entry.environment}`}
              mono
            />
            {entry.actorUserId ? (
              <KeyVal label="عامل" value={entry.actorUserId} mono />
            ) : null}
          </DetailSection>

          <DetailSection title="درخواست">
            {contextPairs.length > 0 ? (
              contextPairs.map((c) => (
                <KeyVal key={c.label} label={c.label} value={c.value} mono />
              ))
            ) : (
              <>
                <KeyVal label="متد" value={entry.method || "-"} mono />
                <KeyVal label="مسیر" value={entry.path || "-"} mono />
              </>
            )}
            <KeyVal
              label="وضعیت"
              value={entry.statusCode != null ? toFa(entry.statusCode) : "-"}
            />
            <KeyVal
              label="مدت‌زمان"
              value={`${toFa(entry.durationMs ?? 0)} میلی‌ثانیه`}
            />
            {entry.ipAddress ? (
              <KeyVal label="آی‌پی" value={entry.ipAddress} mono />
            ) : null}
            {entry.userAgent ? (
              <div
                dir="ltr"
                className="rounded-md border border-border/60 px-2 py-1.5 text-left"
                title={entry.userAgent}
              >
                <div className="flex items-center gap-1.5">
                  <MonitorSmartphoneIcon className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate font-mono text-xs">
                    {parseUserAgent(entry.userAgent)}
                  </span>
                </div>
                <p
                  className="mt-1 truncate font-mono text-xss text-muted-foreground/70"
                  title={entry.userAgent}
                >
                  {entry.userAgent}
                </p>
              </div>
            ) : null}
          </DetailSection>
        </div>
      </SheetContent>
    </Sheet>
  )
}

function DetailSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-medium text-muted-foreground">
        {title}
      </h3>
      <div className="flex flex-col gap-1.5">{children}</div>
    </section>
  )
}

function KeyVal({
  label,
  value,
  mono,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="group flex items-baseline justify-between gap-3 rounded-md px-2 py-1 transition-colors hover:bg-foreground/3">
      <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
      <span
        className={cn(
          "max-w-65 truncate text-left text-foreground/90",
          mono ? "font-mono text-xs" : "text-xs"
        )}
        dir="ltr"
      >
        {value}
      </span>
    </div>
  )
}
