"use client"

import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CircleCheckIcon,
  CircleSlashIcon,
  CircleXIcon,
  KeyRoundIcon,
  LogInIcon,
  LogOutIcon,
  PencilIcon,
  PhoneIcon,
  PlusIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  TagIcon,
  Trash2Icon,
  UserMinusIcon,
  UserPlusIcon,
  UserRoundIcon,
  type LucideIcon,
} from "lucide-react"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@workspace/ui/components/select"
import { toFa } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"
import { queryStaleTimes } from "@/lib/query-config"
import {
  auditService,
  type AuditLog,
  type AuditLogPage,
} from "@/services/audit.service"

const PAGE_SIZE = 25

/** Canonical catalog - backend sends dot-notation (auth.login.password).
    Legacy UPPER_SNAKE aliases kept so old URLs/filters still translate. */
const EVENT_LABELS: Record<string, string> = {
  // ── auth / login ──
  "auth.login.success": "ورود موفق",
  "auth.login.check": "بررسی ورود",
  "auth.login.request": "درخواست کد ورود",
  "auth.login.password": "ورود با رمز عبور",
  "auth.login.otp": "ورود با کد یک‌بارمصرف",
  "auth.login.otp.verify": "ورود با کد یک‌بارمصرف",
  "auth.login.mfa": "ورود دومرحله‌ای",
  "auth.login.mfa.backup": "ورود با کد پشتیبان",
  "auth.login.backup": "ورود با کد پشتیبان",
  "auth.logout": "خروج از حساب",
  // ── password / phone ──
  "auth.password.update": "تغییر رمز عبور",
  "auth.password.reset.request": "درخواست بازیابی رمز",
  "auth.password.reset.verify": "تأیید بازیابی رمز",
  "auth.phone.change.request": "درخواست تغییر شماره",
  "auth.phone.change.verify": "تأیید تغییر شماره",
  "auth.permission.denied": "دسترسی غیرمجاز",
  "auth.user.updated": "ویرایش کاربر",
  "admin.user.updated": "ویرایش کاربر",
  // ── rbac ──
  "rbac.role.create": "ایجاد نقش",
  "rbac.role.created": "ایجاد نقش",
  "rbac.role.update": "ویرایش نقش",
  "rbac.role.updated": "ویرایش نقش",
  "rbac.role.delete": "حذف نقش",
  "rbac.role.deleted": "حذف نقش",
  "rbac.role.permissions.update": "ویرایش دسترسی‌های نقش",
  "rbac.role.permissions.updated": "ویرایش دسترسی‌های نقش",
  "rbac.role.assign": "تخصیص نقش",
  "rbac.role.assigned": "تخصیص نقش",
  "rbac.role.revoke": "لغو نقش",
  "rbac.role.revoked": "لغو نقش",
  // ── legacy aliases (UPPER_SNAKE) ──
  ADMIN_LOGIN_SUCCESS: "ورود موفق",
  ADMIN_LOGIN_CHECK: "بررسی ورود",
  ADMIN_LOGIN_REQUEST: "درخواست کد ورود",
  ADMIN_LOGIN_PASSWORD: "ورود با رمز عبور",
  ADMIN_LOGIN_OTP_VERIFY: "ورود با کد یک‌بارمصرف",
  ADMIN_LOGIN_MFA: "ورود دومرحله‌ای",
  ADMIN_LOGIN_MFA_BACKUP: "ورود با کد پشتیبان",
  ADMIN_LOGOUT: "خروج از حساب",
  ADMIN_PASSWORD_UPDATE: "تغییر رمز عبور",
  ADMIN_PASSWORD_RESET_REQUEST: "درخواست بازیابی رمز",
  ADMIN_PASSWORD_RESET_VERIFY: "تأیید بازیابی رمز",
  ADMIN_PHONE_CHANGE_REQUEST: "درخواست تغییر شماره",
  ADMIN_PHONE_CHANGE_VERIFY: "تأیید تغییر شماره",
  ADMIN_PERMISSION_DENIED: "دسترسی غیرمجاز",
  ADMIN_USER_UPDATED: "ویرایش کاربر",
  RBAC_ROLE_CREATED: "ایجاد نقش",
  RBAC_ROLE_UPDATED: "ویرایش نقش",
  RBAC_ROLE_DELETED: "حذف نقش",
  RBAC_ROLE_PERMISSIONS_UPDATED: "ویرایش دسترسی‌های نقش",
  RBAC_ROLE_ASSIGNED: "تخصیص نقش",
  RBAC_ROLE_REVOKED: "لغو نقش",
}

