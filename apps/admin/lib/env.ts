/**
 * Boot-time environment validation (plan 027): the only place allowed to read
 * raw `process.env` for validation. Everything else keeps its documented
 * fallback. Pure and testable - `instrumentation.ts`'s `register()` decides
 * only how loud a failure is (throw in production, warn in dev).
 */

export type EnvIssue = { variable: string; problem: string }

/**
 * Validates the variables the app actually reads (do not invent entries).
 * `NEXT_PUBLIC_STOREFRONT_URL` is legal when unset (products.ts has a
 * documented fallback), but must parse as an http(s) URL when set.
 */
export function validateEnv(
  env: Record<string, string | undefined>
): EnvIssue[] {
  const issues: EnvIssue[] = []
  const storefront = env.NEXT_PUBLIC_STOREFRONT_URL
  if (storefront !== undefined && storefront.trim() !== "") {
    try {
      const url = new URL(storefront)
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        issues.push({
          variable: "NEXT_PUBLIC_STOREFRONT_URL",
          problem: `protocol must be http(s), got "${url.protocol}"`,
        })
      }
    } catch {
      issues.push({
        variable: "NEXT_PUBLIC_STOREFRONT_URL",
        problem: `not a valid URL: "${storefront}"`,
      })
    }
  }
  return issues
}
