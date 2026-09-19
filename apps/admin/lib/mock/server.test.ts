import { beforeAll, beforeEach, describe, expect, test } from "bun:test"
import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"

import {
  clearStoredValues,
  installBrowserStorage,
  seedStoredValue,
} from "../../test/setup"
import { mockTransport, setMockLatency } from "./server"

const SESSION_KEY = "velin_session"
const PROJECT_ROOT_SERVICES = join(import.meta.dir, "../../services")

type Verb = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"

beforeAll(() => {
  installBrowserStorage()
  setMockLatency(0)
})

beforeEach(() => {
  clearStoredValues()
})

function signIn() {
  seedStoredValue(SESSION_KEY, "demo:09121234567")
}

/** Every `/admin/...` literal across the service files, with the HTTP verb
    each call site uses - a GET-only census would 404 on mutation routes. */
function census(): { method: Verb; url: string }[] {
  const calls = new Map<string, Verb>()
  for (const file of readdirSync(PROJECT_ROOT_SERVICES)) {
    if (!file.endsWith(".ts")) continue
    const raw = readFileSync(join(PROJECT_ROOT_SERVICES, file), "utf8")
    for (const match of raw.matchAll(
      /\.(get|post|put|patch|delete)(?:<[^>(]*>)?\(\s*["'`](\/admin\/[^"'`\s]+)/gi
    )) {
      const method = match[1]!.toUpperCase() as Verb
      const url = match[2]!
      calls.set(url, method)
    }
  }
  return [...calls].map(([url, method]) => ({ method, url }))
}

describe("mock backend contract", () => {
  test("every service URL is served by the mock (authenticated)", async () => {
    signIn()
    const calls = census()
    expect(calls.length).toBeGreaterThan(40)
    const unserved: string[] = []
    for (const { method, url } of calls) {
      // Parameterised literals need a real id - covered by the round-trip case.
      if (url.includes("${")) continue
      // Services always send a body on mutations; route coverage needs one too.
      const { status } = await mockTransport(
        method,
        url,
        method === "GET" ? undefined : {}
      )
      if (url === "/admin/auth/logout") signIn() // the census logs out; re-seed for the rest
      if (status === 404) unserved.push(`${method} ${url}`)
    }
    expect(unserved).toEqual([])
  })

  test("the auth gate: 401 anonymously, auth routes still served", async () => {
    const calls = census()
    for (const { method, url } of calls) {
      if (url.includes("${")) continue
      const { status } = await mockTransport(
        method,
        url,
        method === "GET" ? undefined : {}
      )
      if (url.startsWith("/admin/auth/")) {
        expect(status).not.toBe(404)
      } else {
        expect(status).toBe(401)
      }
    }
    const me = await mockTransport("GET", "/admin/auth/me")
    expect(me.status).toBe(401)
  })

  test("mutating routes keep their status codes", async () => {
    signIn()
    const mutations: Array<{
      method: Verb
      url: string
      body?: unknown
    }> = [
      { method: "PATCH", url: "/admin/me/profile", body: {} },
      { method: "PUT", url: "/admin/me/password", body: {} },
      {
        method: "POST",
        url: "/admin/me/phone/verify",
        body: { phone: "09121234567" },
      },
      { method: "POST", url: "/admin/me/password/reset-request" },
      { method: "POST", url: "/admin/me/deletion/request" },
      {
        method: "POST",
        url: "/admin/me/sessions/terminate",
        body: { sessionId: "missing" },
      },
      { method: "POST", url: "/admin/me/sessions/terminate-all" },
      { method: "POST", url: "/admin/me/notifications/read-all" },
      { method: "DELETE", url: "/admin/me/telegram" },
      // Roles creation must run before logout: logging out ends the session.
      {
        method: "POST",
        url: "/admin/rbac/roles",
        body: { name: "t", code: "t", level: 1 },
      },
      { method: "POST", url: "/admin/auth/logout" },
    ]
    for (const mutation of mutations) {
      const { status } = await mockTransport(
        mutation.method,
        mutation.url,
        mutation.body
      )
      expect(status).not.toBe(404)
      expect(status).toBe(200)
    }
  })

  test("parameterised routes work via real ids", async () => {
    signIn()
    const roles = await mockTransport("GET", "/admin/rbac/roles")
    expect(roles.status).toBe(200)
    const firstRole = (roles.data as { items: { id: string }[] }).items[0]
    expect(firstRole).toBeDefined()
    const role = await mockTransport(
      "GET",
      `/admin/rbac/roles/${firstRole!.id}`
    )
    expect(role.status).toBe(200)
    const perms = await mockTransport(
      "PUT",
      `/admin/rbac/roles/${firstRole!.id}/permissions`,
      { permissions: [] }
    )
    expect(perms.status).toBe(200)

    const notifications = await mockTransport("GET", "/admin/me/notifications")
    expect(notifications.status).toBe(200)
    const firstNotification = (
      notifications.data as { items: { id: string }[] }
    ).items[0]
    expect(firstNotification).toBeDefined()
    const read = await mockTransport(
      "POST",
      `/admin/me/notifications/${firstNotification!.id}/read`
    )
    expect(read.status).toBe(200)
  })

  test("response envelopes keep their shape", async () => {
    signIn()
    const audit = await mockTransport(
      "GET",
      "/admin/audit-logs?page=1&pageSize=20"
    )
    expect(audit.status).toBe(200)
    const auditEnvelope = audit.data as {
      total: number
      page: number
      pageSize: number
      items: unknown[]
    }
    expect(typeof auditEnvelope.total).toBe("number")
    expect(typeof auditEnvelope.page).toBe("number")
    expect(typeof auditEnvelope.pageSize).toBe("number")
    expect(Array.isArray(auditEnvelope.items)).toBe(true)

    const appLogs = await mockTransport(
      "GET",
      "/admin/application-logs?severity=ERROR"
    )
    expect(appLogs.status).toBe(200)
    const appLogsEnvelope = appLogs.data as { total: number; items: unknown[] }
    expect(typeof appLogsEnvelope.total).toBe("number")
    expect(Array.isArray(appLogsEnvelope.items)).toBe(true)

    const kpis = await mockTransport("GET", "/admin/dashboard/kpis")
    expect(kpis.status).toBe(200)
    expect((kpis.data as { items: unknown[] }).items.length).toBeGreaterThan(0)

    // The permission catalog is a plain string[] of codes.
    const permissions = await mockTransport("GET", "/admin/rbac/permissions")
    expect(permissions.status).toBe(200)
    const permissionItems = (permissions.data as { items: string[] }).items
    expect(permissionItems).toContain("admin.view")
  })

  test("the 404 fallback is honest", async () => {
    signIn()
    const { status, data } = await mockTransport(
      "GET",
      "/admin/definitely-not-a-route"
    )
    expect(status).toBe(404)
    expect((data as { message: string }).message).toContain("No mock route for")
  })
})
