"use client"

import * as React from "react"
import { Pen } from "reicon-react"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { MobileNumberInput } from "@workspace/ui/components/mobile-number-input"
import {
  ResponsiveDialog,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "@workspace/ui/components/responsive-dialog"
import { toastManager } from "@workspace/ui/components/toast"
import {
  isValidIranPhone,
  normalizeIranPhone,
} from "@workspace/ui/lib/iranian-mobile"

import { patchUser } from "../../_data/user-store"
import type { User } from "../../_data/users"

type EditableField = "name" | "phone" | "email"

const FIELD_META: Record<
  EditableField,
  { title: string; label: string; triggerLabel: string }
> = {
  name: { title: "ویرایش نام", label: "نام", triggerLabel: "ویرایش نام" },
  phone: {
    title: "ویرایش شماره موبایل",
    label: "شماره موبایل",
    triggerLabel: "ویرایش شماره موبایل",
  },
  email: {
    title: "ویرایش ایمیل",
    label: "ایمیل",
    triggerLabel: "ویرایش ایمیل",
  },
}

function validate(field: EditableField, value: string): string | null {
  const trimmed = value.trim()
  if (field === "email") {
    if (!trimmed) return null
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
      ? null
      : "ایمیل معتبر نیست."
  }
  if (!trimmed)
    return field === "name"
      ? "نام نمی‌تواند خالی باشد"
      : "شماره موبایل را وارد کنید"
  if (trimmed.length > 100) return "حداکثر ۱۰۰ کاراکتر."
  if (field === "phone" && !isValidIranPhone(trimmed))
    return "شماره موبایل معتبر نیست."
  return null
}

/** Per-field editor mirroring the profile phone flow: a Pen affordance next
    to the value opening a focused responsive dialog. */
export function EditUserFieldDialog({
  user,
  field,
}: {
  user: User
  field: EditableField
}) {
  const meta = FIELD_META[field]
  const [open, setOpen] = React.useState(false)
  const [value, setValue] = React.useState(user[field])
  const [error, setError] = React.useState<string | null>(null)

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (next) {
      // Every open starts from the live value.
      setValue(user[field])
      setError(null)
    }
  }

  const save = () => {
    const message = validate(field, value)
    if (message) {
      setError(message)
      return
    }
    const normalized =
      field === "phone" ? normalizeIranPhone(value.trim()) : value.trim()
    patchUser(user.id, { [field]: normalized })
    toastManager.add({ title: `${meta.label} بروزرسانی شد`, type: "success" })
    setOpen(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      <ResponsiveDialogTrigger
        render={
          <button
            type="button"
            aria-label={meta.triggerLabel}
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted/60 text-muted-foreground shadow-[0_0_0_1px_lch(100_0_0/0.095),0_0.5px_1px_1px_lch(0_0_0/0.12)] transition-colors hover:bg-muted hover:text-foreground"
          >
            <Pen size={14} />
          </button>
        }
      />

      <ResponsiveDialogPopup className="lg:max-w-sm">
        <ResponsiveDialogHeader className="pe-12 text-right">
          <ResponsiveDialogTitle>{meta.title}</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-4 px-4">
          <Field name={field}>
            <FieldLabel>{meta.label}</FieldLabel>
            {field === "phone" ? (
              <MobileNumberInput
                size="lg"
                value={value}
                onValueChange={(next) => {
                  setValue(next)
                  setError(validate(field, next))
                }}
                invalid={Boolean(error)}
              />
            ) : (
              <Input
                size="lg"
                value={value}
                dir={field === "name" ? undefined : "ltr"}
                className={field === "name" ? undefined : "text-left font-mono"}
                maxLength={field === "name" ? 100 : undefined}
                onChange={(event) => {
                  setValue(event.target.value)
                  setError(validate(field, event.target.value))
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault()
                    save()
                  }
                }}
                autoFocus
              />
            )}
            <div className="min-h-5">
              {error ? <FieldError>{error}</FieldError> : null}
            </div>
          </Field>
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter className="grid grid-cols-1 gap-2 px-4 sm:grid-cols-2">
          <Button
            variant="secondary"
            className="w-full sm:col-start-2 sm:w-fit sm:justify-self-end"
            disabled={Boolean(error) || value.trim() === user[field]}
            onClick={save}
          >
            ذخیره
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}
