// Client instrumentation (plan 027, pairs with plan 016's error boundaries):
// forwards unhandled errors and rejections that never reach a React boundary
// (event handlers, timers, storage callbacks) to the shared seam. Boundary
// errors (render throws) are already reported by error.tsx/global-error.tsx.
// Next only injects this file into the browser; the guards satisfy the
// no-unguarded-browser-global rule and are no-ops at runtime.
import { reportError } from "@/lib/report-error"

if (typeof window !== "undefined") {
  window.addEventListener("error", (event) => {
    reportError(event.error ?? event.message, {
      routePath: window.location.pathname,
    })
  })

  window.addEventListener("unhandledrejection", (event) => {
    reportError(event.reason, {
      routePath: window.location.pathname,
    })
  })
}
