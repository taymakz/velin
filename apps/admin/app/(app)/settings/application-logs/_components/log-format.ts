// Shared formatting + severity helpers for the application-logs UI.

import { AlertTriangleIcon, InfoIcon, XCircleIcon } from "lucide-react"

export const SEVERITIES = ["DEBUG", "INFO", "WARN", "ERROR"] as const
export const SEVERITY_LABELS: Record<string, string> = {
  DEBUG: "اشکال‌زدایی",
  INFO: "اطلاع",
  WARN: "هشدار",
  ERROR: "خطا",
}
export const KINDS = [
  "HTTP",
  "WS",
  "JOB",
  "CRON",
  "SYSTEM",
  "INTERNAL",
  "CLI",
] as const
/** One accent color per HTTP method, used by the method badge. */
export const METHOD_BADGE_CLASS: Record<string, string> = {
  GET: "text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/8",
  POST: "text-sky-600 dark:text-sky-400 border-sky-500/30 bg-sky-500/8",
  PUT: "text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/8",
  PATCH:
    "text-violet-600 dark:text-violet-400 border-violet-500/30 bg-violet-500/8",
  DELETE: "text-destructive border-destructive/30 bg-destructive/8",
  HEAD: "text-muted-foreground border-border bg-muted/40",
  OPTIONS: "text-muted-foreground border-border bg-muted/40",
}

export function methodBadgeClass(method: string | null | undefined) {
  if (!method) return "text-muted-foreground border-border bg-muted/40"
  return METHOD_BADGE_CLASS[method.toUpperCase()] ?? METHOD_BADGE_CLASS.HEAD
}

export const KIND_LABELS: Record<string, string> = {
  HTTP: "HTTP",
  WS: "وب‌سوکت",
  JOB: "جاب",
  CRON: "کرون",
  SYSTEM: "سیستم",
  INTERNAL: "داخلی",
  CLI: "خط فرمان",
}

export const SEV: Record<
  string,
  { dot: string; label: string; icon: typeof InfoIcon | null }
> = {
  DEBUG: {
    dot: "bg-muted-foreground/40",
    label: "text-muted-foreground",
    icon: null,
  },
  INFO: {
    dot: "bg-sky-500",
    label: "text-sky-600 dark:text-sky-400",
    icon: InfoIcon,
  },
  WARN: {
    dot: "bg-amber-500",
    label: "text-amber-600 dark:text-amber-400",
    icon: AlertTriangleIcon,
  },
  ERROR: {
    dot: "bg-destructive",
    label: "text-destructive",
    icon: XCircleIcon,
  },
}

export function sevOf(s: string) {
  return (
    SEV[s] ?? {
      dot: "bg-muted-foreground/40",
      label: "text-muted-foreground",
      icon: null,
    }
  )
}

/** Badge frame color per status family: 2xx success, 4xx amber, 5xx destructive. */
export function statusBadgeClass(code: number | null) {
  if (code == null) return ""
  if (code >= 500) return "border-destructive/30 text-destructive"
  if (code >= 400)
    return "border-amber-500/40 text-amber-600 dark:text-amber-400"
  return "border-success/30 text-success"
}

// Module-level formatters: constructing Intl formatters is the expensive part,
// and the explicit timeZone keeps SSR and client output identical.
const faDate = new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Tehran" })
const faTime = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
})

export function fmtDate(iso: string) {
  return faDate.format(new Date(iso))
}

export function fmtTime(iso: string) {
  return faTime.format(new Date(iso))
}

export type CtxPair = { label: string; value: string }

export function parseContext(raw: string | null): CtxPair[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>
    return Object.entries(parsed).map(([label, value]) => ({
      label,
      value: String(value),
    }))
  } catch {
    return []
  }
}
