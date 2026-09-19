/** Default simulated latency for the mock transport (ms): none - responses
    resolve as fast as the browser allows, so navigations swap the moment
    data lands. */
export const DEFAULT_LATENCY_MS = 0

/**
 * `NEXT_PUBLIC_MOCK_LATENCY_MS` adds simulated latency back in (ms) - useful
 * for demoing loading states or tuning the feel against a slow real backend.
 * Anything not a non-negative finite number falls back to the default.
 */
export function resolveMockLatency(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") return DEFAULT_LATENCY_MS
  const value = Number(raw)
  if (!Number.isFinite(value) || value < 0) return DEFAULT_LATENCY_MS
  return Math.floor(value)
}
