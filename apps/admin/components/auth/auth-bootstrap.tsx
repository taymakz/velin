"use client"

import { create } from "zustand"
import { ApiError } from "@workspace/ui/lib/api-core"

import { broadcastAuthEvent, subscribeToAuthEvents } from "@/lib/auth-channel"
import { ensureSilentRefresh, stopSilentRefresh } from "@/lib/silent-refresh"
import { clearAuthCookies } from "@/lib/auth"
import { useAuthStore } from "@/lib/stores/auth.store"
import { authService } from "@/services/auth.service"

type AuthBootstrapState = {
  /** True until the real /admin/auth/me handshake has settled. */
  booting: boolean
  finish: () => void
}

const useAuthBootstrapStore = create<AuthBootstrapState>((set) => ({
  booting: true,
  finish: () => set({ booting: false }),
}))

let started = false
let inflight: Promise<void> | null = null

function applyMe(
  store: ReturnType<typeof useAuthStore.getState>,
  me: Awaited<ReturnType<typeof authService.getAdminMe>>
) {
  store.setUser(
    {
      id: me.user.id,
      phone: me.user.phone,
      firstName: me.user.firstName,
      lastName: me.user.lastName,
      avatarUrl: me.user.avatarUrl ?? null,
      hasPassword: me.user.hasPassword,
    },
    me.permissions
  )
}

async function runHandshake(): Promise<void> {
  const store = useAuthStore.getState()
  try {
    const me = await authService.getAdminMe()
    applyMe(store, me)
    // Session confirmed - start (or keep) the silent token-renewal loop.
    ensureSilentRefresh()
  } catch (err) {
    stopSilentRefresh()
    const status = err instanceof ApiError ? err.status : undefined
    if (status === 401) {
      await clearAuthCookies()
    }
    // 403 (session valid but not an admin) intentionally keeps the cookies.
    store.clearUser()
    store.markAnonymous()
  } finally {
    // Anonymous sessions (401/403) keep the bootstrap screen up: the AuthGate
    // bounce to /auth runs underneath the overlay, so the shell never flashes,
    // and the /auth layout drops the flag on arrival. Only a confirmed
    // session reveals the shell here.
    if (useAuthStore.getState().sessionState === "authenticated") {
      useAuthBootstrapStore.getState().finish()
      useAuthStore.getState().setBootstrapping(false)
    }
  }
}

/**
 * Real auth handshake - runs exactly once per tab:
 *
 *   200 → setUser + authenticated
 *   401 → cookie gone/expired → clear residue + anonymous
 *   403 → session valid but not an admin → keep cookies + anonymous
 *
 * Other tabs log out together through the BroadcastChannel, and log back in
 * together too: a "login" event re-runs the handshake for tabs that are
 * still anonymous (e.g. sitting on /auth).
 */
export function startAuthBootstrap(): () => void {
  const offChannel = subscribeToAuthEvents((event) => {
    if (event.type === "logout") {
      stopSilentRefresh()
      useAuthStore.getState().clearUser()
      useAuthStore.getState().markAnonymous()
    } else if (event.type === "login") {
      revalidateAuthBootstrap()
    }
  })

  if (!started) {
    started = true
    inflight = runHandshake().finally(() => {
      inflight = null
    })
  }

  return offChannel
}

/**
 * Re-run the /me handshake (cross-tab login sync). Concurrent calls share
 * one flight; calls after the bootstrap settled still refresh the store so
 * a tab parked on /auth picks up the fresh session.
 */
function revalidateAuthBootstrap(): Promise<void> {
  started = true
  if (!inflight) {
    inflight = runHandshake().finally(() => {
      inflight = null
    })
  }
  return inflight
}

/**
 * Single shared logout path for every logout affordance (profile dropdown,
 * command palette): revoke server-side, clear cookies everywhere, tell the
 * other tabs, then drop to anonymous so the AuthGate bounces to /auth.
 */
export async function performLogout(): Promise<void> {
  try {
    await authService.logout()
  } catch {
    // The session may already be gone server-side - still clear everything
    // client-side so a stale cookie can never resurrect the session.
  }
  stopSilentRefresh()
  await clearAuthCookies()
  broadcastAuthEvent({ type: "logout" })
  const store = useAuthStore.getState()
  store.clearUser()
  store.markAnonymous()
}

/** True while the shell is booting; route content stays mounted but hidden. */
export function useAuthBootstrap() {
  return useAuthBootstrapStore((s) => s.booting)
}

/** Drop the bootstrap screen once /auth has mounted (see runHandshake). */
export function finishAuthBootstrap(): void {
  useAuthBootstrapStore.getState().finish()
  useAuthStore.getState().setBootstrapping(false)
}
