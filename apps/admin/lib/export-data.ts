/* Tabular exporters (CSV / JSON / Excel / PDF) for the backup center.
   CSV carries a BOM so Excel opens Persian text correctly; Excel goes
   through SheetJS; PDF is rendered server-side by the export-pdf route
   with pdfcn (Takumi) components. */

import { auditService } from "@/services/audit.service"
import { applicationLogsService } from "@/services/application-logs.service"
import { toCsv } from "./csv"
import {
  CARRIER_LABELS,
  DELIVERY_PAYMENT_LABELS,
  readDeliverySettings,
  summarizeCoverage,
} from "./delivery-settings"
import { readPlatformSettings } from "./platform-settings"
import type { BackupDatasetTable } from "./backup-settings"

export type ExportFormat = "csv" | "json" | "excel" | "pdf"

/** Export offers settings + logs + delivery separately (backup scopes stay
    coarser - settings snapshots already bundle delivery). */
export type ExportDataset = "settings" | "audit" | "app-logs" | "delivery"

export const EXPORT_DATASET_LABELS: Record<ExportDataset, string> = {
  settings: "تنظیمات پلتفرم",
  audit: "لاگ حسابرسی",
  "app-logs": "لاگ برنامه",
  delivery: "روش‌های حمل‌ونقل",
}

/** Exporter tables share the snapshot dataset shape so snapshots can be
    re-exported later. */
export type ExportTable = BackupDatasetTable
export type ExportColumn = BackupDatasetTable["columns"][number]

const OUTCOME_FA: Record<string, string> = {
  SUCCESS: "موفق",
  FAILURE: "ناموفق",
  DENIED: "رد شده",
}

const faDateTime = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  dateStyle: "medium",
  timeStyle: "short",
})

function fmtDate(iso: string): string {
  try {
    return faDateTime.format(new Date(iso))
  } catch {
    return iso
  }
}

function actorName(log: {
  actorFirstName: string | null
  actorLastName: string | null
  actorLabel: string | null
}): string {
  const full = [log.actorFirstName, log.actorLastName]
    .filter(Boolean)
    .join(" ")
    .trim()
  return full || log.actorLabel || "-"
}

/** First 200 rows of a dataset, shaped as a Persian-labeled table. */
export async function buildExportTable(
  dataset: ExportDataset
): Promise<ExportTable> {
  if (dataset === "settings") {
    const platform = readPlatformSettings()
    const delivery = readDeliverySettings()
    const rows: Record<string, string>[] = [
      {
        section: "فروشگاه",
        key: "نام فروشگاه",
        value: platform.storeName || "-",
      },
      {
        section: "فروشگاه",
        key: "تلفن پشتیبانی",
        value: platform.supportPhone || "-",
      },
      {
        section: "فروشگاه",
        key: "ایمیل پشتیبانی",
        value: platform.supportEmail || "-",
      },
      {
        section: "فروشگاه",
        key: "وضعیت",
        value: platform.storeOpen ? "باز" : "بسته",
      },
      { section: "مالی و منطقه‌ای", key: "واحد پول", value: platform.currency },
      {
        section: "مالی و منطقه‌ای",
        key: "مالیات (٪)",
        value: platform.taxPercent,
      },
      {
        section: "مالی و منطقه‌ای",
        key: "قیمت‌ها شامل مالیات",
        value: platform.pricesIncludeTax ? "بله" : "خیر",
      },
      { section: "درگاه پرداخت", key: "درگاه فعال", value: platform.gateway },
      {
        section: "درگاه پرداخت",
        key: "وضعیت اتصال",
        value: platform.gatewayStatus,
      },
      ...delivery.methods.map((m, i) => ({
        section: "حمل‌ونقل",
        key: `روش ${i + 1} (${m.carrier})`,
        value: m.enabled ? `فعال · ${m.price}` : "غیرفعال",
      })),
    ]
    return {
      title: "خروجی تنظیمات",
      subtitle: `ولین · ${fmtDate(new Date().toISOString())}`,
      columns: [
        { key: "section", label: "بخش" },
        { key: "key", label: "کلید" },
        { key: "value", label: "مقدار" },
      ],
      rows,
    }
  }

  if (dataset === "audit") {
    const page = await auditService.list({ page: 1, pageSize: 200 })
    return {
      title: "خروجی لاگ حسابرسی",
      subtitle: `ولین · ${fmtDate(new Date().toISOString())} · ${page.total} رویداد`,
      columns: [
        { key: "time", label: "زمان" },
        { key: "event", label: "رویداد" },
        { key: "outcome", label: "نتیجه" },
        { key: "actor", label: "کاربر" },
        { key: "ip", label: "IP" },
      ],
      rows: page.items.map((log) => ({
        time: fmtDate(log.occurredAt),
        event: log.eventType,
        outcome: OUTCOME_FA[log.outcome] ?? log.outcome,
        actor: `${actorName(log)} · ${log.actorPhone || "-"}`,
        ip: log.ipAddress ?? "-",
      })),
    }
  }

  if (dataset === "delivery") {
    const delivery = readDeliverySettings()
    return {
      title: "خروجی روش‌های حمل‌ونقل",
      subtitle: `ولین · ${fmtDate(new Date().toISOString())}`,
      columns: [
        { key: "carrier", label: "شرکت حمل" },
        { key: "status", label: "وضعیت" },
        { key: "price", label: "هزینه" },
        { key: "minPrice", label: "حداقل سفارش" },
        { key: "payment", label: "پرداخت" },
        { key: "coverage", label: "پوشش" },
      ],
      rows: delivery.methods.map((m) => ({
        carrier: CARRIER_LABELS[m.carrier] ?? m.carrier,
        status: m.enabled ? "فعال" : "غیرفعال",
        price: m.price || "-",
        minPrice: m.minPrice || "-",
        payment: DELIVERY_PAYMENT_LABELS[m.payment] ?? m.payment,
        coverage: summarizeCoverage(m.coverage),
      })),
    }
  }

  const page = await applicationLogsService.list({
    page: 1,
    pageSize: 200,
  })
  return {
    title: "خروجی لاگ برنامه",
    subtitle: `ولین · ${fmtDate(new Date().toISOString())} · ${page.total} لاگ`,
    columns: [
      { key: "time", label: "زمان" },
      { key: "severity", label: "شدت" },
      { key: "kind", label: "نوع" },
      { key: "method", label: "متد" },
      { key: "path", label: "مسیر" },
      { key: "status", label: "وضعیت" },
    ],
    rows: page.items.map((log) => ({
      time: fmtDate(log.occurredAt),
      severity: log.severity,
      kind: log.kind,
      method: log.method || "-",
      path: log.path || "-",
      status: log.statusCode != null ? String(log.statusCode) : "-",
    })),
  }
}

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function tableToCSV(table: ExportTable): string {
  return toCsv(table.columns, table.rows)
}

