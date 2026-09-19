"use client"

/**
 * Silent refresh-token renewal (template simulator, plan: extras).
 *
 * Shape your real auth the same way: access tokens live in memory only -
 * never localStorage - a timer renews shortly before expiry, and a failed
 * renewal signs the tab out through the auth channel so every other tab
 * follows. The mock backend's `/admin/auth/refresh` returns demo tokens and
 * a short `expiresIn` (900s) so the loop is observable while developing.
 */

import { broadcastAuthEvent } from "@/lib/auth-channel"
import { authService } from "@/services/auth.service"

/** Renew this long before the access token expires. */
const RENEW_BEFORE_S = 60
/** First renewal after login/boot, so the mechanism shows itself quickly. */
const FIRST_RENEWAL_MS = 5_000

let timer: ReturnType<typeof setTimeout> | null = null
let inFlight: Promise<void> | null = null

function schedule(delayMs: number) {
  if (timer !== null) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = null
    void renew()
  }, delayMs)
}

async function renew(): Promise<void> {
  if (inFlight) return inFlight
  inFlight = (async () => {
    try {
      const tokens = await authService.refreshSession()
      // Never log token values - the expiry cadence is the debuggable part.
      console.debug(
        `[velin:auth] access token renewed, next in ${tokens.expiresIn - RENEW_BEFORE_S}s`
      )
      schedule(Math.max(5, tokens.expiresIn - RENEW_BEFORE_S) * 1000)
    } catch {
      // The session is gone (expired refresh / revoked) - sign this tab
      // out; the broadcast signs the others out too.
      stopSilentRefresh()
      broadcastAuthEvent({ type: "logout" })
    } finally {
      inFlight = null
    }
  })()
  return inFlight
}

/** Starts the loop if idle. Called once the bootstrap knows there is a
    session (a signed-out tab gets a 401 and signs out via the catch). */
export function ensureSilentRefresh(): void {
  if (timer !== null || inFlight) return
  schedule(FIRST_RENEWAL_MS)
}

export function stopSilentRefresh(): void {
  if (timer !== null) clearTimeout(timer)
  timer = null
}
