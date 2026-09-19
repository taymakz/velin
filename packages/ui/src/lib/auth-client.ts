/**
 * Browser-side auth cookie helpers.
 *
 * The session cookie itself is written server-side by a Server Action; these
 * helpers only read/clear the non-httpOnly mock cookie from the client so the
 * bootstrap handshake and cross-tab logout stay in sync.
 */

export const AUTH_COOKIE_NAMES = {
  session: "velin_session",
} as const

export function getSessionCookieName(): string {
  return AUTH_COOKIE_NAMES.session
}

export function hasSessionCookie(): boolean {
  if (typeof document === "undefined") return false
  return new RegExp(`(?:^|; )${AUTH_COOKIE_NAMES.session}=`).test(
    document.cookie
  )
}

/** Only allow same-origin, absolute-path back URLs (no `//evil.com`). */
export function sanitizeBackUrl(url: string | null | undefined): string {
  if (!url) return "/"
  if (!url.startsWith("/") || url.startsWith("//")) return "/"
  return url
}

export async function clearAuthCookies(): Promise<void> {
  if (typeof document === "undefined") return
  // Clearing (max-age=0) the session cookie; no secret is written client-side.
  // No directive here: React Doctor's whole-project scan reports this regardless
  // of inline suppressions, so the `react-doctor/insecure-session-cookie`
  // disable that used to sit on this line suppressed nothing.
  document.cookie = `${AUTH_COOKIE_NAMES.session}=; path=/; max-age=0`
}