/** Word-level Persian fallback so unknown dot-codes never render English. */
const EVENT_SEGMENT_FA: Record<string, string> = {
  auth: "احراز هویت",
  admin: "مدیر",
  login: "ورود",
  logout: "خروج",
  password: "رمز عبور",
  otp: "کد یک‌بارمصرف",
  mfa: "دومرحله‌ای",
  backup: "پشتیبان",
  request: "درخواست",
  verify: "تأیید",
  check: "بررسی",
  success: "موفق",
  update: "ویرایش",
  updated: "ویرایش",
  create: "ایجاد",
  created: "ایجاد",
  delete: "حذف",
  deleted: "حذف",
  role: "نقش",
  rbac: "دسترسی",
  permissions: "دسترسی‌ها",
  permission: "دسترسی",
  assign: "تخصیص",
  assigned: "تخصیص",
  revoke: "لغو",
  revoked: "لغو",
  user: "کاربر",
  phone: "شماره",
  change: "تغییر",
  reset: "بازیابی",
  denied: "غیرمجاز",
}

const OUTCOME_LABELS: Record<string, string> = {
  SUCCESS: "موفق",
  FAILURE: "ناموفق",
  DENIED: "رد شده",
}

function eventLabel(type: string | null): string {
  if (!type) return "-"
  const key = type.trim()
  const direct = EVENT_LABELS[key] ?? EVENT_LABELS[key.toUpperCase()]
  if (direct) return direct
  // Fallback: translate known dot/underscore segments to Persian so the UI
  // never shows raw English (e.g. auth.login.password → ورود رمز عبور).
  const parts = key
    .split(/[._-]+/)
    .map((p) => EVENT_SEGMENT_FA[p.toLowerCase()])
    .filter(Boolean)
  // Drop the generic "احراز هویت" prefix - the action words carry the meaning.
  const meaningful = parts.filter((p) => p !== EVENT_SEGMENT_FA.auth)
  const label = (meaningful.length > 0 ? meaningful : parts).join(" ")
  return label || "رویداد سیستمی"
}

/** Translator for audit event types - Persian label, raw code as fallback. */
// Non-component export in a component file is the established pattern here;
// Fast Refresh tradeoff accepted (pure function, no hook state in this file).
// eslint-disable-next-line react-doctor/only-export-components
export function translateAuditEvent(type: string | null): string {
  return eventLabel(type)
}

type EventBadgeMeta = { icon: LucideIcon; className: string }

const SUCCESS_BADGE = "gap-1.5 border-success/30 text-success"
const DESTRUCTIVE_BADGE = "gap-1.5 border-destructive/30 text-destructive"
const AMBER_BADGE =
  "gap-1.5 border-amber-500/40 text-amber-600 dark:text-amber-400"
const SKY_BADGE = "gap-1.5 border-sky-500/30 text-sky-600 dark:text-sky-400"
const VIOLET_BADGE =
  "gap-1.5 border-violet-500/30 text-violet-600 dark:text-violet-400"
const MUTED_BADGE = "gap-1.5 text-muted-foreground"

/** One badge style per event_type - grouped by domain so the table scans.
    Both dot-notation and legacy keys resolve to the same style. */
