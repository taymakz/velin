"use client"

import { useState, useReducer } from "react"
import { PencilIcon, Trash2Icon } from "lucide-react"
import { Plus } from "reicon-react"

import { Button } from "@workspace/ui/components/button"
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
import { toastManager } from "@workspace/ui/components/toast"
import { toFa } from "@workspace/ui/lib/format"

import { Switch } from "@workspace/ui/components/switch"
import { rbacService, type RoleSummary } from "@/services/rbac.service"

// ── Create role ────────────────────────────────────────────────────────────────

type CreateRoleModalProps = {
  onCreated: (role: { id: string }) => void
}

export function CreateRoleModal({ onCreated }: CreateRoleModalProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [name, setName] = useState("")
  const [code, setCode] = useState("")
  const [description, setDescription] = useState("")
  const [level, setLevel] = useState("0")
  const [errors, setErrors] = useState<Record<string, string>>({})

  const reset = () => {
    setName("")
    setCode("")
    setDescription("")
    setLevel("0")
    setErrors({})
  }

  const validate = () => {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = "نام نقش الزامی است"
    if (!code.trim()) e.code = "کد نقش الزامی است"
    else if (!/^[a-z0-9_-]+$/.test(code.trim()))
      e.code = "کد فقط شامل حروف کوچک، اعداد، خط تیره یا زیرخط باشد"
    const lvl = Number(level)
    if (Number.isNaN(lvl) || lvl < 0)
      e.level = "سطح باید عددی بزرگ‌تر یا مساوی صفر باشد"
    return e
  }

  const handleSubmit = async () => {
    const e = validate()
    if (Object.keys(e).length > 0) {
      setErrors(e)
      return
    }
    setLoading(true)
    try {
      const role = await rbacService.createRole({
        name: name.trim(),
        code: code.trim(),
        description: description.trim() || undefined,
        level: Number(level),
      })
      toastManager.add({ title: "نقش با موفقیت ایجاد شد.", type: "success" })
      onCreated(role)
      setOpen(false)
      reset()
    } catch {
      toastManager.add({ title: "خطا در ایجاد نقش", type: "error" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Button
        leadingIcon={Plus}
        size="sm"
        variant="ghost"
        onClick={() => setOpen(true)}
      >
        ایجاد نقش
      </Button>

      <ResponsiveDialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v)
          if (!v) reset()
        }}
      >
        <ResponsiveDialogPopup dir="rtl" className="max-w-md">
          <ResponsiveDialogHeader className="text-right">
            <ResponsiveDialogTitle>ایجاد نقش جدید</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              نقش جدیدی برای مدیریت دسترسی‌ها تعریف کنید.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <ResponsiveDialogPanel className="space-y-4">
            <Field data-invalid={errors.name ? true : undefined}>
              <FieldLabel>نام نقش</FieldLabel>
              <Input
                placeholder="مثال: مدیر محتوا"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              {errors.name ? <FieldError>{errors.name}</FieldError> : null}
            </Field>

            <Field data-invalid={errors.code ? true : undefined}>
              <FieldLabel>کد نقش</FieldLabel>
              <Input
                placeholder="مثال: content_manager"
                dir="ltr"
                className="font-mono"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              {errors.code ? <FieldError>{errors.code}</FieldError> : null}
            </Field>

            <Field>
              <FieldLabel>توضیحات (اختیاری)</FieldLabel>
              <Input
                placeholder="توضیح کوتاه درباره نقش"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>

            <Field data-invalid={errors.level ? true : undefined}>
              <FieldLabel>سطح نقش</FieldLabel>
              <Input
                type="number"
                min={0}
                dir="ltr"
                className="font-mono"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
              />
              {errors.level ? <FieldError>{errors.level}</FieldError> : null}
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
            <Button type="button" loading={loading} onClick={handleSubmit}>
              ایجاد نقش
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogPopup>
      </ResponsiveDialog>
    </>
  )
}

// ── Edit role ──────────────────────────────────────────────────────────────────

type EditRoleModalProps = {
  role: RoleSummary
  onUpdated: () => void
}

// Edit-role form state in one reducer: the fields, their errors, and the
// open/loading flags all move together, so transitions have one home.
type EditFormState = {
  open: boolean
  loading: boolean
  name: string
  description: string
  level: string
  isActive: boolean
  errors: Record<string, string>
}

type EditFormAction =
  | { type: "OPEN"; role: RoleSummary }
  | { type: "CLOSE" }
  | {
      type: "SET_FIELD"
      field: "name" | "description" | "level"
      value: string
    }
  | { type: "SET_ACTIVE"; value: boolean }
  | { type: "SET_ERRORS"; errors: Record<string, string> }
  | { type: "SET_LOADING"; loading: boolean }

function editFormReducer(
  state: EditFormState,
  action: EditFormAction
): EditFormState {
  switch (action.type) {
    case "OPEN":
      // Each open starts from the role's current values.
      return {
        open: true,
        loading: false,
        name: action.role.name,
        description: action.role.description ?? "",
        level: String(action.role.level),
        isActive: action.role.isActive,
        errors: {},
      }
    case "CLOSE":
      return { ...state, open: false }
    case "SET_FIELD":
      return { ...state, [action.field]: action.value }
    case "SET_ACTIVE":
      return { ...state, isActive: action.value }
    case "SET_ERRORS":
      return { ...state, errors: action.errors }
    case "SET_LOADING":
      return { ...state, loading: action.loading }
  }
}

