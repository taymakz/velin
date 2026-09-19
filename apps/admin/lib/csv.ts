/** Formula leaders Excel/LibreOffice would evaluate. */
const FORMULA_LEADER = /^[=+\-@\t\r]/

/**
 * CSV cell: neutralises formula leaders with a leading apostrophe (the
 * spreadsheet convention for "this is text"), then quotes when the value
 * contains a quote, comma, CR or LF.
 *
 * Tradeoff to keep in mind: the apostrophe is visible in the imported cell.
 * That is the accepted cost of never executing a formula; the alternative is
 * shipping a value an admin will double-click into execution.
 */
export function escapeCsvCell(value: string): string {
  const text = FORMULA_LEADER.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** UTF-8 BOM + header + rows. Values are stringified with `String(v ?? "")`
    - the coercion the exporters have always applied (the users dialog's
    rows carry number fields). */
export function toCsv(
  columns: { key: string; label: string }[],
  rows: Record<string, unknown>[]
): string {
  const BOM = String.fromCharCode(0xfeff)
  const head = columns.map((c) => escapeCsvCell(c.label)).join(",")
  const body = rows.map((row) =>
    columns.map((c) => escapeCsvCell(String(row[c.key] ?? ""))).join(",")
  )
  return `${BOM}${[head, ...body].join("\n")}`
}
