"use client"

import { useState } from "react"
import {
  FileJsonIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  TableIcon,
} from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { toastManager } from "@workspace/ui/components/toast"
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogDescription,
  ResponsiveDialogDesktopOnly,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { cn } from "@workspace/ui/lib/utils"
import { formatBytes } from "@/lib/backup-settings"
import {
  buildExportTable,
  downloadCSV,
  downloadExcelMulti,
  downloadJSON,
  EXPORT_DATASET_LABELS,
  exportFileName,
  type ExportDataset,
  type ExportFormat,
  type ExportTable,
} from "@/lib/export-data"

// Formats offered in the UI. PDF (pdfcn) stays wired in lib/export-data -
// temporarily hidden from the dialog.
const FORMATS: {
  id: ExportFormat
  label: string
  meta: string
  Icon: typeof FileTextIcon
}[] = [
  {
    id: "csv",
    label: "CSV",
    meta: "صفحه‌گسترده · سازگار با اکسل",
    Icon: FileSpreadsheetIcon,
  },
  {
    id: "excel",
    label: "Excel",
    meta: "ورک‌بوک xlsx · یک شیت برای هر مجموعه",
    Icon: TableIcon,
  },
  { id: "json", label: "JSON", meta: "خام، همراه متادیتا", Icon: FileJsonIcon },
]

const DATASETS: ExportDataset[] = ["settings", "audit", "app-logs", "delivery"]

const INCLUDE_OPTIONS: Record<ExportDataset, { id: string; label: string }[]> =
  {
    settings: [
      { id: "store", label: "اطلاعات فروشگاه" },
      { id: "finance", label: "مالی و منطقه‌ای" },
      { id: "shipping", label: "حمل‌ونقل" },
    ],
    audit: [
      { id: "actor", label: "ستون کاربر" },
      { id: "ip", label: "ستون IP" },
    ],
    "app-logs": [
      { id: "path", label: "ستون مسیر" },
      { id: "status", label: "ستون وضعیت" },
    ],
    delivery: [
      { id: "status", label: "ستون وضعیت" },
      { id: "price", label: "ستون هزینه" },
      { id: "payment", label: "ستون پرداخت" },
      { id: "coverage", label: "ستون پوشش" },
    ],
  }

const SETTING_SECTIONS: Record<string, string> = {
  فروشگاه: "store",
  "مالی و منطقه‌ای": "finance",
  "درگاه پرداخت": "finance",
  حمل‌ونقل: "shipping",
}

function applyIncludes(
  dataset: ExportDataset,
  table: ExportTable,
  included: Set<string>
): ExportTable {
  if (dataset === "settings") {
    return {
      ...table,
      rows: table.rows.filter((r) =>
        included.has(SETTING_SECTIONS[r.section ?? ""] ?? "")
      ),
    }
  }
  // Detail datasets: option ids match column keys, so unchecked options drop
  // their column outright. Single pass - build the drop set while checking.
  const dropKeys: Set<string> = new Set()
  for (const option of INCLUDE_OPTIONS[dataset]) {
    if (!included.has(option.id)) dropKeys.add(option.id)
  }
  if (dropKeys.size === 0) return table
  return {
    ...table,
    columns: table.columns.filter((c) => !dropKeys.has(c.key)),
  }
}

function defaultIncludes(): Record<ExportDataset, Set<string>> {
  return {
    settings: new Set(INCLUDE_OPTIONS.settings.map((o) => o.id)),
    audit: new Set(INCLUDE_OPTIONS.audit.map((o) => o.id)),
    "app-logs": new Set(INCLUDE_OPTIONS["app-logs"].map((o) => o.id)),
    delivery: new Set(INCLUDE_OPTIONS.delivery.map((o) => o.id)),
  }
}

