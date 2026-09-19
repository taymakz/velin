/**
 * Display formatting helpers for the Persian UI.
 */

/** Convert every ASCII digit in the input to a Persian digit. */
export function toFa(value: string | number): string {
  return String(value).replace(/\d/g, (d) =>
    String.fromCharCode(0x06f0 + Number(d))
  )
}

// Hoisted - rebuilding an Intl formatter per call is expensive.
const groupingFormatter = new Intl.NumberFormat("en-US")

/** Group digits with a thousands separator, then Persianize them. */
export function toFaNumber(value: number): string {
  return toFa(groupingFormatter.format(value))
}

const FA_COMPACT_UNITS: [limit: number, label: string][] = [
  [1_000_000_000, "میلیارد"],
  [1_000_000, "میلیون"],
  [1_000, "هزار"],
]

/**
 * Compact a big number to rounded Persian units - `۶٬۴۳۹٬۶۷۳٬۵۷۵` becomes
 * `۶ میلیارد`. Rounds to the nearest whole unit; anything below a thousand
 * renders in full via `toFaNumber`.
 */
export function toFaCompact(value: number): string {
  if (!Number.isFinite(value)) return toFaNumber(0)
  const sign = value < 0 ? "-" : ""
  const abs = Math.abs(value)
  for (const [limit, label] of FA_COMPACT_UNITS) {
    if (abs >= limit) {
      return `${sign}${toFaNumber(Math.round(abs / limit))} ${label}`
    }
  }
  return `${sign}${toFaNumber(abs)}`
}

/** Convert Persian/Arabic-Indic digits back to ASCII and strip the rest. */
export function toEnDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
}

/**
 * Format an Iranian mobile as `0935 123 4567` (4-3-4 grouping), then
 * Persianize it. Accepts +98/98/0098 prefixes and Persian digits; anything
 * that isn't an 11-digit `0…` number falls back to plain Persian digits.
 */
export function formatPhone(phone: string): string {
  const digits = toEnDigits(phone)
    .replace(/\D/g, "")
    .replace(/^(?:\+?98|0098)/, "0")
  if (/^0\d{10}$/.test(digits)) {
    return toFa(
      `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`
    )
  }
  return toFa(digits)
}
