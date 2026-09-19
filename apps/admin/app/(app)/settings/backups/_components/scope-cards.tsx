"use client"

import { useState } from "react"
import {
  ListTreeIcon,
  ScrollTextIcon,
  SlidersHorizontalIcon,
} from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { toFa } from "@workspace/ui/lib/format"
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
import {
  BACKUP_SCOPES,
  BACKUP_SCOPE_LABELS,
  type BackupScope,
} from "@/lib/backup-settings"

const SCOPE_META: Record<
  BackupScope,
  { Icon: typeof ListTreeIcon; hint: string }
> = {
  settings: { Icon: SlidersHorizontalIcon, hint: "پلتفرم و حمل‌ونقل" },
  audit: { Icon: ScrollTextIcon, hint: "200 ردیف آخر" },
  "app-logs": { Icon: ListTreeIcon, hint: "200 ردیف آخر" },
}

/** Scope picker cards with a select-all checkbox. Controlled. */
export function ScopeCards({
  selected,
  onToggle,
  onToggleAll,
}: {
  selected: Set<BackupScope>
  onToggle: (scope: BackupScope) => void
  onToggleAll: () => void
}) {
  const allSelected = BACKUP_SCOPES.every((s) => selected.has(s))

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-foreground/3">
        <Checkbox
          checked={allSelected}
          onCheckedChange={onToggleAll}
          className="shrink-0"
          aria-label="انتخاب همه"
        />
        <span className="flex-1 text-sm font-medium">انتخاب همه</span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {toFa(selected.size)} از {toFa(BACKUP_SCOPES.length)}
        </span>
      </label>

      {BACKUP_SCOPES.map((scope) => {
        const active = selected.has(scope)
        const { Icon, hint } = SCOPE_META[scope]
        return (
          <Card
            key={scope}
            className={cn(
              "cursor-pointer p-3 transition-colors",
              active
                ? "border-foreground/60 bg-foreground/4"
                : "hover:border-foreground/30"
            )}
            onClick={() => onToggle(scope)}
          >
            <span className="flex items-center gap-3">
              <Checkbox
                checked={active}
                onCheckedChange={() => onToggle(scope)}
                onClick={(e) => e.stopPropagation()}
                className="shrink-0"
                aria-label={BACKUP_SCOPE_LABELS[scope]}
              />
              <Icon className="size-4 shrink-0 opacity-70" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                  {BACKUP_SCOPE_LABELS[scope]}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {hint}
                </span>
              </span>
            </span>
          </Card>
        )
      })}
    </div>
  )
}

/** Dialog wrapper around ScopeCards with confirm. Local state, commits once. */
export function ScopeSelectDialog({
  open,
  onOpenChange,
  initial,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial: BackupScope[]
  onConfirm: (scopes: BackupScope[]) => void
}) {
  const [selected, setSelected] = useState<Set<BackupScope>>(
    () => new Set(initial)
  )

  const toggle = (scope: BackupScope) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(scope)) next.delete(scope)
      else next.add(scope)
      return next
    })
  }

  const toggleAll = () => {
    setSelected((prev) =>
      prev.size === BACKUP_SCOPES.length ? new Set() : new Set(BACKUP_SCOPES)
    )
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (next) setSelected(new Set(initial))
      }}
    >
      <ResponsiveDialogPopup dir="rtl" className="max-w-md">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>محتوای هر نسخه</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            فیلدهایی که در هر اجرای خودکار ذخیره می‌شوند.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel>
          <ScopeCards
            selected={selected}
            onToggle={toggle}
            onToggleAll={toggleAll}
          />
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter>
          <ResponsiveDialogDesktopOnly>
            <ResponsiveDialogClose
              render={<Button variant="ghost" type="button" />}
            >
              انصراف
            </ResponsiveDialogClose>
          </ResponsiveDialogDesktopOnly>
          <Button
            type="button"
            disabled={selected.size === 0}
            onClick={() => {
              onConfirm([...selected])
              onOpenChange(false)
            }}
          >
            تأیید
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}