export function ExportDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [datasets, setDatasets] = useState<Set<ExportDataset>>(
    () => new Set(DATASETS)
  )
  const [format, setFormat] = useState<ExportFormat>("csv")
  const [included, setIncluded] =
    useState<Record<ExportDataset, Set<string>>>(defaultIncludes)
  const [loading, setLoading] = useState(false)
  // Datasets in canonical order, filtered to the user's selection - used by
  // both the export builder and the include-options panel.
  const ordered = DATASETS.filter((d) => datasets.has(d))

  const toggleDataset = (dataset: ExportDataset) => {
    setDatasets((prev) => {
      const next = new Set(prev)
      if (next.has(dataset)) next.delete(dataset)
      else next.add(dataset)
      return next
    })
  }

  const toggleInclude = (dataset: ExportDataset, id: string) => {
    setIncluded((prev) => {
      const next = new Set(prev[dataset])
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return { ...prev, [dataset]: next }
    })
  }

  const handleExport = async () => {
    if (datasets.size === 0) {
      toastManager.add({
        title: "یک مجموعه داده را انتخاب کنید",
        type: "error",
      })
      return
    }
    setLoading(true)
    try {
      const first = ordered[0]
      if (!first) {
        toastManager.add({
          title: "یک مجموعه داده را انتخاب کنید",
          type: "error",
        })
        return
      }
      const tables = await Promise.all(
        ordered.map(async (dataset) => ({
          dataset,
          table: applyIncludes(
            dataset,
            await buildExportTable(dataset),
            included[dataset]
          ),
        }))
      ).then((entries) => new Map(entries.map((e) => [e.dataset, e.table])))
      const multi = ordered.length > 1
      const stamp = new Date().toISOString().slice(0, 10)
      if (format === "csv") {
        for (const dataset of ordered) {
          downloadCSV(
            exportFileName(dataset, format),
            tables.get(dataset) as ExportTable
          )
          await new Promise((r) => window.setTimeout(r, 300))
        }
      } else if (format === "json") {
        if (!multi) {
          const table = tables.get(first) as ExportTable
          downloadJSON(exportFileName(first, format), {
            title: table.title,
            subtitle: table.subtitle,
            columns: table.columns,
            rows: table.rows,
          })
        } else {
          downloadJSON(`velin-multi-${stamp}.json`, {
            title: "خروجی چندگانه",
            exportedAt: new Date().toISOString(),
            datasets: Object.fromEntries(
              ordered.map((dataset) => {
                const table = tables.get(dataset) as ExportTable
                return [
                  dataset,
                  {
                    title: table.title,
                    columns: table.columns,
                    rows: table.rows,
                  },
                ]
              })
            ),
          })
        }
      } else if (format === "excel") {
        await downloadExcelMulti(
          multi ? `velin-multi-${stamp}.xlsx` : exportFileName(first, format),
          ordered.map((dataset) => ({
            sheet: EXPORT_DATASET_LABELS[dataset],
            table: tables.get(dataset) as ExportTable,
          }))
        )
      }
      toastManager.add({ title: "فایل خروجی دانلود شد", type: "success" })
      onOpenChange(false)
    } catch {
      toastManager.add({ title: "خطا در تهیه خروجی", type: "error" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-md">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>خروجی گرفتن</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            چند مجموعه را انتخاب کنید؛ اکسل در یک فایل ترکیب می‌شود.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-5">
          <Field>
            <FieldLabel>مجموعه‌های داده</FieldLabel>
            <div className="flex flex-col gap-2">
              {DATASETS.map((d) => {
                const active = datasets.has(d)
                return (
                  <label
                    key={d}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                      active
                        ? "border-foreground/60 bg-foreground/4"
                        : "border-border/60 hover:border-foreground/30"
                    )}
                  >
                    <Checkbox
                      checked={active}
                      onCheckedChange={() => toggleDataset(d)}
                      className="shrink-0"
                      aria-label={EXPORT_DATASET_LABELS[d]}
                    />
                    <span className="flex-1 text-sm">
                      {EXPORT_DATASET_LABELS[d]}
                    </span>
                    {d !== "settings" && d !== "delivery" ? (
                      <span className="shrink-0 font-mono text-xss text-muted-foreground">
                        200 ردیف آخر
                      </span>
                    ) : null}
                  </label>
                )
              })}
            </div>
          </Field>

          <Field>
            <FieldLabel>قالب</FieldLabel>
            <div className="flex flex-col gap-2">
              {FORMATS.map((f) => {
                const active = format === f.id
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormat(f.id)}
                    aria-pressed={active}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-right transition-colors",
                      active
                        ? "border-foreground/60 bg-foreground/4"
                        : "border-border/60 hover:border-foreground/30"
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "size-3.5 shrink-0 rounded-full border",
                        active
                          ? "ring-offset-background border-foreground bg-foreground ring-2 ring-foreground/20 ring-offset-2"
                          : "border-border"
                      )}
                    />
                    <f.Icon className="size-4 shrink-0 opacity-70" />
                    <span className="flex-1">
                      <span dir="ltr" className="block font-mono text-sm">
                        {f.label}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {f.meta}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </Field>

          {ordered.flatMap((d: ExportDataset) =>
            datasets.has(d)
              ? [
                  <Field key={d}>
                    <FieldLabel>
                      شامل باشد · {EXPORT_DATASET_LABELS[d]}
                    </FieldLabel>
                    <div className="flex flex-col gap-1.5">
                      {INCLUDE_OPTIONS[d].map((o) => (
                        <label
                          key={o.id}
                          className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-foreground/3"
                        >
                          <Checkbox
                            checked={included[d].has(o.id)}
                            onCheckedChange={() => toggleInclude(d, o.id)}
                            className="shrink-0"
                            aria-label={`${o.label} · ${EXPORT_DATASET_LABELS[d]}`}
                          />
                          <span className="text-sm">{o.label}</span>
                        </label>
                      ))}
                    </div>
                  </Field>,
                ]
              : []
          )}
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter className="sm:justify-between">
          <span className="hidden text-xs text-muted-foreground sm:inline">
            حجم تقریبی · {formatBytes(datasets.size * 200 * 140)}
          </span>
          <span className="flex w-full items-center gap-2 sm:w-auto">
            <ResponsiveDialogDesktopOnly>
              <ResponsiveDialogClose
                render={
                  <Button variant="ghost" type="button" disabled={loading} />
                }
              >
                انصراف
              </ResponsiveDialogClose>
            </ResponsiveDialogDesktopOnly>
            <Button
              type="button"
              loading={loading}
              disabled={datasets.size === 0}
              onClick={handleExport}
              className="h-9 w-full sm:h-8 sm:w-auto"
            >
              خروجی گرفتن
            </Button>
          </span>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}
