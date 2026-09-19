"use client"

import { useState } from "react"
import { FileJsonIcon, FileSpreadsheetIcon, FileTextIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { toastManager } from "@workspace/ui/components/toast"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { cn } from "@workspace/ui/lib/utils"

import { users, statusLabels, roleLabels, type User } from "../_data/users"
import { toCsv } from "@/lib/csv"

type ExportType = "excel" | "json" | "csv"
type ExportScope = "filtered" | "page" | "all"

const TYPES: {
  id: ExportType
  label: string
  meta: string
  Icon: typeof FileTextIcon
}[] = [
  {
    id: "excel",
    label: "Excel",
    meta: "ورک‌بوک xlsx",
    Icon: FileSpreadsheetIcon,
  },
  { id: "json", label: "JSON", meta: "خام، همراه متادیتا", Icon: FileJsonIcon },
  { id: "csv", label: "CSV", meta: "سازگار با اکسل", Icon: FileTextIcon },
]

function toRows(list: User[]) {
  return list.map((u) => ({
    شناسه: u.id,
    نام: u.name,
    "شماره موبایل": u.phone,
    وضعیت: statusLabels[u.status],
    نقش: roleLabels[u.role],
    "تعداد سفارش": u.orders,
    "مجموع خرید (تومان)": u.totalSpent,
    "رمز عبور": u.hasPassword ? "دارد" : "ندارد",
    "ورود دومرحله‌ای": u.twoFactorEnabled ? "فعال" : "غیرفعال",
    "تلگرام متصل": u.telegramLinked ? "بله" : "خیر",
    "تاریخ عضویت": formatDate(u.createdAt, "yyyy/MM/dd"),
  }))
}

function download(fileName: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
}

export function ExportUsersDialog({
  open,
  onOpenChange,
  filteredRows,
  pageRows,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Rows after filters (pre-pagination). Defaults to all users. */
  filteredRows?: User[]
  /** Rows on the current page. Falls back to filteredRows. */
  pageRows?: User[]
}) {
  const [type, setType] = useState<ExportType>("excel")
  const [scope, setScope] = useState<ExportScope>("filtered")
  const [loading, setLoading] = useState(false)

  const filtered = filteredRows ?? users
  const page = pageRows ?? filtered
  const activeRows =
    scope === "all" ? users : scope === "page" ? page : filtered

  const SCOPES: { id: ExportScope; label: string; count: number }[] = [
    { id: "filtered", label: "نتایج فیلترشده", count: filtered.length },
    { id: "page", label: "صفحه جاری", count: page.length },
    { id: "all", label: "همه کاربران", count: users.length },
  ]

  const handleExport = async () => {
    if (activeRows.length === 0) {
      toastManager.add({ title: "ردیفی برای خروجی وجود ندارد", type: "error" })
      return
    }
    setLoading(true)
    try {
      const rows = toRows(activeRows)
      const stamp = new Date().toISOString().slice(0, 10)
      if (type === "excel") {
        const XLSX = await import("xlsx")
        const ws = XLSX.utils.json_to_sheet(rows)
        const wb = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(wb, ws, "کاربران")
        const out = XLSX.write(wb, { bookType: "xlsx", type: "array" })
        download(
          `velin-users-${scope}-${stamp}.xlsx`,
          new Blob([out], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          })
        )
      } else if (type === "json") {
        download(
          `velin-users-${scope}-${stamp}.json`,
          new Blob(
            [
              JSON.stringify(
                {
                  app: "velin-admin",
                  exportedAt: new Date().toISOString(),
                  scope,
                  count: rows.length,
                  users: rows,
                },
                null,
                2
              ),
            ],
            { type: "application/json" }
          )
        )
      } else {
        const headers = Object.keys(rows[0] ?? {})
        const columns = headers.map((key) => ({ key, label: key }))
        const csv = toCsv(columns, rows)
        download(
          `velin-users-${scope}-${stamp}.csv`,
          new Blob([csv], { type: "text/csv;charset=utf-8" })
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
          <ResponsiveDialogTitle>خروجی کاربران</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            محدوده و قالب فایل خروجی را انتخاب کنید.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-4">
          <div
            className="flex flex-col gap-2"
            role="radiogroup"
            aria-label="محدوده خروجی"
          >
            {SCOPES.map(({ id, label, count }) => {
              const active = scope === id
              return (
                <label
                  key={id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                    active
                      ? "border-foreground/60 bg-foreground/4"
                      : "border-border/60 hover:border-foreground/30"
                  )}
                >
                  <input
                    type="radio"
                    name="users-export-scope"
                    checked={active}
                    onChange={() => setScope(id)}
                    className="accent-foreground"
                    aria-label={label}
                  />
                  <span className="flex-1 text-sm">{label}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {count.toLocaleString("fa-IR")} ردیف
                  </span>
                </label>
              )
            })}
          </div>
          <div
            className="flex flex-col gap-2"
            role="radiogroup"
            aria-label="قالب فایل"
          >
            {TYPES.map(({ id, label, meta, Icon }) => {
              const active = type === id
              return (
                <label
                  key={id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                    active
                      ? "border-foreground/60 bg-foreground/4"
                      : "border-border/60 hover:border-foreground/30"
                  )}
                >
                  <input
                    type="radio"
                    name="users-export-type"
                    checked={active}
                    onChange={() => setType(id)}
                    className="accent-foreground"
                    aria-label={label}
                  />
                  <Icon className="size-4 text-muted-foreground" />
                  <span className="flex-1 text-sm">{label}</span>
                  <span className="text-xs text-muted-foreground">{meta}</span>
                </label>
              )
            })}
          </div>
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter className="text-left">
          <ResponsiveDialogClose render={<Button variant="ghost" />}>
            انصراف
          </ResponsiveDialogClose>
          <Button
            loading={loading}
            onClick={handleExport}
            disabled={activeRows.length === 0}
          >
            دانلود خروجی
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}
