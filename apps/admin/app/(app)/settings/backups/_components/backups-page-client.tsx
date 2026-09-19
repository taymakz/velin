"use client"

import { useEffect, useRef, useState } from "react"
import { DownloadIcon, Plus } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { toastManager } from "@workspace/ui/components/toast"
import { PageHeader } from "@/components/layout/page-header"
import {
  createBackupRecord,
  isScheduleDue,
  readBackupState,
  type BackupDatasetTable,
  type BackupSnapshot,
} from "@/lib/backup-settings"
import { readDeliverySettings } from "@/lib/delivery-settings"
import { buildExportTable } from "@/lib/export-data"
import { readPlatformSettings } from "@/lib/platform-settings"
import {
  PageShell,
  SectionCard,
  SectionGroup,
  SectionRow,
} from "@/components/section"

import { BackupList } from "./backup-list"
import { ExportDialog } from "./export-dialog"
import { ImportButton } from "./import-button"
import { NewBackupDialog } from "./new-backup-dialog"
import { ScheduleCard } from "./schedule-card"
import { useBackupSettings } from "./use-backup-settings"

async function captureSnapshot(
  scopes: ("audit" | "app-logs")[]
): Promise<BackupSnapshot> {
  const createdAt = new Date().toISOString()
  const datasets = Object.fromEntries(
    await Promise.all(
      scopes.map(async (scope) => [scope, await buildExportTable(scope)])
    )
  ) as Partial<Record<"audit" | "app-logs", BackupDatasetTable>>
  return {
    version: 1,
    app: "velin-admin",
    createdAt,
    platform: readPlatformSettings(),
    delivery: readDeliverySettings(),
    ...(Object.keys(datasets).length > 0 ? { datasets } : {}),
  }
}

/** Sticky header actions + the three backup sections. Owns the auto-backup
    ticker: every minute each due schedule snapshots with its own scopes. */
export function BackupsPageClient() {
  const [state, actions] = useBackupSettings()
  const [exportOpen, setExportOpen] = useState(false)
  const [backupOpen, setBackupOpen] = useState(false)
  const runningRef = useRef(false)

  useEffect(() => {
    const tick = async () => {
      if (runningRef.current) return
      const current = readBackupState()
      const now = new Date()
      const due = current.schedules.filter((s) => isScheduleDue(s, now))
      if (due.length === 0) return
      runningRef.current = true
      try {
        // Snapshots are independent - run them concurrently.
        await Promise.all(
          due.map(async (schedule) => {
            const logScopes = schedule.scopes.filter(
              (s): s is "audit" | "app-logs" =>
                s === "audit" || s === "app-logs"
            )
            const snapshot = await captureSnapshot(logScopes)
            createBackupRecord(snapshot, {
              kind: "auto",
              scopes: schedule.scopes,
              scheduleId: schedule.id,
            })
          })
        )
        toastManager.add({
          title:
            due.length === 1
              ? "پشتیبان خودکار ساخته شد"
              : `${due.length} پشتیبان خودکار ساخته شد`,
          type: "success",
        })
      } catch {
        toastManager.add({ title: "خطا در پشتیبان خودکار", type: "error" })
      } finally {
        runningRef.current = false
      }
    }
    void tick()
    const id = window.setInterval(() => void tick(), 60_000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="پشتیبان‌گیری">
        <Button
          leadingIcon={Plus}
          size="sm"
          variant="ghost"
          onClick={() => setBackupOpen(true)}
        >
          پشتیبان جدید
        </Button>
      </PageHeader>
      <div className="px-4 pb-6 lg:px-6">
        <PageShell title="پشتیبان‌گیری">
          <SectionGroup
            title="نسخه‌ها"
            description="snapshotهای دستی و خودکار. بازیابی، دانلود یا حذف کنید."
          >
            <BackupList
              records={state.records}
              onCreate={() => setBackupOpen(true)}
            />
          </SectionGroup>

          <SectionGroup
            title="زمان‌بندی خودکار"
            description="هر دقیقه بررسی می‌شود؛ هر زمان‌بندی در ساعت خودش snapshot می‌گیرد و قدیمی‌های خودش را هرس می‌کند."
          >
            <ScheduleCard schedules={state.schedules} actions={actions} />
          </SectionGroup>

          <SectionGroup
            title="خروجی و درون‌ریزی"
            description="گزارش CSV، اکسل، JSON یا PDF بگیرید، یا snapshot را از فایل برگردانید."
          >
            <SectionCard>
              <SectionRow
                label="خروجی گرفتن"
                description="تنظیمات، لاگ حسابرسی یا لاگ برنامه در قالب دلخواه."
              >
                <Button
                  leadingIcon={DownloadIcon}
                  size="sm"
                  variant="outline"
                  onClick={() => setExportOpen(true)}
                >
                  خروجی
                </Button>
              </SectionRow>
              <SectionRow
                label="درون‌ریزی"
                description="بازیابی تنظیمات از فایل snapshot (.json)."
              >
                <ImportButton />
              </SectionRow>
            </SectionCard>
          </SectionGroup>
        </PageShell>
      </div>

      <NewBackupDialog open={backupOpen} onOpenChange={setBackupOpen} />
      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} />
    </div>
  )
}
