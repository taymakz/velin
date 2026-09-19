"use client"

import { useState } from "react"
import { CalendarClockIcon, ChevronDownIcon, PlusIcon } from "lucide-react"

import { Button, type ButtonIcon } from "@workspace/ui/components/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"
import { Tip } from "@workspace/ui/components/tooltip"
import { toFa } from "@workspace/ui/lib/format"
import {
  BACKUP_FREQUENCIES,
  BACKUP_FREQUENCY_LABELS,
  BACKUP_SCOPE_LABELS,
  formatBackupDate,
  nextScheduledRun,
  type BackupSchedule,
} from "@/lib/backup-settings"

import { ScopeSelectDialog } from "./scope-cards"
import type { BackupActions } from "./use-backup-settings"
import { ScheduleTimePicker } from "./schedule-time-picker"

const ScopeChevronIcon: ButtonIcon = ({ className, ...props }) => (
  <ChevronDownIcon
    {...props}
    className={`${className ?? ""} size-3.5 opacity-60`}
  />
)

const RETENTIONS = [3, 7, 14, 30]

function ScheduleItem({
  schedule,
  index,
  actions,
}: {
  schedule: BackupSchedule
  index: number
  actions: BackupActions
}) {
  const next = nextScheduledRun(schedule)
  const [scopesOpen, setScopesOpen] = useState(false)

  return (
    <div className="rounded-xl border border-border/60 bg-card">
      <div className="flex items-center gap-2 border-b border-border/40 px-4 py-2.5">
        <Switch
          checked={schedule.enabled}
          onCheckedChange={(checked) =>
            actions.saveSchedule(schedule.id, { enabled: checked === true })
          }
          aria-label={`فعال‌سازی زمان‌بندی ${index + 1}`}
        />
        <span className="text-sm font-medium">زمان‌بندی {toFa(index + 1)}</span>
        <span className="mr-auto text-xs text-muted-foreground">
          {schedule.enabled
            ? `اجرای بعدی: ${formatBackupDate(next.toISOString())}`
            : "خاموش"}
        </span>
        <Tip label="حذف زمان‌بندی" side="bottom">
          <Button
            size="icon-sm"
            variant="ghost"
            className="text-destructive hover:text-destructive"
            onClick={() => actions.removeSchedule(schedule.id)}
            aria-label={`حذف زمان‌بندی ${index + 1}`}
          />
        </Tip>
      </div>

      <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
        <label className="space-y-1.5">
          <span className="block text-xs text-muted-foreground">تکرار</span>
          <Select
            value={schedule.frequency}
            onValueChange={(value) =>
              actions.saveSchedule(schedule.id, {
                frequency: value as BackupSchedule["frequency"],
              })
            }
            disabled={!schedule.enabled}
          >
            <SelectTrigger className="w-full">
              <SelectValue>
                {BACKUP_FREQUENCY_LABELS[schedule.frequency]}
              </SelectValue>
            </SelectTrigger>
            <SelectContent alignItemWithTrigger>
              {BACKUP_FREQUENCIES.map((f) => (
                <SelectItem key={f} value={f}>
                  {BACKUP_FREQUENCY_LABELS[f]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>

        <div className="space-y-1.5">
          <span className="block text-xs text-muted-foreground">ساعت اجرا</span>
          <ScheduleTimePicker
            value={schedule.time}
            onChange={(time) => actions.saveSchedule(schedule.id, { time })}
            disabled={!schedule.enabled}
            label="ساعت اجرای پشتیبان خودکار"
          />
        </div>

        <label className="space-y-1.5">
          <span className="block text-xs text-muted-foreground">نگهداری</span>
          <Select
            value={String(schedule.retention)}
            onValueChange={(value) =>
              actions.saveSchedule(schedule.id, { retention: Number(value) })
            }
            disabled={!schedule.enabled}
          >
            <SelectTrigger className="w-full">
              <SelectValue>{toFa(schedule.retention)} نسخه</SelectValue>
            </SelectTrigger>
            <SelectContent alignItemWithTrigger>
              {RETENTIONS.map((r) => (
                <SelectItem key={r} value={String(r)}>
                  {toFa(r)} نسخه
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      </div>

      <div className="flex items-center gap-2 border-t border-border/40 px-4 py-2.5">
        <span className="text-xs text-muted-foreground">محتوای هر نسخه:</span>
        <Button
          trailingIcon={ScopeChevronIcon}
          size="sm"
          variant="ghost"
          disabled={!schedule.enabled}
          onClick={() => setScopesOpen(true)}
          aria-label="انتخاب محتوای هر نسخه"
        >
          {schedule.scopes.map((s) => BACKUP_SCOPE_LABELS[s]).join("، ")}
        </Button>
      </div>

      <ScopeSelectDialog
        open={scopesOpen}
        onOpenChange={setScopesOpen}
        initial={schedule.scopes}
        onConfirm={(scopes) => actions.saveSchedule(schedule.id, { scopes })}
      />
    </div>
  )
}

export function ScheduleCard({
  schedules,
  actions,
}: {
  schedules: BackupSchedule[]
  actions: BackupActions
}) {
  return (
    <div className="space-y-3">
      {schedules.map((schedule, i) => (
        <ScheduleItem
          key={schedule.id}
          schedule={schedule}
          index={i}
          actions={actions}
        />
      ))}
      {schedules.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <CalendarClockIcon className="size-6" />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-medium">زمان‌بندی فعالی نیست</p>
            <p className="mx-auto max-w-sm text-xs leading-5 text-muted-foreground">
              یک زمان‌بندی بسازید تا در ساعت تعیین‌شده به‌صورت خودکار از داده‌ها
              snapshot گرفته شود.
            </p>
          </div>
        </div>
      ) : null}
      <Button
        leadingIcon={PlusIcon}
        size="sm"
        variant="outline"
        onClick={actions.addSchedule}
      >
        افزودن زمان‌بندی
      </Button>
    </div>
  )
}
