"use client"

/**
 * Local, localStorage-backed demo database.
 *
 * The template ships without a server, so every "API" route reads and writes
 * this store. Seeds are generated once per browser and persist across
 * reloads; `resetMockDb()` restores the pristine demo state.
 */

import type { ApplicationLog } from "@/services/application-logs.service"
import type { AuditLog } from "@/services/audit.service"
import type { NotificationRow, SessionRow } from "@/services/me.service"
import type { RoleSummary } from "@/services/rbac.service"

const DB_KEY = "velin.mock.db.v1"

export interface MockProfile {
  id: string
  phone: string
  firstName: string | null
  lastName: string | null
  avatarUrl: string | null
  hasPassword: boolean
}

export interface MockDb {
  profile: MockProfile
  sessions: SessionRow[]
  notifications: NotificationRow[]
  auditLogs: AuditLog[]
  appLogs: ApplicationLog[]
  roles: RoleSummary[]
}

/** The full permission catalog the RBAC matrix renders. */
export const PERMISSION_CATALOG: string[] = [
  "admin.view",
  "admin.create",
  "admin.update",
  "admin.delete",
  "admin.activate",
  "admin.suspend",
  "user.view",
  "user.update",
  "user.suspend",
  "user.activate",
  "user.session.view",
  "user.session.revoke",
  "rbac.role.view",
  "rbac.role.create",
  "rbac.role.update",
  "rbac.role.delete",
  "rbac.role.assign",
  "rbac.permission.view",
  "rbac.permission.manage",
  "audit.view",
  "application_log.view",
  "finance.view",
  "finance.withdraw.manage",
  "finance.card.manage",
]

/** Index into a fixed lookup array with wraparound; typed non-undefined
    so noUncheckedIndexedAccess doesn't fight modulo indexing. */
function pick<T>(arr: readonly T[], i: number): T {
  return arr[i % arr.length] as T
}

function iso(minutesAgo: number): string {
  return new Date(Date.now() - minutesAgo * 60_000).toISOString()
}

function isoIn(minutes: number): string {
  return new Date(Date.now() + minutes * 60_000).toISOString()
}

