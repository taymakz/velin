"use client"

import { useState } from "react"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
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
import {
  BACKUP_SCOPES,
  createBackupRecord,
  formatBackupDate,
  type BackupDatasetTable,
  type BackupScope,
  type BackupSnapshot,
} from "@/lib/backup-settings"
import { readDeliverySettings } from "@/lib/delivery-settings"
import { buildExportTable } from "@/lib/export-data"
import { readPlatformSettings } from "@/lib/platform-settings"

import { ScopeCards } from "./scope-cards"

/** Manual backup dialog: pick which fields to bundle (all selected by
    default) and confirm. Log scopes embed their current 200 rows. */
export function NewBackupDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [scopes, setScopes] = useState<Set<BackupScope>>(
    () => new Set(BACKUP_SCOPES)
  )
  const [name, setName] = useState("")
  const [loading, setLoading] = useState(false)

  const reset = () => {
    setScopes(new Set(BACKUP_SCOPES))
    setName("")
  }

  const toggleScope = (scope: BackupScope) => {
    setScopes((prev) => {
      const next = new Set(prev)
      if (next.has(scope)) next.delete(scope)
      else next.add(scope)
      return next
    })
  }

  const handleSubmit = async () => {
    if (scopes.size === 0) {
      toastManager.add({ title: "یک فیلد را انتخاب کنید", type: "error" })
      return
    }
    setLoading(true)
    try {
      const createdAt = new Date().toISOString()
      const backupScopes = [...scopes].filter(
        (s): s is "audit" | "app-logs" => s === "audit" || s === "app-logs"
      )
      const datasets = Object.fromEntries(
        await Promise.all(
          backupScopes.map(async (scope) => [
            scope,
            await buildExportTable(scope),
          ])
        )
      ) as Partial<Record<"audit" | "app-logs", BackupDatasetTable>>
      const snapshot: BackupSnapshot = {
        version: 1,
        app: "velin-admin",
        createdAt,
        platform: readPlatformSettings(),
        delivery: readDeliverySettings(),
        ...(Object.keys(datasets).length > 0 ? { datasets } : {}),
      }
      createBackupRecord(snapshot, {
        kind: "manual",
        scopes: [...scopes],
        name: name.trim() || `پشتیبان دستی · ${formatBackupDate(createdAt)}`,
      })
      toastManager.add({ title: "نسخه پشتیبان ساخته شد", type: "success" })
      onOpenChange(false)
      reset()
    } catch {
      toastManager.add({ title: "خطا در ساخت نسخه پشتیبان", type: "error" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) reset()
      }}
    >
      <ResponsiveDialogPopup dir="rtl" className="max-w-md">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>پشتیبان جدید</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            فیلدهایی که در این نسخه ذخیره می‌شوند را انتخاب کنید.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-4">
          <Field>
            <FieldLabel>فیلدها</FieldLabel>
            <ScopeCards
              selected={scopes}
              onToggle={toggleScope}
              onToggleAll={() =>
                setScopes((prev) =>
                  prev.size === BACKUP_SCOPES.length
                    ? new Set()
                    : new Set(BACKUP_SCOPES)
                )
              }
            />
          </Field>

          <Field>
            <FieldLabel>نام نسخه (اختیاری)</FieldLabel>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثلاً قبل از به‌روزرسانی"
              maxLength={80}
            />
          </Field>
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter>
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
            disabled={scopes.size === 0}
            onClick={handleSubmit}
          >
            ساخت نسخه
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}
