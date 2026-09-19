/** Shared finance-table helpers (data/number formatting only - no React). */

export const financeNumberFormatter = new Intl.NumberFormat("fa-IR")

export function financeToDateValue(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value
  if (typeof value === "string") {
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }
  return null
}
