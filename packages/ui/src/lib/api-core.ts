/**
 * Transport-agnostic API client core.
 *
 * The app wires `createApiStack` with whichever transport it needs (HTTP
 * fetch, or the local mock backend). Every consumer only ever sees the
 * returned client: `get/post/put/patch/delete` resolving to `{ data }`,
 * and `ApiError` carrying the status for 401/403 handling upstream.
 */

export class ApiError extends Error {
  status: number
  payload?: unknown

  constructor(status: number, message: string, payload?: unknown) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.payload = payload
  }
}

export interface ApiResponse<T> {
  data: T
  status: number
}

export interface RequestOptions {
  /** Kept for call-site compatibility; the mock transport has no refresh. */
  skipAuthRefresh?: boolean
  [key: string]: unknown
}

export type ApiTransport = (
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  url: string,
  body?: unknown,
  options?: RequestOptions
) => Promise<{ status: number; data: unknown }>

function request(
  transport: ApiTransport,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
) {
  return async <T>(
    url: string,
    body?: unknown,
    options?: RequestOptions
  ): Promise<ApiResponse<T>> => {
    const res = await transport(method, url, body, options)
    if (res.status >= 400) {
      const message =
        res.data &&
        typeof res.data === "object" &&
        "message" in (res.data as Record<string, unknown>)
          ? String((res.data as Record<string, unknown>).message)
          : `Request failed with status ${res.status}`
      throw new ApiError(res.status, message, res.data)
    }
    return { data: res.data as T, status: res.status }
  }
}

export function createApiStack({ transport }: { transport: ApiTransport }) {
  return {
    createApiClient() {
      return {
        get: request(transport, "GET"),
        post: request(transport, "POST"),
        put: request(transport, "PUT"),
        patch: request(transport, "PATCH"),
        delete: request(transport, "DELETE"),
      }
    },
  }
}
