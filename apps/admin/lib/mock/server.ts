"use client"

/**
 * The mock "backend": a route handler with the same surface the real Go API
 * exposes (/admin/*), running entirely in the browser against the
 * localStorage demo DB. Latency is simulated so loading states behave
 * realistically. The session marker lives in localStorage on purpose: it is
 * only ever read back here (hasSession), so a cookie would add an
 * HttpOnly-less client-readable credential with no benefit - and routing the
 * write through an exported server action would expose an unauthenticated
 * cookie-writing endpoint.
 */

import { PERMISSION_CATALOG, getMockDb, update } from "@/lib/mock/db"
import {
  getAttentionItems,
  getDashboardKpis,
  getRecentOrders,
  getRecentUsers,
  getRevenueTrend,
  serializeOrder,
  serializeUser,
} from "@/app/(app)/_data/dashboard"
import {
  filterMedia,
  mediaItems,
  serializeMedia,
  type MediaType,
} from "@/app/(app)/media/_data/media"
import { users as mockUsers } from "@/app/(app)/users/_data/users"
import { orders as mockOrders } from "@/app/(app)/orders/_data/orders"
import { products as mockProducts } from "@/app/(app)/products/_data/products"
import { posts as mockPosts } from "@/app/(app)/blogs/_data/posts"
import { comments as mockComments } from "@/app/(app)/comments/_data/comments"
import { feedbacks as mockFeedbacks } from "@/app/(app)/feedbacks/_data/feedbacks"
import { trafficRows } from "@/app/(app)/analytics/_data/analytics"
import {
  bankCards,
  buildTaxYear,
  feeCategoryRows,
  feeChannelRows,
  paymentRequests,
  reconCases,
  sellerBalances,
  settlements,
  transactions,
  withdrawals,
} from "@/app/(app)/finance/_data/finance"

import { resolveMockLatency } from "./latency"

// NEXT_PUBLIC_* values are inlined at build time only as literal member
// expressions - keep this shape, do not switch to a dynamic lookup.
let latencyMs = resolveMockLatency(process.env.NEXT_PUBLIC_MOCK_LATENCY_MS)

export function setMockLatency(ms: number) {
  latencyMs = Math.max(0, ms)
}

// Demo admin always owns the full catalog.
const ALL_PERMISSIONS = [...PERMISSION_CATALOG]

const SESSION_KEY = "velin_session"

function hasSession(): boolean {
  if (typeof window === "undefined") return false
  try {
    return window.localStorage.getItem(SESSION_KEY) !== null
  } catch {
    return false
  }
}

/** Persist the mock session marker. */
function writeSession(phone: string): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(SESSION_KEY, `demo:${phone}`)
  } catch {
    // Storage unavailable - session stays in-memory for this page load.
  }
}

function clearSession(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(SESSION_KEY)
  } catch {
    // Already gone or storage unavailable.
  }
}

function respond(status: number, data?: unknown) {
  return { status, data }
}

async function fileToDataUrl(file: File): Promise<string> {
  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ""
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return `data:${file.type || "image/png"};base64,${btoa(binary)}`
}

type RouteMatch = {
  status?: number
  data?: unknown
  /** Auth verify succeeded - the caller should persist the session cookie. */
  loginAs?: string
  /** Logout handled - the caller should clear the session cookie. */
  logout?: boolean
}