let idCounter = 0
function uid(prefix: string): string {
  idCounter += 1
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`
}

const UAS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/152.0.0.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/18.4",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) Mobile Safari",
  "Mozilla/5.0 (X11; Linux x86_64) Firefox/139.0",
]

function seed(): MockDb {
  const roles: RoleSummary[] = [
    {
      id: uid("role"),
      name: "مدیر ارشد",
      code: "owner",
      description: "دسترسی کامل به همه بخش‌های پنل",
      level: 100,
      isSystem: true,
      isActive: true,
      createdAt: iso(60 * 24 * 90),
      permissions: [...PERMISSION_CATALOG],
      memberCount: 2,
    },
    {
      id: uid("role"),
      name: "پشتیبانی",
      code: "support",
      description: "مشاهده کاربران و ارسال اعلان",
      level: 40,
      isSystem: false,
      isActive: true,
      createdAt: iso(60 * 24 * 45),
      permissions: [
        "user.view",
        "user.update",
        "user.session.view",
        "rbac.permission.view",
      ],
      memberCount: 5,
    },
    {
      id: uid("role"),
      name: "ناظر",
      code: "viewer",
      description: "فقط خواندن لاگ‌ها و گزارش‌ها",
      level: 10,
      isSystem: false,
      isActive: true,
      createdAt: iso(60 * 24 * 30),
      permissions: ["audit.view", "application_log.view"],
      memberCount: 3,
    },
  ]

  const sessions: SessionRow[] = [
    {
      id: uid("sess"),
      authMethod: "PASSWORD",
      audience: "admin",
      ipAddress: "5.120.84.12",
      userAgent: pick(UAS, 0),
      lastAccessAt: iso(0),
      expiresAt: isoIn(60 * 24 * 7),
      createdAt: iso(60 * 8),
      isCurrent: true,
    },
    {
      id: uid("sess"),
      authMethod: "OTP",
      audience: "admin",
      ipAddress: "2.181.44.90",
      userAgent: pick(UAS, 2),
      lastAccessAt: iso(60 * 26),
      expiresAt: isoIn(60 * 24 * 2),
      createdAt: iso(60 * 50),
      isCurrent: false,
    },
    {
      id: uid("sess"),
      authMethod: "PASSWORD_MFA",
      audience: "admin",
      ipAddress: "37.32.19.7",
      userAgent: pick(UAS, 1),
      lastAccessAt: iso(60 * 24 * 6),
      expiresAt: iso(60 * 24 * 2),
      createdAt: iso(60 * 24 * 9),
      isCurrent: false,
    },
  ]

  // One row per notification category, mixed read/unread. `linkUrl` is what
  // makes a row actionable: the ones that point at real demo records (a
  // customer, an order, a support chat) render as links, the informational
  // ones keep `null` and simply mark themselves read when clicked.
  const notifications: NotificationRow[] = [
    {
      id: uid("ntf"),
      type: "SYSTEM",
      title: "New sign-in to your account",
      body: null,
      linkUrl: "/profile/security",
      isRead: false,
      readAt: null,
      createdAt: iso(3),
      metadata: { ip: "5.120.84.12", userAgent: UAS[0] },
    },
    {
      id: uid("ntf"),
      type: "USER",
      title: "کاربر جدید ثبت‌نام کرد",
      body: "«مهسا رضایی» با شماره ۰۹۱۲۳۴۵۶۷۸۹ حساب کاربری ساخت.",
      linkUrl: "/users/usr-0042",
      isRead: false,
      readAt: null,
      createdAt: iso(11),
      metadata: null,
    },
    {
      id: uid("ntf"),
      type: "ORDER",
      title: "سفارش جدید ثبت شد",
      body: "سفارش ord-0007 با مبلغ ۱٬۸۵۰٬۰۰۰ تومان ثبت و در انتظار پرداخت است.",
      linkUrl: "/orders/ord-0007",
      isRead: false,
      readAt: null,
      createdAt: iso(27),
      metadata: null,
    },
    {
      id: uid("ntf"),
      type: "TICKET",
      title: "پیام جدید در پشتیبانی",
      body: "«سارا محمدی» درباره‌ی ارسال نشدن سفارش پیام گذاشت.",
      linkUrl: "/tickets/-1003987634358",
      isRead: false,
      readAt: null,
      createdAt: iso(52),
      metadata: null,
    },
    {
      id: uid("ntf"),
      type: "MODERATION",
      title: "گزارش تخلف جدید",
      body: "کاربر «فروشگاه آسمان» یک مورد را گزارش کرده است.",
      linkUrl: "/users",
      isRead: false,
      readAt: null,
      createdAt: iso(60 * 2),
      metadata: null,
    },
    {
      id: uid("ntf"),
      type: "PAYMENT",
      title: "درخواست تسویه ثبت شد",
      body: "درخواست برداشت ۱۲٬۴۰۰٬۰۰۰ تومان در انتظار تأیید است.",
      linkUrl: "/finance/withdrawals",
      isRead: true,
      readAt: iso(60 * 6),
      createdAt: iso(60 * 7),
      metadata: null,
    },
    {
      id: uid("ntf"),
      type: "ORDER",
      title: "سفارش تحویل داده شد",
      body: "سفارش ord-0012 توسط مشتری تحویل گرفته شد.",
      linkUrl: "/orders/ord-0012",
      isRead: true,
      readAt: iso(60 * 20),
      createdAt: iso(60 * 22),
      metadata: null,
    },
    {
      id: uid("ntf"),
      type: "PAYMENT",
      title: "تسویه‌حساب انجام شد",
      body: "مبلغ ۴٬۵۰۰٬۰۰۰ تومان به حساب بانکی شما واریز شد.",
      linkUrl: "/finance/transactions",
      isRead: true,
      readAt: iso(60 * 30),
      createdAt: iso(60 * 32),
      metadata: null,
    },
    {
      id: uid("ntf"),
      type: "PROMOTION",
      title: "کمپین نوروز فعال شد",
      body: "کمپین فصلی شما هم‌اکنون در دسترس کاربران است.",
      linkUrl: null,
      isRead: true,
      readAt: iso(60 * 48),
      createdAt: iso(60 * 48),
      metadata: null,
    },
  ]

  const auditOutcomes = [
    "SUCCESS",
    "SUCCESS",
    "SUCCESS",
    "FAILURE",
    "DENIED",
  ] as const
  const auditEvents = [
    {
      domain: "auth",
      eventType: "auth.login.password",
      actionLabel: "ورود با رمز عبور",
    },
    {
      domain: "auth",
      eventType: "auth.login.otp",
      actionLabel: "ورود با کد یکبارمصرف",
    },
    {
      domain: "rbac",
      eventType: "rbac.role.update",
      actionLabel: "ویرایش نقش",
    },
    { domain: "admin", eventType: "admin.suspend", actionLabel: "تعلیق مدیر" },
    {
      domain: "user",
      eventType: "user.session.revoke",
      actionLabel: "ابطال نشست کاربر",
    },
    {
      domain: "auth",
      eventType: "auth.mfa.enable",
      actionLabel: "فعال‌سازی ورود دومرحله‌ای",
    },
  ]
  const auditLogs: AuditLog[] = Array.from({ length: 34 }, (_, i) => {
    const ev = pick(auditEvents, i)
    const outcome = pick(auditOutcomes, i)
    return {
      id: uid("aud"),
      domain: ev.domain,
      eventType: ev.eventType,
      actionLabel: ev.actionLabel,
      outcome,
      reason: outcome === "FAILURE" ? "کد یکبارمصرف نادرست بود" : null,
      actorType: "ADMIN",
      actorUserId: uid("usr"),
      actorLabel: "مدیر سیستم",
      targetUserId: i % 3 === 0 ? uid("usr") : null,
      sessionId: uid("sess"),
      resourceType: ev.domain === "rbac" ? "role" : null,
      resourceId: ev.domain === "rbac" ? uid("role") : null,
      ipAddress: `5.120.84.${12 + (i % 40)}`,
      userAgent: pick(UAS, i),
      metadata: {},
      occurredAt: iso(i * 47 + 5),
      actorFirstName: "کاربر",
      actorLastName: "ولین",
      actorPhone: "09121234567",
      actorAvatarURL: null,
    }
  })

  const severities = ["INFO", "INFO", "WARN", "ERROR", "DEBUG"] as const
  const kinds = ["HTTP", "HTTP", "JOB", "SYSTEM", "WS", "CRON"] as const
  const messages = [
    "GET /api/admin/me 200 in 34ms",
    "POST /api/admin/rbac/roles 201 in 61ms",
    "job: nightly-report finished in 2.4s",
    "GET /api/admin/audit-logs 200 in 58ms",
    "websocket connection established (admin)",
    "cache warmup completed for 128 keys",
    "PUT /api/admin/me/profile 422 in 44ms",
    "cron: session-cleanup pruned 3 expired rows",
  ]
  const appLogs: ApplicationLog[] = Array.from({ length: 60 }, (_, i) => {
    const severity = pick(severities, i)
    const kind = pick(kinds, i)
    const method =
      kind === "HTTP" ? pick(["GET", "POST", "PUT"] as const, i) : null
    return {
      id: uid("log"),
      severity,
      kind,
      service: i % 2 === 0 ? "velin-api" : "velin-web",
      environment: "production",
      requestId: uid("req"),
      correlationId: i % 4 === 0 ? uid("cor") : null,
      actorUserId: i % 3 === 0 ? uid("usr") : null,
      actorType: i % 3 === 0 ? "ADMIN" : null,
      method,
      path: method
        ? `/api/admin/${pick(["me", "rbac/roles", "audit-logs", "notifications"] as const, i)}`
        : null,
      route: method ? "/api/admin/:path*" : null,
      ipAddress: method ? `5.120.84.${20 + (i % 30)}` : null,
      userAgent: method ? pick(UAS, i) : null,
      statusCode: method ? pick([200, 201, 422, 500] as const, i) : null,
      durationMs: method ? 12 + ((i * 7) % 90) : null,
      message: pick(messages, i),
      context: severity === "ERROR" ? "stack: at handler (route.ts:42)" : null,
      occurredAt: iso(i * 13 + 2),
    }
  })

  return {
    profile: {
      id: uid("usr"),
      phone: "09121234567",
      firstName: "کاربر",
      lastName: "ولین",
      avatarUrl: null,
      hasPassword: true,
    },
    sessions,
    notifications,
    auditLogs,
    appLogs,
    roles,
  }
}

let cache: MockDb | null = null

let listenerInstalled = false

function installCrossTabListener() {
  if (listenerInstalled) return
  if (typeof window === "undefined" || !window.addEventListener) return
  listenerInstalled = true
  window.addEventListener("storage", (event: StorageEvent) => {
    // Another tab rewrote the demo DB (or cleared storage): drop the parsed
    // copy so the next getMockDb() re-reads it.
    if (event.key === DB_KEY || event.key === null) cache = null
  })
}

export function getMockDb(): MockDb {
  installCrossTabListener()
  if (cache) return cache
  if (typeof window === "undefined") {
    // Server render: an ephemeral in-memory copy keeps shape-checks happy.
    cache = seed()
    return cache
  }
  try {
    const raw = window.localStorage.getItem(DB_KEY)
    if (raw) {
      cache = JSON.parse(raw) as MockDb
      return cache
    }
  } catch {
    // Corrupted payload - fall through and reseed.
  }
  cache = seed()
  persist()
  return cache
}

export function persist(): void {
  if (typeof window === "undefined" || !cache) return
  try {
    window.localStorage.setItem(DB_KEY, JSON.stringify(cache))
  } catch {
    // Storage full or blocked - the demo keeps working in memory.
  }
}

export function update(mutate: (db: MockDb) => void): void {
  const db = getMockDb()
  mutate(db)
  persist()
}

/** Wipe local changes and reseed the pristine demo data. */
export function resetMockDb(): void {
  cache = seed()
  persist()
}
