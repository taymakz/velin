import { afterEach, describe, expect, test } from "bun:test"

import { httpTransport, resolveTransportMode } from "./http-transport"

interface CapturedRequest {
  url: string
  init: RequestInit
}

const originalFetch = globalThis.fetch
let captured: CapturedRequest | null = null
let respondWith: () => Response = () => new Response("", { status: 200 })

afterEach(() => {
  globalThis.fetch = originalFetch
  captured = null
})

function stubFetch(response?: () => Response) {
  if (response) respondWith = response
  globalThis.fetch = (async (input: string | URL, init?: RequestInit) => {
    captured = { url: String(input), init: init ?? {} }
    return respondWith()
  }) as typeof fetch
}

function jsonResponse(status: number, payload: unknown) {
  return () =>
    new Response(JSON.stringify(payload), {
      status,
      headers: { "Content-Type": "application/json" },
    })
}

describe("resolveTransportMode", () => {
  test('"http" selects the real backend', () => {
    expect(resolveTransportMode("http")).toBe("http")
  })

  test.each([undefined, "", "mock", "HTTP"])("%p keeps the mock", (raw) => {
    expect(resolveTransportMode(raw)).toBe("mock")
  })
})

describe("httpTransport", () => {
  test("GET sends no body and no Content-Type", async () => {
    stubFetch(jsonResponse(200, { ok: true }))
    await httpTransport("GET", "/admin/users")
    expect(captured!.init.body).toBeUndefined()
    expect(
      (captured!.init.headers as Record<string, string>)["Content-Type"]
    ).toBeUndefined()
  })

  test("POST with an object body sends JSON", async () => {
    stubFetch(jsonResponse(200, { ok: true }))
    const payload = { phone: "09121234567" }
    await httpTransport("POST", "/admin/auth/login/password", payload)
    expect(
      (captured!.init.headers as Record<string, string>)["Content-Type"]
    ).toBe("application/json")
    expect(captured!.init.body).toBe(JSON.stringify(payload))
  })

  test("FormData passes through untouched (browser owns the boundary)", async () => {
    stubFetch(jsonResponse(200, { ok: true }))
    const form = new FormData()
    form.append("avatar", "x")
    await httpTransport("POST", "/admin/me/avatar", form)
    expect(captured!.init.body).toBe(form)
    expect(
      (captured!.init.headers as Record<string, string>)["Content-Type"]
    ).toBeUndefined()
  })

  test("credentials are same-origin and the URL is not rewritten", async () => {
    stubFetch(jsonResponse(200, { ok: true }))
    await httpTransport("GET", "/admin/users")
    expect(captured!.init.credentials).toBe("same-origin")
    expect(captured!.url).toBe("/admin/users")
  })

  test("a 200 JSON response unwraps to status + data", async () => {
    stubFetch(jsonResponse(200, { items: [] }))
    const result = await httpTransport("GET", "/admin/users")
    expect(result).toEqual({ status: 200, data: { items: [] } })
  })

  test("a 401 does NOT throw - AuthGate depends on the status", async () => {
    stubFetch(jsonResponse(401, { message: "Not authenticated" }))
    let thrown = false
    try {
      const result = await httpTransport("GET", "/admin/auth/me")
      expect(result.status).toBe(401)
      expect(result.data).toEqual({ message: "Not authenticated" })
    } catch {
      thrown = true
    }
    expect(thrown).toBe(false)
  })

  test("an empty body yields null data", async () => {
    stubFetch(() => new Response("", { status: 204 }))
    const result = await httpTransport("DELETE", "/admin/me/telegram")
    expect(result).toEqual({ status: 204, data: null })
  })

  test("text and broken JSON bodies come back as raw strings", async () => {
    stubFetch(() => new Response("plain", { status: 200 }))
    expect((await httpTransport("GET", "/admin/x")).data).toBe("plain")
    stubFetch(
      () =>
        new Response('{"broken": ', {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
    )
    expect((await httpTransport("GET", "/admin/x")).data).toBe('{"broken": ')
  })

  test("an AbortSignal in options reaches fetch", async () => {
    stubFetch(jsonResponse(200, { ok: true }))
    const controller = new AbortController()
    await httpTransport("GET", "/admin/users", undefined, {
      signal: controller.signal,
    })
    expect(captured!.init.signal).toBe(controller.signal)
  })
})