export function EditRoleModal({ role, onUpdated }: EditRoleModalProps) {
  const [form, formDispatch] = useReducer(editFormReducer, {
    open: false,
    loading: false,
    name: role.name,
    description: role.description ?? "",
    level: String(role.level),
    isActive: role.isActive,
    errors: {},
  })
  const { open, loading, name, description, level, isActive, errors } = form

  const handleSubmit = async () => {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = "نام نقش الزامی است"
    const lvl = Number(level)
    if (Number.isNaN(lvl) || lvl < 0)
      e.level = "سطح باید عددی بزرگ‌تر یا مساوی صفر باشد"
    if (Object.keys(e).length > 0) {
      formDispatch({ type: "SET_ERRORS", errors: e })
      return
    }

    formDispatch({ type: "SET_LOADING", loading: true })
    try {
      await rbacService.updateRole(role.id, {
        name: name.trim(),
        description: description.trim() || undefined,
        level: lvl,
        isActive,
      })
      toastManager.add({ title: "نقش بروزرسانی شد.", type: "success" })
      onUpdated()
      formDispatch({ type: "CLOSE" })
    } catch {
      toastManager.add({ title: "خطا در ویرایش نقش", type: "error" })
    } finally {
      formDispatch({ type: "SET_LOADING", loading: false })
    }
  }

  return (
    <>
      <Button
        size="icon-sm"
        variant="ghost"
        onClick={() => formDispatch({ type: "OPEN", role })}
        aria-label="ویرایش نقش"
      >
        <PencilIcon className="size-3.5" />
      </Button>

      <ResponsiveDialog
        open={open}
        onOpenChange={(v) => formDispatch({ type: v ? "OPEN" : "CLOSE", role })}
      >
        <ResponsiveDialogPopup dir="rtl" className="max-w-md">
          <ResponsiveDialogHeader className="text-right">
            <ResponsiveDialogTitle>
              ویرایش نقش «{role.name}»
            </ResponsiveDialogTitle>
          </ResponsiveDialogHeader>

          <ResponsiveDialogPanel className="space-y-4">
            <Field data-invalid={errors.name ? true : undefined}>
              <FieldLabel>نام نقش</FieldLabel>
              <Input
                value={name}
                onChange={(e) =>
                  formDispatch({
                    type: "SET_FIELD",
                    field: "name",
                    value: e.target.value,
                  })
                }
              />
              {errors.name ? <FieldError>{errors.name}</FieldError> : null}
            </Field>

            <Field>
              <FieldLabel>توضیحات</FieldLabel>
              <Input
                value={description}
                onChange={(e) =>
                  formDispatch({
                    type: "SET_FIELD",
                    field: "description",
                    value: e.target.value,
                  })
                }
              />
            </Field>

            <Field data-invalid={errors.level ? true : undefined}>
              <FieldLabel>سطح نقش</FieldLabel>
              <Input
                type="number"
                min={0}
                dir="ltr"
                className="font-mono"
                value={level}
                onChange={(e) =>
                  formDispatch({
                    type: "SET_FIELD",
                    field: "level",
                    value: e.target.value,
                  })
                }
              />
              {errors.level ? <FieldError>{errors.level}</FieldError> : null}
            </Field>

            <label className="flex items-center justify-between gap-3 rounded-md border border-border/60 px-3 py-2.5">
              <span className="text-sm">نقش فعال باشد</span>
              <Switch
                checked={isActive}
                onCheckedChange={(v) =>
                  formDispatch({ type: "SET_ACTIVE", value: Boolean(v) })
                }
              />
            </label>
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
            <Button type="button" loading={loading} onClick={handleSubmit}>
              ذخیره تغییرات
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogPopup>
      </ResponsiveDialog>
    </>
  )
}

// ── Delete role ────────────────────────────────────────────────────────────────

type DeleteRoleModalProps = {
  role: RoleSummary
  onDeleted: () => void
}

export function DeleteRoleModal({ role, onDeleted }: DeleteRoleModalProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleDelete = async () => {
    setLoading(true)
    try {
      await rbacService.deleteRole(role.id)
      toastManager.add({ title: "نقش حذف شد.", type: "success" })
      onDeleted()
      setOpen(false)
    } catch {
      toastManager.add({ title: "خطا در حذف نقش", type: "error" })
    } finally {
      setLoading(false)
    }
  }

  if (role.isSystem) {
    return (
      <Button
        size="icon-sm"
        variant="ghost"
        disabled
        aria-label="نقش سیستمی قابل حذف نیست"
        title="نقش سیستمی قابل حذف نیست"
      >
        <Trash2Icon className="size-3.5" />
      </Button>
    )
  }

  return (
    <>
      <Button
        size="icon-sm"
        variant="ghost"
        className="text-destructive hover:text-destructive"
        onClick={() => setOpen(true)}
        aria-label="حذف نقش"
      >
        <Trash2Icon className="size-3.5" />
      </Button>

      <ResponsiveDialog open={open} onOpenChange={setOpen}>
        <ResponsiveDialogPopup dir="rtl" className="max-w-sm">
          <ResponsiveDialogHeader className="text-right">
            <ResponsiveDialogTitle>حذف نقش «{role.name}»</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              این نقش از {toFa(role.memberCount)} عضو گرفته شده و همه{" "}
              {toFa(role.permissions.length)} دسترسی آن حذف می‌شود. این عملیات
              بازگشت‌پذیر نیست.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <ResponsiveDialogPanel className="px-4">
            <p className="text-xs leading-5 text-muted-foreground">
              اعضای این نقش بلافاصله دسترسی‌های مرتبط را از دست می‌دهند.
            </p>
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
              variant="destructive"
              type="button"
              loading={loading}
              onClick={handleDelete}
            >
              حذف نقش
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogPopup>
      </ResponsiveDialog>
    </>
  )
}