const EVENT_BADGE_META: Record<string, EventBadgeMeta> = {
  "auth.login.success": { icon: CircleCheckIcon, className: SUCCESS_BADGE },
  "auth.login.check": { icon: LogInIcon, className: SKY_BADGE },
  "auth.login.request": { icon: LogInIcon, className: SKY_BADGE },
  "auth.login.password": { icon: LogInIcon, className: SKY_BADGE },
  "auth.login.otp": { icon: KeyRoundIcon, className: SKY_BADGE },
  "auth.login.otp.verify": { icon: KeyRoundIcon, className: SKY_BADGE },
  "auth.login.mfa": { icon: KeyRoundIcon, className: VIOLET_BADGE },
  "auth.login.mfa.backup": { icon: KeyRoundIcon, className: AMBER_BADGE },
  "auth.login.backup": { icon: KeyRoundIcon, className: AMBER_BADGE },
  "auth.logout": { icon: LogOutIcon, className: MUTED_BADGE },
  "auth.password.update": { icon: KeyRoundIcon, className: AMBER_BADGE },
  "auth.password.reset.request": { icon: KeyRoundIcon, className: AMBER_BADGE },
  "auth.password.reset.verify": { icon: KeyRoundIcon, className: AMBER_BADGE },
  "auth.phone.change.request": { icon: PhoneIcon, className: VIOLET_BADGE },
  "auth.phone.change.verify": { icon: PhoneIcon, className: VIOLET_BADGE },
  "auth.permission.denied": {
    icon: ShieldAlertIcon,
    className: DESTRUCTIVE_BADGE,
  },
  "auth.user.updated": { icon: UserRoundIcon, className: SKY_BADGE },
  "admin.user.updated": { icon: UserRoundIcon, className: SKY_BADGE },
  "rbac.role.create": { icon: PlusIcon, className: SUCCESS_BADGE },
  "rbac.role.created": { icon: PlusIcon, className: SUCCESS_BADGE },
  "rbac.role.update": { icon: PencilIcon, className: SKY_BADGE },
  "rbac.role.updated": { icon: PencilIcon, className: SKY_BADGE },
  "rbac.role.delete": { icon: Trash2Icon, className: DESTRUCTIVE_BADGE },
  "rbac.role.deleted": { icon: Trash2Icon, className: DESTRUCTIVE_BADGE },
  "rbac.role.permissions.update": {
    icon: ShieldCheckIcon,
    className: VIOLET_BADGE,
  },
  "rbac.role.permissions.updated": {
    icon: ShieldCheckIcon,
    className: VIOLET_BADGE,
  },
  "rbac.role.assign": { icon: UserPlusIcon, className: SUCCESS_BADGE },
  "rbac.role.assigned": { icon: UserPlusIcon, className: SUCCESS_BADGE },
  "rbac.role.revoke": { icon: UserMinusIcon, className: AMBER_BADGE },
  "rbac.role.revoked": { icon: UserMinusIcon, className: AMBER_BADGE },
  ADMIN_LOGIN_SUCCESS: { icon: CircleCheckIcon, className: SUCCESS_BADGE },
  ADMIN_LOGIN_CHECK: { icon: LogInIcon, className: SKY_BADGE },
  ADMIN_LOGIN_REQUEST: { icon: LogInIcon, className: SKY_BADGE },
  ADMIN_LOGIN_PASSWORD: { icon: LogInIcon, className: SKY_BADGE },
  ADMIN_LOGIN_OTP_VERIFY: { icon: KeyRoundIcon, className: SKY_BADGE },
  ADMIN_LOGIN_MFA: { icon: KeyRoundIcon, className: VIOLET_BADGE },
  ADMIN_LOGIN_MFA_BACKUP: { icon: KeyRoundIcon, className: AMBER_BADGE },
  ADMIN_LOGOUT: { icon: LogOutIcon, className: MUTED_BADGE },
  ADMIN_PASSWORD_UPDATE: { icon: KeyRoundIcon, className: AMBER_BADGE },
  ADMIN_PASSWORD_RESET_REQUEST: { icon: KeyRoundIcon, className: AMBER_BADGE },
  ADMIN_PASSWORD_RESET_VERIFY: { icon: KeyRoundIcon, className: AMBER_BADGE },
  ADMIN_PHONE_CHANGE_REQUEST: { icon: PhoneIcon, className: VIOLET_BADGE },
  ADMIN_PHONE_CHANGE_VERIFY: { icon: PhoneIcon, className: VIOLET_BADGE },
  ADMIN_PERMISSION_DENIED: {
    icon: ShieldAlertIcon,
    className: DESTRUCTIVE_BADGE,
  },
  ADMIN_USER_UPDATED: { icon: UserRoundIcon, className: SKY_BADGE },
  RBAC_ROLE_CREATED: { icon: PlusIcon, className: SUCCESS_BADGE },
  RBAC_ROLE_UPDATED: { icon: PencilIcon, className: SKY_BADGE },
  RBAC_ROLE_DELETED: { icon: Trash2Icon, className: DESTRUCTIVE_BADGE },
  RBAC_ROLE_PERMISSIONS_UPDATED: {
    icon: ShieldCheckIcon,
    className: VIOLET_BADGE,
  },
  RBAC_ROLE_ASSIGNED: { icon: UserPlusIcon, className: SUCCESS_BADGE },
  RBAC_ROLE_REVOKED: { icon: UserMinusIcon, className: AMBER_BADGE },
}

