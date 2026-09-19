import type { Instrumentation } from "next"

import { reportError } from "@/lib/report-error"
import { validateEnv } from "@/lib/env"

/**
 * Server instrumentation (plan 027): `register()` runs once per server
 * instance before it accepts requests; `onRequestError` forwards every
 * server-side error to the seam in `lib/report-error.ts`.
 *
 * The env check is strict in production (the server refuses to boot with a
 * broken configuration) and advisory in development (a loud warning, no
 * block). Next evaluates this module during `next build` too — there the
 * check is advisory regardless, so a missing-but-legal variable can never
 * fail a buyer's build (only a real server start).
 */
export function register(): void {
  const issues = validateEnv(process.env)
  if (issues.length === 0) return

  const message = issues
    .map((issue) => `${issue.variable}: ${issue.problem}`)
    .join("; ")

  const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build"
  const isProduction = process.env.NODE_ENV === "production" && !isBuildPhase

  if (isProduction) {
    // Refuse to serve a misconfigured deployment.
    throw new Error(`Invalid environment — ${message}`)
  }
  console.warn(`[velin:env] ${message}`)
}

export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context
) => {
  reportError(err, {
    routerKind: context.routerKind,
    routePath: context.routePath,
    routeType: context.routeType,
    renderSource: context.renderSource,
    method: request.method,
    url: request.path,
    // Prefer Next's stable digest over the message for deduplication.
    digest:
      typeof err === "object" && err !== null && "digest" in err
        ? String((err as { digest: unknown }).digest)
        : undefined,
  })
}
