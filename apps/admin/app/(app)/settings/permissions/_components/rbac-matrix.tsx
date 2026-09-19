"use client"

// Permission matrix: roles × platform permissions, ported from the reference
// implementation onto the starter's API (roles list carries each role's
// permission set; the catalog comes from the platform_permission enum).
// Split into subcomponents (RoleList, MatrixToolbar, MatrixTable, …) with
// PermissionsMatrix owning the state.

import { Fragment, useCallback, useMemo, useRef, useState } from "react"
import {
  CheckIcon,
  LockIcon,
  MinusIcon,
  SearchIcon,
  ShieldIcon,
  Trash2Icon,
  UsersIcon,
  XIcon,
} from "lucide-react"
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { Separator } from "@workspace/ui/components/separator"
import { Switch } from "@workspace/ui/components/switch"
import { toastManager } from "@workspace/ui/components/toast"
import { toFa } from "@workspace/ui/lib/format"

import { queryStaleTimes } from "@/lib/query-config"
import { rbacService, type RoleSummary } from "@/services/rbac.service"
import { CreateRoleModal, DeleteRoleModal, EditRoleModal } from "./role-modals"

// ─── Persian labels ───────────────────────────────────────────────────────────

const GROUP_LABELS: Record<string, string> = {
  user: "کاربران",
  admin: "مدیران",
  rbac: "نقش‌ها و دسترسی‌ها",
  platform: "تنظیمات پلتفرم",
  audit: "لاگ‌های حسابرسی",
  application_log: "لاگ‌های برنامه",
  payment: "پرداخت‌ها",
  system: "سیستم",
}

const PERM_LABELS: Record<string, string> = {
  "user.view": "مشاهده کاربران",
  "user.update": "ویرایش کاربر",
  "user.suspend": "تعلیق کاربر",
  "user.activate": "فعال‌سازی کاربر",
  "user.session.view": "مشاهده نشست‌های کاربر",
  "user.session.revoke": "لغو نشست کاربر",
  "admin.view": "مشاهده مدیران",
  "admin.create": "ایجاد مدیر",
  "admin.update": "ویرایش مدیر",
  "admin.delete": "حذف مدیر",
  "admin.suspend": "تعلیق مدیر",
  "admin.activate": "فعال‌سازی مدیر",
  "rbac.role.view": "مشاهده نقش‌ها",
  "rbac.role.create": "ایجاد نقش",
  "rbac.role.update": "ویرایش نقش",
  "rbac.role.delete": "حذف نقش",
  "rbac.role.assign": "تخصیص نقش",
  "rbac.permission.view": "مشاهده دسترسی‌ها",
  "rbac.permission.manage": "مدیریت دسترسی‌ها",
  "platform.setting.view": "مشاهده تنظیمات پلتفرم",
  "platform.setting.update": "ویرایش تنظیمات پلتفرم",
  "audit.view": "مشاهده لاگ‌های حسابرسی",
  "application_log.view": "مشاهده لاگ‌های برنامه",
  "payment.view": "مشاهده پرداخت‌ها",
  "payment.refund.execute": "اجرای استرداد پرداخت",
  "system.health.view": "مشاهده وضعیت سیستم",
}

function groupLabel(prefix: string): string {
  return GROUP_LABELS[prefix] ?? prefix
}

function roleIconClass(level: number): string {
  if (level >= 100) return "bg-red-500/15 text-red-600 dark:text-red-400"
  if (level >= 50)
    return "bg-orange-500/15 text-orange-600 dark:text-orange-400"
  if (level >= 20) return "bg-amber-500/15 text-amber-600 dark:text-amber-400"
  if (level >= 5) return "bg-blue-500/15 text-blue-600 dark:text-blue-400"
  return "bg-muted/60 text-muted-foreground"
}

// ── Types ──────────────────────────────────────────────────────────────────────

type PermEntry = { key: string; roles: Record<string, boolean> }
type PermGroup = { prefix: string; permissions: PermEntry[] }

type TogglePending = { roleId: string; permKey: string; currentValue: boolean }

// ── Perm cell ──────────────────────────────────────────────────────────────────

