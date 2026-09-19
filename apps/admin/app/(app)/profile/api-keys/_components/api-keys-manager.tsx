"use client"

import * as React from "react"
import { useState, useSyncExternalStore } from "react"
import { EllipsisIcon, KeyRoundIcon, PlusIcon } from "lucide-react"
import { CircleCheck, Copy } from "lucide-react"

import { Button, type ButtonIcon } from "@workspace/ui/components/button"
import { CopyButton } from "@workspace/ui/components/copy-button"
import { DeleteConfirmDialog } from "@workspace/ui/components/delete-confirm-dialog"
import {
  ResponsiveMenu,
  ResponsiveMenuContent,
  ResponsiveMenuItem,
  ResponsiveMenuSeparator,
  ResponsiveMenuTrigger,
} from "@workspace/ui/components/responsive-menu"
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { toastManager } from "@workspace/ui/components/toast"
import {
  API_KEY_EXPIRIES,
  API_KEY_EXPIRY_LABELS,
  createApiKey,
  formatApiKeyDate,
  formatLastUsed,
  getApiKeysSnapshot,
  getServerApiKeysSnapshot,
  maskSecret,
  revokeApiKey,
  rotateApiKey,
  subscribeApiKeys,
  type ApiKeyExpiry,
  type ApiKeyRecord,
} from "@/lib/api-keys"

const NewKeyIcon: ButtonIcon = ({ className, ...props }) => (
  <PlusIcon {...props} className={`${className ?? ""} size-3.5`} />
)

function useApiKeys(): ApiKeyRecord[] {
  const snapshot = useSyncExternalStore(
    subscribeApiKeys,
    getApiKeysSnapshot,
    getServerApiKeysSnapshot
  )
  return React.useMemo(() => JSON.parse(snapshot) as ApiKeyRecord[], [snapshot])
}

function SecretCell({ record }: { record: ApiKeyRecord }) {
  const masked = maskSecret(record.secret)
  return (
    <span className="bg-background-1 inline-flex items-center rounded-md border border-border/60 px-2 py-1 font-mono text-xs text-muted-foreground">
      <span dir="ltr" className="flex" aria-label={masked}>
        {masked.split("").map((ch, i) => (
          <span
            key={i}
            aria-hidden
            className="inline-block w-[1ch] text-center"
          >
            {ch}
          </span>
        ))}
      </span>
    </span>
  )
}

function RowActions({
  record,
  onRotate,
}: {
  record: ApiKeyRecord
  onRotate: () => void
}) {
  // Controlled: the confirm dialog must live OUTSIDE the dropdown - a
  // dialog nested in the menu content gets unmounted when the menu closes.
  const [revokeOpen, setRevokeOpen] = useState(false)

  return (
    <>
      <ResponsiveMenu>
        <ResponsiveMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`عملیات ${record.name}`}
            >
              <EllipsisIcon className="size-4" />
            </Button>
          }
        />
        <ResponsiveMenuContent align="end" side="bottom" sideOffset={4}>
          <ResponsiveMenuItem onClick={onRotate}>چرخش کلید</ResponsiveMenuItem>
          <ResponsiveMenuSeparator />
          <ResponsiveMenuItem
            variant="destructive"
            onClick={() => setRevokeOpen(true)}
          >
            ابطال
          </ResponsiveMenuItem>
        </ResponsiveMenuContent>
      </ResponsiveMenu>

      <DeleteConfirmDialog
        open={revokeOpen}
        onOpenChange={setRevokeOpen}
        title={`ابطال «${record.name}»`}
        description="این کلید بلافاصله از کار می‌افتد و همه یکپارچه‌سازی‌هایی که از آن استفاده می‌کنند قطع می‌شوند."
        confirmLabel="ابطال کلید"
        onConfirm={() => {
          revokeApiKey(record.id)
          toastManager.add({
            id: "api-key-revoked",
            title: "کلید باطل شد",
            type: "success",
          })
        }}
      />
    </>
  )
}

