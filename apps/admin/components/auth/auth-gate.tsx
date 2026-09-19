"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import { useAuthBootstrap } from "@/components/auth/auth-bootstrap"
import { useAuthStore } from "@/lib/stores/auth.store"

/**
 * Navigate to /auth when the session is anonymous.
 *
 * Lives at module scope as an event handler for the auth store: the bootstrap
 * handshake EMITS `sessionState: "anonymous"` and this reacts - navigation is
 * a reaction to a store event, not something the effect body does on every
 * mount. Kept out of the effect body deliberately; the effect only wires the
 * subscription.
 *
 * Not gated on `bootstrapping`: `anonymous` is only set once the handshake
 * has settled, and the bootstrap overlay is intentionally kept up for
 * anonymous sessions so this redirect happens underneath it (no shell flash).
 */
function redirectToAuth(
  state: Pick<ReturnType<typeof useAuthStore.getState>, "sessionState">,
  router: ReturnType<typeof useRouter>,
  redirected: React.MutableRefObject<boolean>
): void {
  if (redirected.current) return
  if (state.sessionState !== "anonymous") return

  redirected.current = true
  const path = window.location.pathname + window.location.search
  const backURL = path && !path.startsWith("/auth") ? path : "/"
  router.replace(`/auth?backURL=${encodeURIComponent(backURL)}`)
}

/**
 * Render gate for authenticated areas. Children stay mounted but hidden by
 * the shell's BootstrapLoading overlay until the one-shot /me handshake
 * settles; anonymous visitors get bounced to /auth preserving their path.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const booting = useAuthBootstrap()
  const sessionState = useAuthStore((s) => s.sessionState)

  const redirected = React.useRef(false)

  React.useEffect(() => {
    // Subscribe to auth-store transitions; the handler (above, module scope)
    // performs the redirect, including once immediately for a handshake that
    // already settled anonymous before this subscription attached.
    // A fresh authentication re-arms the redirect so a later logout (this
    // tab or another) bounces to /auth again instead of sticking.
    const onState = (state: Parameters<typeof redirectToAuth>[0]) => {
      if (state.sessionState === "authenticated") {
        redirected.current = false
        return
      }
      redirectToAuth(state, router, redirected)
    }
    const unsubscribe = useAuthStore.subscribe(onState)
    onState(useAuthStore.getState())
    return unsubscribe
  }, [router])

  if (booting || sessionState !== "authenticated") {
    return null
  }

  return <>{children}</>
}
