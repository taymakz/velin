/**
 * The error seam (plan 027): one function every server- and client-side
 * reporter funnels into, so swapping console for Sentry/Datadog touches this
 * file only.
 *
 * Contract:
 * - `reportError(error, context)` - `context` mirrors what Next's
 *   `onRequestError` hands you (`routerKind`, `routePath`, `routeType`,
 *   `renderSource`) plus `digest` and the request's method/url. Do not invent
 *   a different shape, or buyers will translate twice.
 * - **Never log secrets or payloads.** The API routes handle customer data
 *   (order invoices): the context carries route metadata only - no request
 *   bodies, no env values, no names/emails/IDs from the payload. This is the
 *   rule a future contributor will be tempted to break while "debugging".
 * - Console-only by default, one structured line (`[velin:error]` prefix) so
 *   Vercel/Cloudflare log search finds it without any vendor.
 * - **Non-throwing**: a failure inside the reporter must never turn a 500
 *   into a crash-mid-response.
 */

export interface ErrorContext {
  /** What Next reports: "route-handler" | "server-component" | … */
  routerKind?: string
  routePath?: string
  /** What Next reports: "render" | "request" | "action" | "proxy". */
  routeType?: string
  renderSource?: string
  /** Next's stable identifier for a React-processed server error. */
  digest?: string
  /** Request metadata only - never the body. */
  method?: string
  url?: string
}

/** Errors the platform itself recovers from and that carry no actionable
 *  signal. React DOM aborts an in-flight ViewTransition when the tab is
 *  hidden mid-navigation (browsers cancel view transitions on
 *  `document.hidden`), surfacing a Recoverable InvalidStateError. Logging it
 *  as an error would page on ordinary tab-switching. */
const BENIGN_ERROR_PATTERNS: readonly RegExp[] = [
  /Transition was aborted because of invalid state\. Document hidden/i,
]

function isBenign(message: string): boolean {
  return BENIGN_ERROR_PATTERNS.some((pattern) => pattern.test(message))
}

export function reportError(error: unknown, context: ErrorContext = {}): void {
  try {
    const message = error instanceof Error ? error.message : String(error)
    if (isBenign(message)) return
    const digest =
      typeof error === "object" && error !== null && "digest" in error
        ? String((error as { digest: unknown }).digest)
        : context.digest
    // One JSON line - greppable, structured, no vendor needed.
    console.error(
      `[velin:error] ${JSON.stringify({ message, digest, ...context })}`
    )
  } catch {
    // Reporting must never crash the caller.
  }
}
