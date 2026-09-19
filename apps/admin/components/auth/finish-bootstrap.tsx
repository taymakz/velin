"use client"

import * as React from "react"

import { finishAuthBootstrap } from "@/components/auth/auth-bootstrap"

/** The bootstrap handshake keeps its loading screen up for anonymous
    sessions so the AuthGate's bounce to /auth happens underneath it. Once
    the login page has actually mounted, that screen's job is done - drop it
    here so the form is never seen behind (or stuck behind) the overlay. */
export function FinishBootstrap() {
  React.useEffect(() => {
    finishAuthBootstrap()
  }, [])
  return null
}