async function route(
  method: string,
  rawUrl: string,
  body: unknown
): Promise<RouteMatch> {
  const qIndex = rawUrl.indexOf("?")
  const path = qIndex === -1 ? rawUrl : rawUrl.slice(0, qIndex)
  const query = new URLSearchParams(
    qIndex === -1 ? "" : rawUrl.slice(qIndex + 1)
  )
  const db = getMockDb()

  // ── Auth ────────────────────────────────────────────────────────────────

  if (path === "/admin/auth/login/check" && method === "POST") {
    // Any valid Iranian phone number logs in - password path by default.
    return respond(200, { section: "password" })
  }

  if (path === "/admin/auth/login/request" && method === "POST") {
    return respond(200, {
      channel: "SMS",
      expiresAt: new Date(Date.now() + 2 * 60_000).toISOString(),
      resent: false,
    })
  }

  if (path === "/admin/auth/login/password" && method === "POST") {
    // Any password is accepted in the demo.
    const input = body as { phone?: string }
    return {
      ...respond(200, { section: "done", permissions: ALL_PERMISSIONS }),
      loginAs: input.phone,
    }
  }

  if (path === "/admin/auth/login/otp-verify" && method === "POST") {
    const input = body as { phone?: string }
    // Any code is accepted in the demo.
    return {
      ...respond(200, { section: "done", permissions: ALL_PERMISSIONS }),
      loginAs: input.phone,
    }
  }

  if (
    (path === "/admin/auth/login/mfa" ||
      path === "/admin/auth/login/mfa-backup") &&
    method === "POST"
  ) {
    return {
      ...respond(200, { section: "done", permissions: ALL_PERMISSIONS }),
      loginAs: db.profile.phone,
    }
  }

  if (path === "/admin/auth/logout" && method === "POST") {
    return { ...respond(200, { ok: true }), logout: true }
  }

  // Silent refresh-token renewal (template simulator): requires the session
  // marker, rotates both tokens, and reports a short access lifetime so the
  // client's renewal loop actually fires while a buyer is watching. The
  // values are demo strings - a real backend issues real JWTs here.
  if (path === "/admin/auth/refresh" && method === "POST") {
    if (!hasSession()) return respond(401, { message: "Not authenticated" })
    return respond(200, {
      accessToken: `demo-access-${Date.now()}`,
      refreshToken: `demo-refresh-${Date.now()}`,
      expiresIn: 900,
    })
  }

  if (path === "/admin/auth/me" && method === "GET") {
    if (!hasSession()) return respond(401, { message: "Not authenticated" })
    const primary = db.roles[0]
    return respond(200, {
      user: { ...db.profile, securityVersion: 1, status: "ACTIVE" },
      roles: primary
        ? [
            {
              id: primary.id,
              name: primary.name,
              code: primary.code,
              level: primary.level,
              assignedAt: primary.createdAt,
            },
          ]
        : [],
      permissions: ALL_PERMISSIONS,
    })
  }

  // Everything below requires a session.
  if (!hasSession()) return respond(401, { message: "Not authenticated" })

  // ── Me / profile ────────────────────────────────────────────────────────

  if (path === "/admin/me" && method === "GET") {
    const primary = db.roles[0]
    return respond(200, {
      user: { ...db.profile, securityVersion: 1, status: "ACTIVE" },
      roles: primary
        ? [
            {
              id: primary.id,
              name: primary.name,
              code: primary.code,
              level: primary.level,
              assignedAt: primary.createdAt,
            },
          ]
        : [],
      permissions: ALL_PERMISSIONS,
    })
  }

  if (path === "/admin/me/profile" && method === "PATCH") {
    const patch = body as {
      firstName?: string | null
      lastName?: string | null
    }
    update((d) => {
      if (patch.firstName !== undefined) d.profile.firstName = patch.firstName
      if (patch.lastName !== undefined) d.profile.lastName = patch.lastName
    })
    return respond(200, { user: db.profile })
  }

  if (path === "/admin/me/avatar" && method === "PUT") {
    const form = body as FormData
    const file = form.get("file")
    if (!(file instanceof File))
      return respond(400, { message: "فایلی ارسال نشد" })
    if (file.size > 300_000)
      return respond(413, { message: "حجم تصویر بیش از حد مجاز است" })
    const dataUrl = await fileToDataUrl(file)
    update((d) => {
      d.profile.avatarUrl = dataUrl
    })
    return respond(200, { avatarUrl: dataUrl, storageKey: "avatars/demo" })
  }

  if (path === "/admin/me/avatar" && method === "DELETE") {
    update((d) => {
      d.profile.avatarUrl = null
    })
    return respond(200, { deleted: true })
  }

  if (path === "/admin/me/phone" && method === "POST") {
    // Any code verifies in the demo; the challenge is accepted as-is.
    return respond(200, { ok: true })
  }

  if (path === "/admin/me/phone/verify" && method === "POST") {
    const input = body as { phone?: string }
    if (input.phone) {
      update((d) => {
        d.profile.phone = input.phone as string
      })
    }
    return respond(200, {
      user: { id: db.profile.id, phone: db.profile.phone },
    })
  }

  if (path === "/admin/me/password" && method === "PUT") {
    update((d) => {
      d.profile.hasPassword = true
    })
    return respond(200, { ok: true })
  }

  if (path === "/admin/me/password/reset-request" && method === "POST") {
    return respond(200, { ok: true })
  }

  if (path === "/admin/me/password/reset-verify" && method === "POST") {
    return respond(200, { ok: true })
  }

  if (path === "/admin/me/deletion/request" && method === "POST") {
    // Any code verifies in the demo; the challenge is accepted as-is.
    return respond(200, { ok: true })
  }

  if (path === "/admin/me/deletion/verify" && method === "POST") {
    return respond(200, { ok: true })
  }

  // ── Sessions ────────────────────────────────────────────────────────────

  if (path === "/admin/me/sessions" && method === "GET") {
    const current = db.sessions.find((s) => s.isCurrent)
    return respond(200, {
      currentSessionId: current?.id ?? null,
      sessions: db.sessions,
    })
  }

  if (path === "/admin/me/sessions/terminate" && method === "POST") {
    const input = body as { sessionId?: string }
    update((d) => {
      d.sessions = d.sessions.filter((s) => s.id !== input.sessionId)
    })
    return respond(200, { ok: true })
  }

  if (path === "/admin/me/sessions/terminate-all" && method === "POST") {
    update((d) => {
      d.sessions = d.sessions.filter((s) => s.isCurrent)
    })
    return respond(200, { ok: true })
  }

  // ── Notifications ───────────────────────────────────────────────────────

  if (path === "/admin/me/notifications" && method === "GET") {
    const page = Number(query.get("page") ?? 1)
    const pageSize = Number(query.get("pageSize") ?? 20)
    const unreadOnly = query.get("unreadOnly") === "true"
    const all = [...db.notifications].sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    )
    const filtered = unreadOnly ? all.filter((n) => !n.isRead) : all
    const start = (page - 1) * pageSize
    return respond(200, {
      items: filtered.slice(start, start + pageSize),
      total: filtered.length,
      unreadCount: db.notifications.filter((n) => !n.isRead).length,
      page,
      pageSize,
    })
  }

  const notifRead = path.match(/^\/admin\/me\/notifications\/([^/]+)\/read$/)
  if (notifRead && method === "POST") {
    update((d) => {
      const row = d.notifications.find((n) => n.id === notifRead[1])
      if (row) {
        row.isRead = true
        row.readAt = new Date().toISOString()
      }
    })
    return respond(200, { ok: true })
  }

  if (path === "/admin/me/notifications/read-all" && method === "POST") {
    let marked = 0
    update((d) => {
      for (const n of d.notifications) {
        if (!n.isRead) {
          n.isRead = true
          n.readAt = new Date().toISOString()
          marked += 1
        }
      }
    })
    return respond(200, { marked })
  }

  // ── Telegram ────────────────────────────────────────────────────────────

  if (path === "/admin/me/telegram/status" && method === "GET") {
    return respond(200, { linked: false })
  }

  if (path === "/admin/me/telegram/start-link" && method === "GET") {
    return respond(200, {
      code: "VLN-8K2F",
      botUsername: "VelinAdminBot",
      deepLink: "https://t.me/VelinAdminBot?start=VLN-8K2F",
      expiresIn: 300,
    })
  }

  if (path === "/admin/me/telegram" && method === "DELETE") {
    return respond(200, { ok: true })
  }

  // ── MFA (TOTP) ──────────────────────────────────────────────────────────

  if (path === "/admin/me/mfa" && method === "GET") {
    return respond(200, { enabled: false })
  }

  if (path === "/admin/me/mfa/setup" && method === "POST") {
    return respond(200, {
      secret: "JBSWY3DPEHPK3PXP",
      otpAuthUrl:
        "otpauth://totp/Velin:admin?secret=JBSWY3DPEHPK3PXP&issuer=Velin",
    })
  }

  if (path === "/admin/me/mfa/enable" && method === "POST") {
    return respond(200, {
      backupCodes: [
        "5K2F9-VLNQ1",
        "8H3M2-PLW7X",
        "Q1Z8C-RT4YV",
        "M6N9B-SD2KG",
        "T4W7J-HF3ZP",
      ],
    })
  }

  if (path === "/admin/me/mfa/disable" && method === "POST") {
    return respond(200, { ok: true })
  }

  // ── Dashboard ───────────────────────────────────────────────────────────
  // One endpoint per dashboard section, so each section can hold its own
  // loading state instead of the page waiting on a single fat payload.
  // Aggregates come from the same seed tables the domain pages read, so the
  // dashboard and the list pages can never disagree.

  if (path === "/admin/dashboard/kpis" && method === "GET") {
    return respond(200, { items: getDashboardKpis() })
  }

  if (path === "/admin/dashboard/attention" && method === "GET") {
    return respond(200, { items: getAttentionItems() })
  }

  if (path === "/admin/dashboard/revenue" && method === "GET") {
    const { points, latest, target, delta } = getRevenueTrend()
    return respond(200, {
      points: points.map((point) => ({
        ...point,
        date: point.date.toISOString(),
      })),
      latest,
      target,
      delta,
    })
  }

  if (path === "/admin/dashboard/recent-orders" && method === "GET") {
    return respond(200, { items: getRecentOrders().map(serializeOrder) })
  }

  if (path === "/admin/dashboard/recent-users" && method === "GET") {
    return respond(200, { items: getRecentUsers().map(serializeUser) })
  }

  if (path === "/admin/media" && method === "GET") {
    // Server-filtered, server-sliced pages (60 by default) - the gallery
    // infinite-scrolls instead of downloading all 480 items at once.
    const page = Number(query.get("page") ?? 1)
    const pageSize = Number(query.get("pageSize") ?? 60)
    const type = query.get("type")
    const smin = query.get("smin")
    const smax = query.get("smax")
    const num = (raw: string | null) => {
      if (raw === null) return null
      const value = Number(raw)
      return Number.isFinite(value) ? value : null
    }
    const rows = filterMedia(mediaItems, {
      q: query.get("q"),
      qneg: query.get("qneg") === "1",
      type: type
        ? type
            .split(",")
            .filter((t): t is MediaType => t === "image" || t === "video")
        : null,
      smin: num(smin),
      smax: num(smax),
    })
    const start = (page - 1) * pageSize
    return respond(200, {
      items: rows.slice(start, start + pageSize).map(serializeMedia),
      total: rows.length,
      page,
      hasMore: start + pageSize < rows.length,
    })
  }

  if (path === "/admin/users" && method === "GET") {
    return respond(200, { items: mockUsers.map(serializeUser) })
  }

  // ── Domain list endpoints (fetch choreography for the list pages) ───────
  // The mock transport is in-process, so `Date` values pass through intact -
  // no wire shapes needed here. Each page's service consumes one endpoint.

  if (path === "/admin/orders" && method === "GET") {
    return respond(200, { items: mockOrders })
  }

  if (path === "/admin/products" && method === "GET") {
    return respond(200, { items: mockProducts })
  }

  if (path === "/admin/posts" && method === "GET") {
    return respond(200, { items: mockPosts })
  }

  if (path === "/admin/comments" && method === "GET") {
    return respond(200, { items: mockComments })
  }

  if (path === "/admin/feedbacks" && method === "GET") {
    return respond(200, { items: mockFeedbacks })
  }

  if (path === "/admin/analytics" && method === "GET") {
    return respond(200, { items: trafficRows })
  }

  if (path === "/admin/finance/transactions" && method === "GET") {
    return respond(200, { items: transactions })
  }

  if (path === "/admin/finance/balances" && method === "GET") {
    return respond(200, { items: sellerBalances })
  }

  if (path === "/admin/finance/cards" && method === "GET") {
    return respond(200, { items: bankCards })
  }

  if (path === "/admin/finance/fees" && method === "GET") {
    return respond(200, {
      channels: feeChannelRows,
      categories: feeCategoryRows,
    })
  }

  if (path === "/admin/finance/payment-requests" && method === "GET") {
    return respond(200, { items: paymentRequests })
  }

  if (path === "/admin/finance/reconciliation" && method === "GET") {
    return respond(200, { items: reconCases })
  }

  if (path === "/admin/finance/settlements" && method === "GET") {
    return respond(200, { items: settlements })
  }

  if (path === "/admin/finance/tax-report" && method === "GET") {
    return respond(200, { months: buildTaxYear(1403) })
  }

  if (path === "/admin/finance/withdrawals" && method === "GET") {
    return respond(200, { items: withdrawals })
  }

  // ── RBAC ────────────────────────────────────────────────────────────────

  if (path === "/admin/rbac/roles" && method === "GET") {
    return respond(200, { items: db.roles })
  }

  if (path === "/admin/rbac/roles" && method === "POST") {
    const input = body as {
      name: string
      code: string
      description?: string | null
      level: number
    }
    const role = {
      id: `role-${Date.now().toString(36)}`,
      name: input.name,
      code: input.code,
      description: input.description ?? null,
      level: input.level,
      isSystem: false,
      isActive: true,
      createdAt: new Date().toISOString(),
      permissions: [] as string[],
      memberCount: 0,
    }
    update((d) => {
      d.roles.push(role)
    })
    return respond(200, {
      id: role.id,
      name: role.name,
      code: role.code,
      level: role.level,
    })
  }

  const rolePath = path.match(/^\/admin\/rbac\/roles\/([^/]+)$/)
  if (rolePath) {
    const role = db.roles.find((r) => r.id === rolePath[1])
    if (!role) return respond(404, { message: "نقش پیدا نشد" })

    if (method === "GET") return respond(200, role)

    if (method === "PATCH") {
      const patch = body as {
        name?: string
        description?: string
        level?: number
        isActive?: boolean
      }
      update((d) => {
        const target = d.roles.find((r) => r.id === rolePath[1])
        if (!target) return
        if (patch.name !== undefined) target.name = patch.name
        if (patch.description !== undefined)
          target.description = patch.description
        if (patch.level !== undefined) target.level = patch.level
        if (patch.isActive !== undefined) target.isActive = patch.isActive
      })
      return respond(
        200,
        db.roles.find((r) => r.id === rolePath[1])
      )
    }

    if (method === "DELETE") {
      update((d) => {
        d.roles = d.roles.filter((r) => r.id !== rolePath[1])
      })
      return respond(200, { ok: true })
    }
  }

  const rolePerms = path.match(/^\/admin\/rbac\/roles\/([^/]+)\/permissions$/)
  if (rolePerms && method === "PUT") {
    const input = body as { permissions: string[] }
    update((d) => {
      const target = d.roles.find((r) => r.id === rolePerms[1])
      if (target) target.permissions = [...input.permissions]
    })
    return respond(200, { ok: true })
  }

  if (path === "/admin/rbac/permissions" && method === "GET") {
    return respond(200, { items: PERMISSION_CATALOG })
  }

  // ── Logs ────────────────────────────────────────────────────────────────

  if (path === "/admin/audit-logs" && method === "GET") {
    const page = Number(query.get("page") ?? 1)
    const pageSize = Number(query.get("pageSize") ?? 20)
    const eventType = query.get("eventType")
    const outcome = query.get("outcome")
    let rows = [...db.auditLogs].sort(
      (a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt)
    )
    if (eventType) rows = rows.filter((r) => r.eventType === eventType)
    if (outcome) rows = rows.filter((r) => r.outcome === outcome)
    const start = (page - 1) * pageSize
    return respond(200, {
      items: rows.slice(start, start + pageSize),
      total: rows.length,
      page,
      pageSize,
    })
  }

  if (path === "/admin/application-logs" && method === "GET") {
    const page = Number(query.get("page") ?? 1)
    const pageSize = Number(query.get("pageSize") ?? 50)
    const severity = query.get("severity")
    const kind = query.get("kind")
    let rows = [...db.appLogs].sort(
      (a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt)
    )
    if (severity) rows = rows.filter((r) => r.severity === severity)
    if (kind) rows = rows.filter((r) => r.kind === kind)
    const start = (page - 1) * pageSize
    return respond(200, {
      items: rows.slice(start, start + pageSize),
      total: rows.length,
      page,
      pageSize,
    })
  }

  return respond(404, { message: `No mock route for ${method} ${path}` })
}

/** The transport wired into the API client: mock routing + cookie side-effects. */
export async function mockTransport(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  url: string,
  body?: unknown
): Promise<{ status: number; data: unknown }> {
  // Simulated network latency (0 by default; NEXT_PUBLIC_MOCK_LATENCY_MS
  // adds a fake wait for demos). Navigations hold on the previous page via
  // the (app) layout boundary either way.
  await new Promise((resolve) => setTimeout(resolve, latencyMs))

  const match: RouteMatch = await route(method, url, body)

  if (match.loginAs) {
    // Mirror a real backend's Set-Cookie on a successful login.
    writeSession(match.loginAs)
  }
  if (match.logout) {
    clearSession()
  }

  return { status: match.status ?? 500, data: match.data }
}