/** Persian-only badge per event_type - never renders raw English. */
export function EventBadge({ type }: { type: string | null }) {
  const meta = type
    ? (EVENT_BADGE_META[type.trim()] ??
      EVENT_BADGE_META[type.trim().toUpperCase()])
    : undefined
  const Icon = meta?.icon ?? TagIcon
  return (
    <Badge
      variant="outline"
      className={meta?.className ?? MUTED_BADGE}
      title={translateAuditEvent(type)}
    >
      <Icon className="size-3" />
      {translateAuditEvent(type)}
    </Badge>
  )
}

function actorName(log: AuditLog): string {
  const full = [log.actorFirstName, log.actorLastName]
    .filter(Boolean)
    .join(" ")
    .trim()
  return full || log.actorLabel || "-"
}

function actorInitials(log: AuditLog): string {
  const name = actorName(log)
  if (name === "-") return "؟"
  const parts = name.split(/\s+/).filter(Boolean)
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("")
}

const faDateTime = new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Tehran" })

function fmtDateTime(iso: string) {
  return faDateTime.format(new Date(iso))
}

function OutcomeBadge({ outcome }: { outcome: string }) {
  switch (outcome) {
    case "SUCCESS":
      return (
        <Badge
          variant="outline"
          className="gap-1.5 border-success/30 text-success"
        >
          <CircleCheckIcon className="size-3" />
          موفق
        </Badge>
      )
    case "FAILURE":
      return (
        <Badge
          variant="outline"
          className="gap-1.5 border-destructive/30 text-destructive"
        >
          <CircleXIcon className="size-3" />
          ناموفق
        </Badge>
      )
    case "DENIED":
      return (
        <Badge
          variant="outline"
          className="gap-1.5 border-amber-500/40 text-amber-600 dark:text-amber-400"
        >
          <CircleSlashIcon className="size-3" />
          رد شده
        </Badge>
      )
    default:
      return <Badge variant="secondary">{outcome}</Badge>
  }
}

