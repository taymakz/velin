"use client"

import * as React from "react"
import {
  CheckIcon,
  KeyRoundIcon,
  MinusIcon,
  ShieldCheckIcon,
  ShieldOffIcon,
} from "lucide-react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  ResponsiveAlertDialog,
  ResponsiveAlertDialogAction,
  ResponsiveAlertDialogCancel,
  ResponsiveAlertDialogContent,
  ResponsiveAlertDialogDescription,
  ResponsiveAlertDialogFooter,
  ResponsiveAlertDialogHeader,
  ResponsiveAlertDialogMedia,
  ResponsiveAlertDialogTitle,
} from "@workspace/ui/components/responsive-alert-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@workspace/ui/components/select"
import { toastManager } from "@workspace/ui/components/toast"
import { cn } from "@workspace/ui/lib/utils"

import {
  PageShell,
  SectionCard,
  SectionGroup,
  SectionRow,
} from "@/components/section"

import { useUser, patchUser } from "../../_data/user-store"
import {
  PERMISSION_GROUPS,
  ROLE_PERMISSION_KEYS,
  roleBadgeClass,
  roleLabels,
  statusDotClass,
  statusLabels,
  type User,
  type UserRole,
  type UserStatus,
} from "../../_data/users"
import { BlockUserButton } from "./block-user-button"
import { TelegramPopover } from "./telegram-popover"

const USER_STATUSES: UserStatus[] = ["active", "inactive", "blocked"]
const USER_ROLES: UserRole[] = ["owner", "support", "viewer"]