function PermCell({
  granted,
  isLocked,
  isSelected,
  onClick,
}: {
  granted: boolean
  isLocked: boolean
  isSelected?: boolean
  onClick: () => void
}) {
  if (isLocked) {
    return (
      <span
        className={`inline-flex size-6 items-center justify-center rounded-full ${
          granted ? "bg-success/10 text-success/40" : "text-muted-foreground/20"
        }`}
        title="دسترسی‌های نقش سیستمی قابل تغییر نیستند"
      >
        {granted ? (
          <CheckIcon className="size-3" strokeWidth={3} />
        ) : (
          <LockIcon className="size-3" />
        )}
      </span>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex size-6 items-center justify-center rounded-full transition-[scale] hover:scale-110 ${
        isSelected ? "ring-2 ring-primary ring-offset-1" : ""
      } ${
        granted
          ? "bg-success/15 text-success"
          : "text-muted-foreground/40 hover:text-muted-foreground/60"
      }`}
      aria-label={
        granted
          ? "دسترسی فعال – کلیک برای غیرفعال‌سازی"
          : "دسترسی غیرفعال – کلیک برای فعال‌سازی"
      }
    >
      {granted ? (
        <CheckIcon className="size-3" strokeWidth={3} />
      ) : (
        <MinusIcon className="size-3.5" />
      )}
    </button>
  )
}

function LegendItem({ granted, label }: { granted: boolean; label: string }) {
  return (
    <div className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex size-5 items-center justify-center rounded-full ${
          granted ? "bg-success/15 text-success" : "text-muted-foreground/40"
        }`}
      >
        {granted ? (
          <CheckIcon className="size-3" strokeWidth={3} />
        ) : (
          <MinusIcon className="size-3.5" />
        )}
      </span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  )
}

function permLabelOf(key: string): string {
  return PERM_LABELS[key] ?? key
}

// ── Role list (sidebar) ────────────────────────────────────────────────────────