export function downloadCSV(filename: string, table: ExportTable) {
  downloadBlob(
    filename,
    new Blob([tableToCSV(table)], { type: "text/csv;charset=utf-8" })
  )
}

export function downloadJSON(filename: string, data: unknown) {
  downloadBlob(
    filename,
    new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json;charset=utf-8",
    })
  )
}

/** SheetJS - dynamically imported so the editor bundle stays lean. */
export async function downloadExcel(filename: string, table: ExportTable) {
  await downloadExcelMulti(filename, [{ sheet: "گزارش", table }])
}

export async function downloadExcelMulti(
  filename: string,
  sheets: { sheet: string; table: ExportTable }[]
) {
  const XLSX = await import("xlsx")
  const book = XLSX.utils.book_new()
  for (const { sheet: name, table } of sheets) {
    const sheet = XLSX.utils.json_to_sheet(
      table.rows.map((row) => {
        const out: Record<string, string> = {}
        for (const col of table.columns) out[col.label] = row[col.key] ?? ""
        return out
      })
    )
    // Right-to-left sheet view for Persian workbooks.
    sheet["!dir"] = "rtl"
    // Sheet names cap at 31 chars.
    XLSX.utils.book_append_sheet(book, sheet, name.slice(0, 31))
  }
  XLSX.writeFile(book, filename)
}

/** Server-rendered with pdfcn (Takumi) - Persian font embedded. */
export async function downloadPDF(filename: string, table: ExportTable) {
  await downloadPDFMulti(filename, table.title, table.subtitle, [
    { heading: null, table },
  ])
}

export async function downloadPDFMulti(
  filename: string,
  title: string,
  subtitle: string,
  sections: { heading: string | null; table: ExportTable }[]
) {
  const res = await fetch("/api/backups/export-pdf", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title,
      subtitle,
      columns: sections[0]?.table.columns ?? [],
      rows: (sections[0]?.table.rows ?? []).slice(0, 300),
      sections: sections.map((s) => ({
        heading: s.heading,
        columns: s.table.columns,
        rows: s.table.rows.slice(0, 300),
      })),
    }),
  })
  if (!res.ok) throw new Error("pdf-export-failed")
  const blob = await res.blob()
  downloadBlob(filename, blob)
}

export function exportFileName(dataset: string, format: ExportFormat): string {
  const ext = format === "excel" ? "xlsx" : format
  const stamp = new Date().toISOString().slice(0, 10)
  return `velin-${dataset}-${stamp}.${ext}`
}
