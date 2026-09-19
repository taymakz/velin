"use client"

import { useRef, useState } from "react"
import { UploadIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogDescription,
  ResponsiveDialogDesktopOnly,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { toastManager } from "@workspace/ui/components/toast"
import {
  createBackupRecord,
  formatBackupDate,
  validateSnapshot,
  type BackupSnapshot,
} from "@/lib/backup-settings"

import { applySnapshot } from "./restore-snapshot"

/** Imports a .json snapshot file: validates, shows what it holds, restores
    on confirm and registers it as a manual backup record. */
export function ImportButton() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<BackupSnapshot | null>(null)
  const [fileName, setFileName] = useState("")

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const parsed: unknown = JSON.parse(await file.text())
      const result = validateSnapshot(parsed)
      if (!result.ok) {
        toastManager.add({ title: result.reason, type: "error" })
        return
      }
      setPending(result.snapshot)
      setFileName(file.name)
    } catch {
      toastManager.add({ title: "فایل خوانده نشد", type: "error" })
    } finally {
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  const handleRestore = () => {
    if (!pending) return
    applySnapshot(pending)
    createBackupRecord(
      { ...pending, createdAt: new Date().toISOString() },
      {
        kind: "manual",
        scopes: ["settings"],
        name: `بازیابی‌شده از ${fileName}`,
      }
    )
    toastManager.add({ title: "تنظیمات از فایل بازیابی شد", type: "success" })
    setPending(null)
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label="انتخاب فایل پشتیبان"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />
      <Button
        leadingIcon={UploadIcon}
        size="sm"
        variant="outline"
        onClick={() => inputRef.current?.click()}
      >
        درون‌ریزی
      </Button>

      <ResponsiveDialog
        open={!!pending}
        onOpenChange={(v) => !v && setPending(null)}
      >
        <ResponsiveDialogPopup dir="rtl" className="max-w-sm">
          <ResponsiveDialogHeader className="text-right">
            <ResponsiveDialogTitle>بازیابی از فایل</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {fileName} · ساخته‌شده در{" "}
              {pending ? formatBackupDate(pending.createdAt) : ""}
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
            <Button type="button" onClick={handleRestore}>
              بازیابی تنظیمات
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogPopup>
      </ResponsiveDialog>
    </>
  )
}
