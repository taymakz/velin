import type { ApiTransport, RequestOptions } from "@workspace/ui/lib/api-core"

/** "http" switches the app onto the real backend; anything else keeps the mock. */
export function resolveTransportMode(raw: string | undefined): "mock" | "http" {
  return raw === "http" ? "http" : "mock"
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (text === "") return null
  const contentType = response.headers.get("content-type") ?? ""
  if (!contentType.includes("json")) return text
  try {
    return JSON.parse(text)
  } catch {
    return text // a truncated/garbage payload must not throw
  }
}

/**
 * Same-origin HTTP transport. Every service URL is relative (`/admin/...`), so
 * the session cookie travels with the request and there is no CORS to arrange.
 *
 * Status handling is deliberately NOT this module's job: it returns
 * `{ status, data }` and lets `api-core` raise `ApiError`, which is what
 * `AuthGate` matches on for 401 (clear cookies → anonymous) and 403 (keep).
 * A network-level failure is the one case that rejects.
 *
 * `skipAuthRefresh` is accepted and ignored on purpose: this template has no
 * refresh flow to skip.
 */
export const httpTransport: ApiTransport = async (
  method,
  url,
  body,
  options
) => {
  const headers: Record<string, string> = { Accept: "application/json" }
  const init: RequestInit = { method, credentials: "same-origin", headers }

  if (body instanceof FormData) {
    init.body = body // let the browser set the multipart boundary
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json"
    init.body = JSON.stringify(body)
  }

  const signal = (options as RequestOptions | undefined)?.signal
  if (signal instanceof AbortSignal) init.signal = signal

  const response = await fetch(url, init)
  return { status: response.status, data: await readBody(response) }
}