function SecretReveal({ secret }: { secret: string }) {
  return (
    <div className="space-y-3">
      <p className="rounded-md border border-amber-500/20 bg-amber-500/5 p-3 text-xs leading-5 text-amber-700 dark:text-amber-300">
        این کلید فقط یک‌بار نمایش داده می‌شود. آن را در جایی امن ذخیره کنید؛ پس
        از بستن این پنجره دیگر قابل مشاهده نیست.
      </p>
      <div
        dir="ltr"
        className="bg-background-1 flex items-center justify-between gap-2 rounded-md border border-border/60 px-3 py-2.5 text-left font-mono text-xs break-all"
      >
        <span>{secret}</span>
        <CopyButton
          size="icon-sm"
          variant="ghost"
          className="shrink-0"
          text={secret}
          label="کپی کلید"
          idleIcon={<Copy className="size-4" />}
          doneIcon={<CircleCheck className="size-4" />}
        />
      </div>
    </div>
  )
}

/** Create flow: form → one-time secret reveal. Owns its trigger button and
    all dialog state; resets after the close transition finishes so the
    reveal step stays visible during the exit animation. */
function CreateKeyDialog() {
  const [open, setOpen] = React.useState(false)
  const [name, setName] = React.useState("")
  const [expiry, setExpiry] = React.useState<ApiKeyExpiry>("never")
  const [created, setCreated] = React.useState<ApiKeyRecord | null>(null)

  const handleCreate = () => {
    if (!name.trim()) return
    const record = createApiKey({ name, expiry })
    setCreated(record)
    toastManager.add({
      id: "api-key-created",
      title: "کلید جدید ساخته شد",
      type: "success",
    })
  }

  return (
    <>
      <Button
        leadingIcon={NewKeyIcon}
        variant="secondary"
        onClick={() => setOpen(true)}
        className="shrink-0"
      >
        کلید جدید
      </Button>

      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        onOpenChangeComplete={(v) => {
          if (!v) {
            setName("")
            setExpiry("never")
            setCreated(null)
          }
        }}
      >
        <ResponsiveDialogPopup dir="rtl" className="max-w-sm">
          <ResponsiveDialogHeader className="text-right">
            <ResponsiveDialogTitle>
              {created ? "کلید ساخته شد" : "کلید جدید"}
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {created
                ? "کلید را کپی و در جای امن ذخیره کنید."
                : "نام و مدت اعتبار کلید را مشخص کنید."}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          {created ? (
            <ResponsiveDialogPanel>
              <SecretReveal secret={created.secret} />
            </ResponsiveDialogPanel>
          ) : (
            <ResponsiveDialogPanel className="space-y-4">
              <Field data-invalid={!name.trim() ? true : undefined}>
                <FieldLabel>نام کلید</FieldLabel>
                <Input
                  size="lg"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثلاً سرور اصلی"
                  maxLength={60}
                />
                {!name.trim() ? (
                  <FieldError>نام کلید الزامی است</FieldError>
                ) : null}
              </Field>

              <Field>
                <FieldLabel>انقضا</FieldLabel>
                <Select
                  value={expiry}
                  onValueChange={(v) => setExpiry(v as ApiKeyExpiry)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{API_KEY_EXPIRY_LABELS[expiry]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger>
                    {API_KEY_EXPIRIES.map((e) => (
                      <SelectItem key={e} value={e}>
                        {API_KEY_EXPIRY_LABELS[e]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </ResponsiveDialogPanel>
          )}

          <ResponsiveDialogFooter>
            {created ? (
              <ResponsiveDialogClose
                render={
                  <Button variant="secondary" size="lg" className="w-full" />
                }
              >
                ذخیره کردم
              </ResponsiveDialogClose>
            ) : (
              <Button
                type="button"
                size="lg"
                disabled={!name.trim()}
                onClick={handleCreate}
                className="w-full"
              >
                ساخت کلید
              </Button>
            )}
          </ResponsiveDialogFooter>
        </ResponsiveDialogPopup>
      </ResponsiveDialog>
    </>
  )
}

/** Rotate flow: confirm → one-time secret reveal for the replacement key. */
function RotateKeyDialog({
  record,
  onClose,
}: {
  record: ApiKeyRecord
  onClose: () => void
}) {
  const [rotatedSecret, setRotatedSecret] = React.useState<string | null>(null)
  // The dialog mounts only while a record is being rotated, so `open` starts
  // true. Closing plays the exit animation with the reveal step still in
  // place (rotatedSecret is cleared only after the transition completes),
  // then hands control back to the parent to unmount.
  const [open, setOpen] = React.useState(true)

  const handleRotateConfirm = () => {
    const next = rotateApiKey(record.id)
    setRotatedSecret(next?.secret ?? null)
    if (next)
      toastManager.add({
        id: "api-key-rotated",
        title: "کلید چرخش شد",
        type: "success",
      })
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(v) => {
        if (!v) setOpen(false)
      }}
      onOpenChangeComplete={(v) => {
        if (!v) {
          setRotatedSecret(null)
          onClose()
        }
      }}
    >
      <ResponsiveDialogPopup dir="rtl" className="max-w-md">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>چرخش کلید</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {rotatedSecret
              ? "کلید جدید را کپی کنید - کلید قبلی بلافاصله بی‌اعتبار شد."
              : "کلید فعلی بی‌اعتبار و یک کلید تازه ساخته می‌شود."}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        {rotatedSecret ? (
          <ResponsiveDialogPanel>
            <SecretReveal secret={rotatedSecret} />
          </ResponsiveDialogPanel>
        ) : null}
        <ResponsiveDialogFooter>
          <ResponsiveDialogDesktopOnly>
            <ResponsiveDialogClose
              render={<Button variant="ghost" type="button" />}
            >
              {rotatedSecret ? "بستن" : "انصراف"}
            </ResponsiveDialogClose>
          </ResponsiveDialogDesktopOnly>
          {!rotatedSecret ? (
            <Button type="button" onClick={handleRotateConfirm}>
              چرخش کلید
            </Button>
          ) : null}
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

export function ApiKeysManager() {
  const keys = useApiKeys()
  const [rotating, setRotating] = React.useState<ApiKeyRecord | null>(null)

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <p className="max-w-prose text-sm leading-6 text-muted-foreground">
          کلیدهای سمت سرور هرگز در باندل کلاینت قرار نمی‌گیرند. کلیدی که لو رفته
          را بچرخانید.
        </p>
        <CreateKeyDialog />
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border/60 text-xs text-muted-foreground">
                <th scope="col" className="px-4 py-2.5 text-right font-medium whitespace-nowrap">
                  نام
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                  کلید
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                  ساخته‌شده
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                  آخرین استفاده
                </th>
                <th scope="col" className="w-px px-3 py-2.5 whitespace-nowrap">
                  <span className="sr-only">عملیات</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {keys.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-muted-foreground"
                  >
                    هنوز کلیدی نساخته‌اید.
                  </td>
                </tr>
              ) : (
                keys.map((key) => (
                  <tr
                    key={key.id}
                    className="border-b border-border/30 transition-colors last:border-0 hover:bg-foreground/3"
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <KeyRoundIcon className="size-3.5 shrink-0 text-muted-foreground" />
                        <span className="font-medium whitespace-nowrap">{key.name}</span>
                      </div>
                      {key.expiresAt ? (
                        <div className="mt-0.5 text-xs text-amber-600 dark:text-amber-400">
                          انقضا {formatApiKeyDate(key.expiresAt)}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5">
                      <SecretCell record={key} />
                    </td>
                    <td className="px-3 py-2.5 text-xs whitespace-nowrap text-muted-foreground">
                      {formatApiKeyDate(key.createdAt)}
                    </td>
                    <td className="px-3 py-2.5 text-xs whitespace-nowrap text-muted-foreground">
                      {formatLastUsed(key.lastUsedAt)}
                    </td>
                    <td className="px-3 py-2.5 text-left">
                      <RowActions
                        record={key}
                        onRotate={() => setRotating(key)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {rotating ? (
        <RotateKeyDialog record={rotating} onClose={() => setRotating(null)} />
      ) : null}
    </div>
  )
}