export function AuditLogsTable() {
  // Filters live in the URL so views are shareable and survive reloads.
  const [filters, setFilters] = useQueryStates({
    eventType: parseAsString,
    outcome: parseAsString,
    page: parseAsInteger.withDefault(1),
  })
  const { eventType, outcome, page } = filters

  // The list is filter/page-keyed and nuqs' shallow updates render outside
  // React transitions, so this table deliberately does NOT suspend: a filter
  // or page change keeps painting the previous result set (lastGood) while
  // the next fetch runs - the keepPreviousData feel without re-entering the
  // layout hold. Only the very first load shows a text row.
  const { data } = useQuery({
    queryKey: ["audit-logs", page, eventType, outcome],
    queryFn: () =>
      auditService.list({
        page,
        pageSize: PAGE_SIZE,
        eventType: eventType ?? undefined,
        outcome: outcome ?? undefined,
      }),
    staleTime: queryStaleTimes.frequent,
  })

  const [lastGood, setLastGood] = useState<AuditLogPage | null>(null)
  useEffect(() => {
    if (data) setLastGood(data)
  }, [data])
  const view = data ?? lastGood

  const items: AuditLog[] = view?.items ?? []
  const total = view?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  // Changing any filter resets paging; page: null removes it from the URL.
  const updateFilters = (
    patch: Partial<{ eventType: string | null; outcome: string | null }>
  ) => {
    setFilters({ ...patch, page: null })
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={eventType ?? "ALL"}
          onValueChange={(v) =>
            updateFilters({
              eventType: v === "ALL" || v == null ? null : (v as string),
            })
          }
        >
          <SelectTrigger
            aria-label="فیلتر نوع رویداد"
            className="bg-background-1/40 w-48"
          >
            {eventType ? (
              <span data-slot="select-value" className="min-w-0 truncate">
                {translateAuditEvent(eventType)}
              </span>
            ) : (
              <span
                data-slot="select-value"
                className="min-w-0 truncate text-muted-foreground"
              >
                نوع رویداد
              </span>
            )}
          </SelectTrigger>
          <SelectContent dir="rtl">
            <SelectItem value="ALL">همه رویدادها</SelectItem>
            {Object.entries(EVENT_LABELS).flatMap(([value, label]) =>
              value.includes(".")
                ? [
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>,
                  ]
                : []
            )}
          </SelectContent>
        </Select>

        <Select
          value={outcome ?? "ALL"}
          onValueChange={(v) =>
            updateFilters({
              outcome: v === "ALL" || v == null ? null : (v as string),
            })
          }
        >
          <SelectTrigger
            aria-label="فیلتر نتیجه"
            className="bg-background-1/40 w-36"
          >
            {outcome ? (
              <span data-slot="select-value" className="min-w-0 truncate">
                {OUTCOME_LABELS[outcome] ?? outcome}
              </span>
            ) : (
              <span
                data-slot="select-value"
                className="min-w-0 truncate text-muted-foreground"
              >
                نتیجه
              </span>
            )}
          </SelectTrigger>
          <SelectContent dir="rtl">
            <SelectItem value="ALL">همه نتایج</SelectItem>
            {Object.entries(OUTCOME_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <span className="mr-auto text-sm text-muted-foreground">
          {toFa(total)} رویداد
        </span>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border/60 text-xs text-muted-foreground">
                <th scope="col" className="px-4 py-2.5 text-right font-medium">
                  رویداد
                </th>
                <th scope="col" className="px-3 py-2.5 text-center font-medium">
                  نتیجه
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">
                  کاربر
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">
                  IP
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">
                  زمان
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
                    className="px-4 py-10 text-center text-muted-foreground"
                  >
                    رویدادی با این فیلترها یافت نشد.
                  </td>
                </tr>
              ) : (
                items.map((log) => (
                  <tr
                    key={log.id}
                    className={cn(
                      "border-b border-border/30 transition-colors last:border-0 hover:bg-foreground/3",
                      (log.outcome === "FAILURE" || log.outcome === "DENIED") &&
                        "bg-destructive/4 hover:bg-destructive/[0.07]"
                    )}
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex flex-col items-start gap-1">
                        <EventBadge type={log.eventType} />
                        {log.reason ? (
                          <span className="text-xs text-muted-foreground">
                            {log.reason}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <OutcomeBadge outcome={log.outcome} />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <Avatar className="size-8 border border-border/60">
                          {log.actorAvatarURL ? (
                            <AvatarImage
                              src={log.actorAvatarURL}
                              alt={actorName(log)}
                            />
                          ) : null}
                          <AvatarFallback className="bg-muted text-xss font-medium">
                            {actorInitials(log)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="truncate text-sm font-medium">
                            {actorName(log)}
                          </span>
                          <span
                            dir="ltr"
                            className="text-right font-mono text-xs text-muted-foreground"
                          >
                            {log.actorPhone || "-"}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className="font-mono text-xs text-muted-foreground"
                        dir="ltr"
                      >
                        {log.ipAddress ?? "-"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-muted-foreground">
                      {fmtDateTime(log.occurredAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between gap-3 border-t border-border/60 px-4 py-2.5">
          <span className="text-xs text-muted-foreground">
            نمایش {toFa(items.length)} از {toFa(total)} رویداد · صفحه{" "}
            {toFa(page)} از {toFa(totalPages)}
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              size="icon-sm"
              variant="ghost"
              disabled={page <= 1}
              onClick={() => setFilters({ page: Math.max(1, page - 1) })}
              aria-label="صفحه قبل"
            >
              <ArrowRightIcon className="size-3.5" />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              disabled={page >= totalPages}
              onClick={() => setFilters({ page: page + 1 })}
              aria-label="صفحه بعد"
            >
              <ArrowLeftIcon className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
