import { render } from "takumi-pdf/next"
import { googleFonts } from "@takumi-rs/helpers"

import { reportError } from "@/lib/report-error"
import { buildBackupPdfElement, type BackupPdfSection } from "./backup-document"

const MAX_ROWS = 300
const MAX_CELL = 500

function asString(value: unknown): string {
  return typeof value === "string" ? value.slice(0, MAX_CELL) : ""
}

function sanitizeColumns(input: unknown) {
  if (!Array.isArray(input)) return []
  const columns: { key: string; label: string }[] = []
  for (const c of input.slice(0, 12)) {
    const col = c as { key?: unknown; label?: unknown }
    const key = asString(col.key)
    const label = asString(col.label)
    if (key && label) columns.push({ key, label })
  }
  return columns
}

function sanitizeRows(input: unknown, columns: { key: string }[]) {
  if (!Array.isArray(input)) return []
  return (input as Record<string, unknown>[])
    .filter((r) => typeof r === "object" && r !== null)
    .slice(0, MAX_ROWS)
    .map((r) => {
      const out: Record<string, string> = {}
      for (const c of columns) {
        const value = r[c.key]
        out[c.key] = typeof value === "string" ? value.slice(0, MAX_CELL) : ""
      }
      return out
    })
}

/** Renders a Persian backup report to PDF with pdfcn (Takumi) components. */
export async function POST(req: Request) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: "bad-request" }, { status: 400 })
  }
  const v = body as {
    title?: unknown
    subtitle?: unknown
    columns?: unknown
    rows?: unknown
    sections?: unknown
  }
  if (
    typeof v.title !== "string" ||
    typeof v.subtitle !== "string" ||
    !Array.isArray(v.columns) ||
    !Array.isArray(v.rows)
  ) {
    return Response.json({ error: "bad-request" }, { status: 400 })
  }

  const columns = sanitizeColumns(v.columns)
  const rows = sanitizeRows(v.rows, columns)
  const sections: BackupPdfSection[] = []
  if (Array.isArray(v.sections)) {
    for (const s of v.sections.slice(0, 4)) {
      const section = s as {
        heading?: unknown
        columns?: unknown
        rows?: unknown
      }
      const sectionColumns = sanitizeColumns(section.columns)
      const sectionRows = sanitizeRows(section.rows, sectionColumns)
      if (sectionColumns.length === 0 || sectionRows.length === 0) continue
      sections.push({
        heading:
          typeof section.heading === "string"
            ? section.heading.slice(0, 120)
            : null,
        columns: sectionColumns,
        rows: sectionRows,
      })
    }
  }
  if (columns.length === 0 || rows.length === 0) {
    return Response.json({ error: "empty" }, { status: 400 })
  }

  // Vazirmatn so Persian text shapes and embeds correctly. If the font
  // CDN is unreachable the document still renders with fallback fonts.
  let fonts: Awaited<ReturnType<typeof googleFonts>> = []
  try {
    fonts = await googleFonts(["Vazirmatn"])
  } catch {
    fonts = []
  }

  try {
    const pdf = await render(
      buildBackupPdfElement({
        title: v.title.slice(0, 120),
        subtitle: v.subtitle.slice(0, 200),
        columns,
        rows,
        sections,
      }),
      { size: "a4", fonts }
    )
    return new Response(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="velin-report.pdf"`,
      },
    })
  } catch (error) {
    // Route metadata only - never the payload (see lib/report-error.ts).
    reportError(error, {
      routerKind: "route-handler",
      routePath: "/api/backups/export-pdf",
    })
    return Response.json({ error: "render-failed" }, { status: 500 })
  }
}