function PermissionMatrix({ role }: { role: UserRole }) {
  const granted = new Set(ROLE_PERMISSION_KEYS[role])
  return (
    <div className="flex flex-col p-4">
      {PERMISSION_GROUPS.map((group) => {
        const grantedCount = group.items.filter((i) =>
          granted.has(i.key)
        ).length
        return (
          <div key={group.group} className="py-2 first:pt-0 last:pb-0">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                {group.group}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {grantedCount} از {group.items.length}
              </span>
            </div>
            <ul className="flex flex-col gap-1">
              {group.items.map((item) => {
                const on = granted.has(item.key)
                return (
                  <li
                    key={item.key}
                    className="flex items-center gap-2 text-sm"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "grid size-5 shrink-0 place-items-center rounded-md border",
                        on
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "border-border bg-muted text-muted-foreground/50"
                      )}
                    >
                      {on ? (
                        <CheckIcon className="size-3.5" />
                      ) : (
                        <MinusIcon className="size-3.5" />
                      )}
                    </span>
                    <span className={on ? undefined : "text-muted-foreground"}>
                      {item.label}
                    </span>
                    <span
                      dir="ltr"
                      className="ms-auto font-mono text-xss text-muted-foreground/60"
                    >
                      {item.key}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </div>
  )
}

export function SecurityTab({ initialUser }: { initialUser: User }) {
  const user = useUser(initialUser.id, initialUser) ?? initialUser
  const [passwordOpen, setPasswordOpen] = React.useState(false)
  const [mfaOpen, setMfaOpen] = React.useState(false)

  const issuePassword = () => {
    // Mock SMS flow: mint an 8-char password and "send" it via toast.
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    const fresh = Array.from(
      { length: 8 },
      () => alphabet[Math.floor(Math.random() * alphabet.length)]!
    ).join("")
    patchUser(user.id, { hasPassword: true })
    toastManager.add({
      title: "رمز جدید پیامک شد",
      description: `به ${user.phone} - رمز: ${fresh}`,
      type: "success",
    })
    setPasswordOpen(false)
  }

  const disableMfa = () => {
    patchUser(user.id, { twoFactorEnabled: false })
    toastManager.add({
      title: "ورود دومرحله‌ای غیرفعال شد",
      type: "success",
    })
    setMfaOpen(false)
  }

  return (
    <PageShell title="امنیت و دسترسی" className="max-w-3xl">
      <div className="flex min-w-0 flex-col gap-10">
        <div className="flex min-w-0 flex-col gap-10">
          <SectionGroup title="وضعیت حساب">
            <SectionCard>
              <SectionRow
                label="وضعیت"
                description="غیرفعال‌سازی ورود را بدون مسدودیت کامل می‌بندد."
              >
                <Select
                  value={user.status}
                  onValueChange={(value) => {
                    patchUser(user.id, {
                      status: (value as UserStatus) ?? "active",
                    })
                    toastManager.add({
                      title: "وضعیت کاربر به‌روزرسانی شد",
                      type: "success",
                    })
                  }}
                >
                  <SelectTrigger className="w-40">
                    <span className="flex items-center gap-1.5 truncate">
                      <span
                        aria-hidden="true"
                        className={`size-1.5 shrink-0 rounded-full ${statusDotClass[user.status]}`}
                      />
                      {statusLabels[user.status]}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {USER_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        <span className="flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className={`size-1.5 shrink-0 rounded-full ${statusDotClass[status]}`}
                          />
                          {statusLabels[status]}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </SectionRow>
              <SectionRow
                label={user.status === "blocked" ? "رفع مسدودیت" : "مسدودسازی"}
                description="خروج فوری کاربر و قطع دسترسی؛ در گزارش‌ها ثبت می‌شود."
              >
                <BlockUserButton user={user} />
              </SectionRow>
            </SectionCard>
          </SectionGroup>

          <SectionGroup title="ورود و احراز هویت">
            <SectionCard>
              <SectionRow label="رمز عبور">
                {user.hasPassword ? (
                  <span className="inline-flex items-center gap-1.5 text-sm text-success">
                    <KeyRoundIcon className="size-4" />
                    فعال
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <KeyRoundIcon className="size-4" />
                    تنظیم نشده
                  </span>
                )}
              </SectionRow>
              <div className="flex items-center justify-between gap-4 p-4">
                <span className="text-sm text-muted-foreground">
                  صدور رمز عبور جدید و ارسال آن با پیامک
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setPasswordOpen(true)}
                >
                  صدور رمز جدید
                </Button>
              </div>
              <ResponsiveAlertDialog
                open={passwordOpen}
                onOpenChange={setPasswordOpen}
              >
                <ResponsiveAlertDialogContent>
                  <ResponsiveAlertDialogHeader>
                    <ResponsiveAlertDialogMedia>
                      <KeyRoundIcon className="size-6 text-primary" />
                    </ResponsiveAlertDialogMedia>
                    <ResponsiveAlertDialogTitle>
                      صدور رمز عبور جدید؟
                    </ResponsiveAlertDialogTitle>
                    <ResponsiveAlertDialogDescription>
                      رمز فعلی باطل می‌شود و رمز جدید با پیامک به {user.phone}{" "}
                      ارسال می‌گردد.
                    </ResponsiveAlertDialogDescription>
                  </ResponsiveAlertDialogHeader>
                  <ResponsiveAlertDialogFooter>
                    <ResponsiveAlertDialogCancel variant="ghost">
                      انصراف
                    </ResponsiveAlertDialogCancel>
                    <ResponsiveAlertDialogAction onClick={issuePassword}>
                      صدور و ارسال
                    </ResponsiveAlertDialogAction>
                  </ResponsiveAlertDialogFooter>
                </ResponsiveAlertDialogContent>
              </ResponsiveAlertDialog>
              <SectionRow label="ورود دومرحله‌ای">
                {user.twoFactorEnabled ? (
                  <span className="inline-flex items-center gap-1.5 text-sm text-success">
                    <ShieldCheckIcon className="size-4" />
                    فعال
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <ShieldOffIcon className="size-4" />
                    غیرفعال
                  </span>
                )}
              </SectionRow>
              {user.twoFactorEnabled ? (
                <>
                  <div className="flex items-center justify-between gap-4 p-4">
                    <span className="text-sm text-muted-foreground">
                      غیرفعال‌سازی ورود دومرحله‌ای کاربر
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setMfaOpen(true)}
                    >
                      غیرفعال‌سازی
                    </Button>
                  </div>
                  <ResponsiveAlertDialog
                    open={mfaOpen}
                    onOpenChange={setMfaOpen}
                  >
                    <ResponsiveAlertDialogContent>
                      <ResponsiveAlertDialogHeader>
                        <ResponsiveAlertDialogMedia>
                          <ShieldOffIcon className="size-6 text-primary" />
                        </ResponsiveAlertDialogMedia>
                        <ResponsiveAlertDialogTitle>
                          غیرفعال‌سازی ورود دومرحله‌ای؟
                        </ResponsiveAlertDialogTitle>
                        <ResponsiveAlertDialogDescription>
                          حساب {user.name} از این پس فقط با رمز عبور محافظت
                          می‌شود.
                        </ResponsiveAlertDialogDescription>
                      </ResponsiveAlertDialogHeader>
                      <ResponsiveAlertDialogFooter>
                        <ResponsiveAlertDialogCancel variant="ghost">
                          انصراف
                        </ResponsiveAlertDialogCancel>
                        <ResponsiveAlertDialogAction onClick={disableMfa}>
                          غیرفعال‌سازی
                        </ResponsiveAlertDialogAction>
                      </ResponsiveAlertDialogFooter>
                    </ResponsiveAlertDialogContent>
                  </ResponsiveAlertDialog>
                </>
              ) : null}
              <SectionRow label="تلگرام">
                {user.telegramLinked ? (
                  <TelegramPopover user={user} />
                ) : (
                  <span className="text-sm text-muted-foreground">
                    متصل نیست
                  </span>
                )}
              </SectionRow>
              {user.telegramLinked ? (
                <div className="flex items-center justify-between gap-4 p-4">
                  <span className="text-sm text-muted-foreground">
                    قطع اتصال تلگرام کاربر
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      patchUser(user.id, { telegramLinked: false })
                      toastManager.add({
                        title: "اتصال تلگرام قطع شد",
                        type: "success",
                      })
                    }}
                  >
                    قطع اتصال
                  </Button>
                </div>
              ) : null}
            </SectionCard>
          </SectionGroup>
        </div>

        <SectionGroup
          title="نقش و دسترسی‌ها"
          description="نقش، سطح دسترسی کاربر به پنل مدیریت را تعیین می‌کند."
        >
          <SectionCard>
            <SectionRow label="نقش کاربر">
              <Select
                value={user.role}
                onValueChange={(value) => {
                  patchUser(user.id, {
                    role: (value as UserRole) ?? "viewer",
                  })
                  toastManager.add({
                    title: `نقش کاربر به «${roleLabels[(value as UserRole) ?? "viewer"]}» تغییر کرد`,
                    type: "success",
                  })
                }}
              >
                <SelectTrigger className="w-40">
                  <Badge
                    variant="outline"
                    className={`border-transparent ${roleBadgeClass[user.role]}`}
                  >
                    {roleLabels[user.role]}
                  </Badge>
                </SelectTrigger>
                <SelectContent>
                  {USER_ROLES.map((role) => (
                    <SelectItem key={role} value={role}>
                      {roleLabels[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SectionRow>
            <PermissionMatrix role={user.role} />
          </SectionCard>
        </SectionGroup>
      </div>
    </PageShell>
  )
}