function RoleList({
  roles,
  activeRoleId,
  onSelectRole,
  onRoleUpdated,
  onRoleDeleted,
}: {
  roles: RoleSummary[]
  activeRoleId: string
  onSelectRole: (roleId: string) => void
  onRoleUpdated: () => void
  onRoleDeleted: (roleId: string) => void
}) {
  return (
    <aside className="top-14 flex h-fit flex-col gap-2 lg:sticky">
      <div className="text-xs font-medium text-muted-foreground">نقش‌ها</div>
      <ul className="flex flex-col gap-1">
        {roles.map((role) => {
          const isActive = role.id === activeRoleId
          const iconCls = roleIconClass(role.level)
          return (
            <li key={role.id}>
              <div
                className={`group relative rounded-lg border transition-colors ${
                  isActive
                    ? "border-foreground/30 bg-foreground/4"
                    : "bg-background-1/40 border-border/60 hover:border-foreground/20 hover:bg-foreground/2"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectRole(role.id)}
                  className="w-full px-3 pt-2.5 pb-2 text-right"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex size-5 shrink-0 items-center justify-center rounded ${iconCls}`}
                    >
                      <ShieldIcon className="size-3" />
                    </span>
                    <span className="text-sm font-medium">{role.name}</span>
                    {role.isSystem && <Badge variant="info">سیستم</Badge>}
                    {!role.isActive && (
                      <Badge variant="secondary">غیرفعال</Badge>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center gap-3 text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <UsersIcon className="size-3" />
                      <span className="text-xs">
                        {toFa(role.memberCount)} عضو
                      </span>
                    </div>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-xss tracking-[0.15em] uppercase ${iconCls}`}
                    >
                      {role.level}
                    </span>
                  </div>
                </button>

                <div className="flex items-center justify-end gap-0.5 px-2 pb-1.5 opacity-100 transition-opacity lg:opacity-0 lg:group-focus-within:opacity-100 lg:group-hover:opacity-100">
                  <EditRoleModal role={role} onUpdated={onRoleUpdated} />
                  <DeleteRoleModal
                    role={role}
                    onDeleted={() => onRoleDeleted(role.id)}
                  />
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}

// ── Toolbar above the matrix ───────────────────────────────────────────────────

function MatrixToolbar({
  roleCount,
  groupCount,
  totalCapabilities,
  visibleCount,
  query,
  onQueryChange,
  diffOnly,
  onDiffOnlyChange,
}: {
  roleCount: number
  groupCount: number
  totalCapabilities: number
  visibleCount: number
  query: string
  onQueryChange: (query: string) => void
  diffOnly: boolean
  onDiffOnlyChange: (diffOnly: boolean) => void
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        {toFa(roleCount)} نقش · {toFa(totalCapabilities)} دسترسی در{" "}
        {toFa(groupCount)} گروه
      </p>
      <div className="bg-background-1/40 flex flex-1 items-center gap-2 rounded-md border border-border/70 px-3">
        <SearchIcon className="size-3.5 shrink-0 opacity-50" />
        <input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          aria-label="جستجوی دسترسی‌ها"
          placeholder="جستجوی دسترسی‌ها..."
          className="h-9 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          dir="rtl"
        />
        {query && (
          <span className="shrink-0 font-mono text-xss text-muted-foreground tabular-nums">
            {toFa(visibleCount)}/{toFa(totalCapabilities)}
          </span>
        )}
      </div>
      <label className="bg-background-1/40 flex items-center gap-2.5 rounded-md border border-border/60 px-3 py-1.5">
        <Switch checked={diffOnly} onCheckedChange={onDiffOnlyChange} />
        <span className="text-xs whitespace-nowrap text-muted-foreground">
          فقط تفاوت‌ها
        </span>
      </label>
    </div>
  )
}

// ── Matrix table ───────────────────────────────────────────────────────────────

function MatrixTable({
  roles,
  activeRoleId,
  filteredGroups,
  selectedPerms,
  query,
  visibleCount,
  onTogglePerm,
  onSelectRole,
  onSelectedPermsChange,
}: {
  roles: RoleSummary[]
  activeRoleId: string
  filteredGroups: PermGroup[]
  selectedPerms: Set<string>
  query: string
  visibleCount: number
  onTogglePerm: (roleId: string, permKey: string) => void
  onSelectRole: (roleId: string) => void
  onSelectedPermsChange: (
    next: Set<string> | ((prev: Set<string>) => Set<string>)
  ) => void
}) {
  return (
    <div className="bg-background-1/40 mt-4 overflow-hidden rounded-xl border border-border/60">
      {/* isolate walls the sticky thead (z-30) into its own stacking
          context: without it the thead ties with the sticky page header
          (z-30) and, coming later in DOM order, paints above it. */}
      <div className="isolate overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 z-30 bg-background-1">
            <tr className="border-b border-border/60">
              <th
                scope="col"
                className="sticky right-0 z-30 w-8 bg-background-1 px-2 py-3 text-center whitespace-nowrap"
              >
                <Checkbox
                  checked={
                    selectedPerms.size === visibleCount && visibleCount > 0
                  }
                  onCheckedChange={(checked) => {
                    if (checked) {
                      onSelectedPermsChange(
                        new Set(
                          filteredGroups.flatMap((g) =>
                            g.permissions.map((p) => p.key)
                          )
                        )
                      )
                    } else {
                      onSelectedPermsChange(new Set())
                    }
                  }}
                  className="shrink-0"
                  aria-label="انتخاب همه"
                />
              </th>
              <th
                scope="col"
                className="sticky right-8 z-20 min-w-55 bg-background-1 px-4 py-3 text-right text-xs font-medium whitespace-nowrap text-muted-foreground"
              >
                دسترسی
              </th>
              {roles.map((role) => {
                const isActive = role.id === activeRoleId
                const iconCls = roleIconClass(role.level)
                return (
                  <th
                    key={role.id}
                    scope="col"
                    className={`w-22 border-s border-border/40 px-2 py-3 text-center whitespace-nowrap transition-colors ${
                      isActive ? "bg-foreground/4" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectRole(role.id)}
                      className="flex w-full flex-col items-center gap-1"
                    >
                      <span
                        className={`inline-flex size-4 items-center justify-center rounded ${iconCls}`}
                      >
                        <ShieldIcon className="size-2.5" />
                      </span>
                      <span
                        className={`font-mono text-xss whitespace-nowrap tracking-[0.15em] uppercase ${
                          isActive
                            ? "text-foreground"
                            : "text-foreground opacity-70 dark:text-muted-foreground dark:opacity-100"
                        }`}
                      >
                        {role.name}
                      </span>
                      <span className="font-mono text-xss text-muted-foreground opacity-70 tabular-nums">
                        {toFa(role.memberCount)}
                      </span>
                    </button>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {filteredGroups.map((group, gi) => (
              <Fragment key={`g-${group.prefix}`}>
                <tr className="border-b border-border/40 bg-foreground/2.5">
                  <td
                    colSpan={roles.length + 2}
                    className="sticky right-0 px-4 py-2 text-xs font-medium text-muted-foreground"
                  >
                    {groupLabel(group.prefix)}
                  </td>
                </tr>
                {group.permissions.map((perm, ci) => {
                  const isLastRow =
                    gi === filteredGroups.length - 1 &&
                    ci === group.permissions.length - 1
                  const isRowSelected = selectedPerms.has(perm.key)
                  return (
                    <PermRow
                      key={perm.key}
                      perm={perm}
                      roles={roles}
                      activeRoleId={activeRoleId}
                      isLastRow={isLastRow}
                      isRowSelected={isRowSelected}
                      onTogglePerm={onTogglePerm}
                      onSelectedPermsChange={onSelectedPermsChange}
                    />
                  )
                })}
              </Fragment>
            ))}
            {filteredGroups.length === 0 && (
              <tr>
                <td
                  colSpan={roles.length + 2}
                  className="px-4 py-12 text-center text-sm text-muted-foreground"
                >
                  {query
                    ? `هیچ دسترسی با «${query}» یافت نشد.`
                    : "هیچ دسترسی مختلفی بین نقش‌ها وجود ندارد."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <MatrixLegend roles={roles} activeRoleId={activeRoleId} />
    </div>
  )
}

function PermRow({
  perm,
  roles,
  activeRoleId,
  isLastRow,
  isRowSelected,
  onTogglePerm,
  onSelectedPermsChange,
}: {
  perm: PermEntry
  roles: RoleSummary[]
  activeRoleId: string
  isLastRow: boolean
  isRowSelected: boolean
  onTogglePerm: (roleId: string, permKey: string) => void
  onSelectedPermsChange: (
    next: Set<string> | ((prev: Set<string>) => Set<string>)
  ) => void
}) {
  return (
    <tr
      className={`group/row transition-colors odd:bg-foreground/[0.012] hover:bg-foreground/4 ${
        isLastRow ? "" : "border-b border-border/30"
      } ${isRowSelected ? "bg-primary/4" : ""}`}
    >
      <td className="sticky right-0 z-20 w-8 bg-background-1 px-2 py-2.5 text-center">
        <Checkbox
          checked={isRowSelected}
          onCheckedChange={() =>
            onSelectedPermsChange((prev) => {
              const next = new Set(prev)
              if (next.has(perm.key)) next.delete(perm.key)
              else next.add(perm.key)
              return next
            })
          }
          className="shrink-0"
          aria-label={`انتخاب ${permLabelOf(perm.key)}`}
        />
      </td>
      <td className="sticky right-8 z-10 min-w-55 bg-background-1 px-4 py-2.5">
        {/* Stacked label over key so the long mono key never stretches the
            sticky column on small screens. */}
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-sm font-medium">
            {permLabelOf(perm.key)}
          </span>
          <span
            className="truncate text-right font-mono text-xss text-muted-foreground opacity-60"
            dir="ltr"
          >
            {perm.key}
          </span>
        </span>
      </td>
      {roles.map((role) => {
        const granted = role.permissions.includes(perm.key)
        return (
          <td
            key={role.id}
            className={`border-s border-border/30 px-2 py-2.5 text-center ${
              role.id === activeRoleId ? "bg-foreground/2.5" : ""
            }`}
          >
            <PermCell
              granted={granted}
              isLocked={role.isSystem}
              isSelected={role.id === activeRoleId && isRowSelected}
              onClick={() => onTogglePerm(role.id, perm.key)}
            />
          </td>
        )
      })}
    </tr>
  )
}

function MatrixLegend({
  roles,
  activeRoleId,
}: {
  roles: RoleSummary[]
  activeRoleId: string
}) {
  const activeRole = roles.find((r) => r.id === activeRoleId)
  return (
    <>
      <Separator />
      <div className="flex flex-wrap items-center gap-4 px-4 py-2.5">
        <LegendItem granted={true} label="مجاز" />
        <LegendItem granted={false} label="غیرمجاز" />
        <div className="inline-flex items-center gap-1.5">
          <span className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground/30">
            <LockIcon className="size-3" />
          </span>
          <span className="text-xs text-muted-foreground">قفل سیستم</span>
        </div>
        {activeRole && (
          <span className="mr-auto text-xs text-muted-foreground">
            نقش فعال:{" "}
            <span
              className={`rounded px-1.5 py-0.5 ${roleIconClass(activeRole.level)}`}
            >
              {activeRole.name}
            </span>
          </span>
        )}
      </div>
    </>
  )
}

// ── Confirm dialog for a single toggle ─────────────────────────────────────────

function ToggleConfirmDialog({
  pending,
  roles,
  onConfirm,
  onClose,
}: {
  pending: TogglePending | null
  roles: RoleSummary[]
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <ResponsiveDialog open={!!pending} onOpenChange={(v) => !v && onClose()}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-sm">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>
            {pending?.currentValue ? "غیرفعال‌سازی" : "فعال‌سازی"} دسترسی
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            آیا می‌خواهید دسترسی «{pending ? permLabelOf(pending.permKey) : ""}»
            را برای نقش «{roles.find((r) => r.id === pending?.roleId)?.name}»{" "}
            {pending?.currentValue ? "غیرفعال‌سازی" : "فعال‌سازی"} کنید؟
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose
            render={<Button variant="ghost" size="sm" type="button" />}
          >
            انصراف
          </ResponsiveDialogClose>
          <Button
            size="sm"
            variant={pending?.currentValue ? "destructive" : "default"}
            onClick={onConfirm}
          >
            {pending?.currentValue ? "غیرفعال‌سازی" : "فعال‌سازی"}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

// ── Bulk action bar ────────────────────────────────────────────────────────────

function BulkActionBar({
  count,
  isSystem,
  loading,
  onAction,
  onClear,
}: {
  count: number
  isSystem: boolean
  loading: boolean
  onAction: (action: "grant" | "revoke") => void
  onClear: () => void
}) {
  // Full-bleed bottom bar on mobile, centered floating pill on sm+.
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 sm:inset-x-auto sm:bottom-6 sm:left-1/2 sm:-translate-x-1/2">
      <div className="flex items-center gap-3 rounded-none border border-border bg-popover px-4 py-2 shadow-lg sm:rounded-xl">
        <span className="text-xs font-medium tabular-nums">
          {toFa(count)} دسترسی انتخاب‌شده
        </span>
        <span className="h-4 w-px bg-border" />
        {isSystem ? (
          <span className="flex items-center gap-1.5 px-2 text-xs text-muted-foreground">
            <LockIcon className="size-3.5" />
            نقش سیستمی قابل ویرایش نیست
          </span>
        ) : (
          <>
            <Button
              leadingIcon={CheckIcon}
              size="sm"
              variant="ghost"
              disabled={loading}
              onClick={() => onAction("grant")}
            >
              فعال کردن همه
            </Button>
            <Button
              leadingIcon={Trash2Icon}
              size="sm"
              variant="destructive"
              disabled={loading}
              onClick={() => onAction("revoke")}
            >
              غیرفعال کردن همه
            </Button>
          </>
        )}
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="پاک کردن انتخاب‌ها"
          onClick={onClear}
        >
          <XIcon className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}

// ── Empty states ────────────────────────────────────────────────────────────────

function EmptyRoles({
  onRoleCreated,
}: {
  onRoleCreated: (role: { id: string }) => void
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed py-16 text-center">
      <ShieldIcon className="size-10 text-muted-foreground/50" />
      <div>
        <p className="font-medium">هنوز هیچ نقشی تعریف نشده است</p>
        <p className="mt-1 text-sm text-muted-foreground">
          اولین نقش را ایجاد کنید تا مدیریت دسترسی‌ها آغاز شود.
        </p>
      </div>
      <CreateRoleModal onCreated={onRoleCreated} />
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

export function PermissionsMatrix() {
  const queryClient = useQueryClient()

  // Both queries suspend through the (app) layout boundary's hold, so the
  // matrix below always renders on data that exists.
  const { data: rolesData } = useSuspenseQuery({
    queryKey: ["rbac", "roles"],
    queryFn: () => rbacService.listRoles(),
    staleTime: queryStaleTimes.config,
  })
  const { data: catalogData } = useSuspenseQuery({
    queryKey: ["rbac", "permissions"],
    queryFn: () => rbacService.listPermissions(),
    staleTime: queryStaleTimes.static,
  })

  const roles = rolesData.items
  const catalog = catalogData.items

  const [activeRoleId, setActiveRoleId] = useState("")
  const [query, setQuery] = useState("")
  const [diffOnly, setDiffOnly] = useState(false)
  const [pending, setPending] = useState<TogglePending | null>(null)
  const [selectedPerms, setSelectedPerms] = useState<Set<string>>(new Set())
  const [bulkLoading, setBulkLoading] = useState(false)
  // Guard only - never rendered, so a ref avoids needless redraws.
  const savingPermRef = useRef<string | null>(null)

  // Auto-select the first role once roles load - otherwise bulk actions and
  // the active highlight sit idle on an empty selection. Derived (not an
  // effect) so there's no cascading render.
  const resolvedActiveRoleId = roles.some((r) => r.id === activeRoleId)
    ? activeRoleId
    : (roles[0]?.id ?? "")

  // Matrix state lives in the react-query cache: roles carry their permission
  // lists, and every mutation updates that cache optimistically.
  const patchRolePermissions = useCallback(
    (roleId: string, permissions: string[]) => {
      queryClient.setQueryData<{ items: RoleSummary[] }>(
        ["rbac", "roles"],
        (prev) =>
          prev
            ? {
                items: prev.items.map((r) =>
                  r.id === roleId ? { ...r, permissions } : r
                ),
              }
            : prev
      )
    },
    [queryClient]
  )

  // Group the catalog by permission prefix (user / admin / rbac / …).
  const groups: PermGroup[] = useMemo(() => {
    const byPrefix = new Map<string, PermEntry[]>()
    for (const key of catalog) {
      const prefix = key.split(".")[0] ?? key
      const bucket = byPrefix.get(prefix) ?? []
      const entry: PermEntry = { key, roles: {} }
      for (const role of roles) {
        entry.roles[role.id] = role.permissions.includes(key)
      }
      bucket.push(entry)
      byPrefix.set(prefix, bucket)
    }
    return [...byPrefix.entries()].map(([prefix, permissions]) => ({
      prefix,
      permissions,
    }))
  }, [catalog, roles])

  const totalCapabilities = groups.reduce(
    (acc, g) => acc + g.permissions.length,
    0
  )

  const filteredGroups = useMemo(() => {
    // Every word of the query must match the label or the key - e.g. «مشا کار»
    // finds «مشاهده کاربران». Arabic variants fold onto their Persian forms.
    const words = query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .flatMap((w) => (w ? [w.replace(/[يى]/g, "ی").replace(/ك/g, "ک")] : []))
    return groups.reduce<(typeof groups)[number][]>((acc, g) => {
      const permissions = g.permissions.filter((perm) => {
        if (words.length > 0) {
          const haystack = `${permLabelOf(perm.key)} ${perm.key}`
            .toLowerCase()
            .replace(/[يى]/g, "ی")
            .replace(/ك/g, "ک")
          if (!words.every((w) => haystack.includes(w))) return false
        }
        if (diffOnly) {
          const vals = roles.map((r) => perm.roles[r.id] ?? false)
          if (vals.every((v) => v === vals[0])) return false
        }
        return true
      })
      if (permissions.length > 0) acc.push({ ...g, permissions })
      return acc
    }, [])
  }, [groups, roles, query, diffOnly])

  const visibleCount = filteredGroups.reduce(
    (acc, g) => acc + g.permissions.length,
    0
  )

  const handleCellClick = useCallback(
    (roleId: string, permKey: string) => {
      const role = roles.find((r) => r.id === roleId)
      if (role?.isSystem || savingPermRef.current) return
      setPending({
        roleId,
        permKey,
        currentValue: role?.permissions.includes(permKey) ?? false,
      })
    },
    [roles]
  )

  const handleConfirm = useCallback(async () => {
    if (!pending) return
    const { roleId, permKey, currentValue } = pending
    const role = roles.find((r) => r.id === roleId)
    if (!role) return

    const nextPerms = currentValue
      ? role.permissions.filter((p) => p !== permKey)
      : [...role.permissions, permKey]

    savingPermRef.current = roleId
    setPending(null)
    // Optimistic update.
    patchRolePermissions(roleId, nextPerms)

    try {
      await rbacService.setPermissions(roleId, nextPerms)
    } catch {
      // Roll back on failure.
      patchRolePermissions(roleId, role.permissions)
      toastManager.add({ title: "خطا در تغییر دسترسی", type: "error" })
    } finally {
      savingPermRef.current = null
    }
  }, [pending, roles, patchRolePermissions])

  const handleBulkAction = useCallback(
    async (action: "grant" | "revoke") => {
      if (!resolvedActiveRoleId || selectedPerms.size === 0) return
      const activeRole = roles.find((r) => r.id === resolvedActiveRoleId)
      if (!activeRole || activeRole.isSystem) return

      const selectedKeys = Array.from(selectedPerms)
      const nextPerms =
        action === "grant"
          ? [...new Set([...activeRole.permissions, ...selectedKeys])]
          : activeRole.permissions.filter((p) => !selectedPerms.has(p))

      setBulkLoading(true)
      patchRolePermissions(resolvedActiveRoleId, nextPerms)

      try {
        await rbacService.setPermissions(resolvedActiveRoleId, nextPerms)
        toastManager.add({
          title:
            action === "grant"
              ? `${toFa(selectedKeys.length)} دسترسی فعال شد.`
              : `${toFa(selectedKeys.length)} دسترسی غیرفعال شد.`,
          type: "success",
        })
        setSelectedPerms(new Set())
      } catch {
        patchRolePermissions(resolvedActiveRoleId, activeRole.permissions)
        toastManager.add({ title: "خطا در عملیات گروهی", type: "error" })
      } finally {
        setBulkLoading(false)
      }
    },
    [resolvedActiveRoleId, selectedPerms, roles, patchRolePermissions]
  )

  const handleRoleCreated = useCallback(
    (role: { id: string }) => {
      // Refresh roles from the cache source of truth; select the new role.
      void queryClient.invalidateQueries({ queryKey: ["rbac", "roles"] })
      setActiveRoleId(role.id)
    },
    [queryClient]
  )

  const handleRoleUpdated = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["rbac", "roles"] })
  }, [queryClient])

  const handleRoleDeleted = useCallback(
    (roleId: string) => {
      // Reactive delete: drop the role from the cache immediately so the
      // list + matrix columns update without waiting for the refetch.
      queryClient.setQueryData<{ items: RoleSummary[] }>(
        ["rbac", "roles"],
        (prev) =>
          prev ? { items: prev.items.filter((r) => r.id !== roleId) } : prev
      )
      void queryClient.invalidateQueries({ queryKey: ["rbac", "roles"] })
      if (resolvedActiveRoleId === roleId) {
        const remaining = roles.filter((r) => r.id !== roleId)
        setActiveRoleId(remaining[0]?.id ?? "")
      }
    },
    [resolvedActiveRoleId, roles, queryClient]
  )

  if (roles.length === 0) {
    return <EmptyRoles onRoleCreated={handleRoleCreated} />
  }

  const activeRoleIsSystem =
    roles.find((r) => r.id === resolvedActiveRoleId)?.isSystem ?? false

  return (
    <>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <RoleList
          roles={roles}
          activeRoleId={resolvedActiveRoleId}
          onSelectRole={setActiveRoleId}
          onRoleUpdated={handleRoleUpdated}
          onRoleDeleted={handleRoleDeleted}
        />

        <section className="min-w-0">
          <MatrixToolbar
            roleCount={roles.length}
            groupCount={groups.length}
            totalCapabilities={totalCapabilities}
            visibleCount={visibleCount}
            query={query}
            onQueryChange={setQuery}
            diffOnly={diffOnly}
            onDiffOnlyChange={setDiffOnly}
          />

          {activeRoleIsSystem && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              <LockIcon className="size-3.5 shrink-0" />
              دسترسی‌های نقش سیستمی قفل هستند و قابل تغییر نیستند.
            </div>
          )}

          <MatrixTable
            roles={roles}
            activeRoleId={resolvedActiveRoleId}
            filteredGroups={filteredGroups}
            selectedPerms={selectedPerms}
            query={query}
            visibleCount={visibleCount}
            onTogglePerm={handleCellClick}
            onSelectRole={setActiveRoleId}
            onSelectedPermsChange={setSelectedPerms}
          />
        </section>
      </div>

      <ToggleConfirmDialog
        pending={pending}
        roles={roles}
        onConfirm={handleConfirm}
        onClose={() => setPending(null)}
      />

      {selectedPerms.size > 0 && (
        <BulkActionBar
          count={selectedPerms.size}
          isSystem={activeRoleIsSystem}
          loading={bulkLoading}
          onAction={(action) => void handleBulkAction(action)}
          onClear={() => setSelectedPerms(new Set())}
        />
      )}
    </>
  )
}
