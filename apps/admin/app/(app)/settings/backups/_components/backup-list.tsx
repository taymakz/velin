"use client"

import { useState } from "react"
import {
  DatabaseBackupIcon,
  DownloadIcon,
  PlusIcon,
  RotateCcwIcon,
} from "lucide-react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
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
import { toastManager } from "@workspace/ui/components/toast"
import { Tip } from "@workspace/ui/components/tooltip"
import {
  BACKUP_SCOPE_LABELS,
  deleteBackupRecord,
  formatBackupDate,
  formatBytes,
  getBackupPayload,
  type BackupRecord,
} from "@/lib/backup-settings"
import { downloadJSON } from "@/lib/export-data"

import { applySnapshot } from "./restore-snapshot"

function handleDownload(record: BackupRecord) {
  const payload = getBackupPayload(record.id)
  if (!payload) {
    toastManager.add({ title: "فایل این نسخه یافت نشد", type: "error" })
    return
  }
  downloadJSON(`velin-backup-${record.id.slice(0, 8)}.json`, payload)
}

export function BackupList({
  records,
  onCreate,
}: {
  records: BackupRecord[]
  onCreate: () => void
}) {
  const [pendingDelete, setPendingDelete] = useState<BackupRecord | null>(null)
  const [pendingRestore, setPendingRestore] = useState<BackupRecord | null>(
    null
  )

  const handleRestore = () => {
    if (!pendingRestore) return
    const payload = getBackupPayload(pendingRestore.id)
    if (!payload) {
      toastManager.add({ title: "فایل این نسخه یافت نشد", type: "error" })
      setPendingRestore(null)
      return
    }
    applySnapshot(payload)
    toastManager.add({
      title: "تنظیمات از نسخه پشتیبان بازیابی شد",
      type: "success",
    })
    setPendingRestore(null)
  }

  const handleDelete = () => {
    if (!pendingDelete) return
    deleteBackupRecord(pendingDelete.id)
    toastManager.add({ title: "نسخه پشتیبان حذف شد", type: "success" })
    setPendingDelete(null)
  }

  const listHead = (
    <thead>
      <tr className="border-b border-border/60 text-xs text-muted-foreground">
        <th scope="col" className="px-4 py-2.5 text-right font-medium">
          نام
        </th>
        <th scope="col" className="px-3 py-2.5 text-right font-medium">
          محتوا
        </th>
        <th scope="col" className="px-3 py-2.5 text-right font-medium">
          زمان
        </th>
        <th scope="col" className="px-3 py-2.5 text-right font-medium">
          حجم
        </th>
        <th scope="col" className="px-3 py-2.5 text-left font-medium">
          عملیات
        </th>
      </tr>
    </thead>
  )

  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <DatabaseBackupIcon className="size-6" />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-medium">هنوز نسخه‌ای ساخته نشده است</p>
          <p className="mx-auto max-w-sm text-xs leading-5 text-muted-foreground">
            اولین نسخه را بسازید یا زمان‌بندی خودکار را فعال کنید تا
            پشتیبان‌گیری بدون دخالت شما انجام شود.
          </p>
        </div>
        <Button
          leadingIcon={PlusIcon}
          size="sm"
          variant="outline"
          onClick={onCreate}
        >
          ساخت اولین پشتیبان
        </Button>
      </div>
    )
  }

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            {listHead}
            <tbody>
              {records.map((record) => (
                <tr
                  key={record.id}
                  className="border-b border-border/30 transition-colors last:border-0 hover:bg-foreground/3"
                >
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{record.name}</span>
                      <Badge
                        variant={record.kind === "auto" ? "info" : "secondary"}
                      >
                        {record.kind === "auto" ? "خودکار" : "دستی"}
                      </Badge>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">
                    {record.scopes
                      .map((s) => BACKUP_SCOPE_LABELS[s])
                      .join("، ")}
                  </td>
                  <td className="px-3 py-2.5 text-xs whitespace-nowrap text-muted-foreground">
                    {formatBackupDate(record.createdAt)}
                  </td>
                  <td className="px-3 py-2.5 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                    {formatBytes(record.sizeBytes)}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center justify-end gap-0.5">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => handleDownload(record)}
                        aria-label="دانلود نسخه"
                        title="دانلود نسخه"
                      >
                        <DownloadIcon className="size-3.5" />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => setPendingRestore(record)}
                        aria-label="بازیابی این نسخه"
                        title="بازیابی این نسخه"
                      >
                        <RotateCcwIcon className="size-3.5" />
                      </Button>
                      <Tip label="حذف نسخه" side="bottom">
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setPendingDelete(record)}
                          aria-label="حذف نسخه"
                        />
                      </Tip>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ResponsiveDialog
        open={!!pendingRestore}
        onOpenChange={(v) => !v && setPendingRestore(null)}
      >
        <ResponsiveDialogPopup dir="rtl" className="max-w-sm">
          <ResponsiveDialogHeader className="text-right">
            <ResponsiveDialogTitle>
              بازیابی «{pendingRestore?.name}»
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              تنظیمات فعلی پلتفرم و حمل‌ونقل با محتوای این نسخه جایگزین می‌شود.
              این عملیات بازگشت‌پذیر نیست.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <ResponsiveDialogPanel className="px-4">
            <p className="text-xs leading-5 text-muted-foreground">
              پیشنهاد می‌شود پیش از بازیابی، از وضعیت فعلی یک نسخه دستی بسازید.
            </p>
          </ResponsiveDialogPanel>
          <ResponsiveDialogFooter>
            <ResponsiveDialogDesktopOnly>
              <ResponsiveDialogClose
                render={<Button variant="ghost" type="button" />}
              >
                انصراف
              </ResponsiveDialogClose>
            </ResponsiveDialogDesktopOnly>
            <Button type="button" onClick={handleRestore}>
              بازیابی
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogPopup>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={!!pendingDelete}
        onOpenChange={(v) => !v && setPendingDelete(null)}
      >
        <ResponsiveDialogPopup dir="rtl" className="max-w-sm">
          <ResponsiveDialogHeader className="text-right">
            <ResponsiveDialogTitle>
              حذف «{pendingDelete?.name}»
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              فایل این نسخه برای همیشه حذف می‌شود. این عملیات بازگشت‌پذیر نیست.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <ResponsiveDialogFooter>
            <ResponsiveDialogDesktopOnly>
              <ResponsiveDialogClose
                render={<Button variant="ghost" type="button" />}
              >
                انصراف
              </ResponsiveDialogClose>
            </ResponsiveDialogDesktopOnly>
            <Button variant="destructive" type="button" onClick={handleDelete}>
              حذف نسخه
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogPopup>
      </ResponsiveDialog>
    </>
  )
}
