"use client"

import { useCallback, useMemo, useRef, useState } from "react"
import { ImagePlus, Trash2 } from "lucide-react"
import { Pen } from "reicon-react"

import { useDebouncedCallback } from "@workspace/ui/hooks/use-debounced-callback"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { Input } from "@workspace/ui/components/input"
import { toastManager } from "@workspace/ui/components/toast"
import { useAuthStore } from "@/lib/stores/auth.store"
import { toStorageUrl } from "@/lib/storage-url"
import { meService } from "@/services/me.service"

import { PhoneChangeDialog } from "./phone-change-dialog"
import { BillingSectionRow } from "./billing-card"
import { SectionCard, SectionRow } from "@/components/section"

const MAX_AVATAR_MB = 10
/** Trailing debounce before name changes are saved. */
const AUTOSAVE_DELAY_MS = 500
/** Names save at least once per window even under continuous typing. */
const AUTOSAVE_MAX_WAIT_MS = 3000

type FormErrors = Record<string, string | string[]>

function validateRequiredMax100(value: string, label: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return `${label} نمی‌تواند خالی باشد`
  if (trimmed.length > 100)
    return `${label} نمی‌تواند بیشتر از 100 کاراکتر باشد`
  return null
}

export function ProfileGeneralForm() {
  const user = useAuthStore((s) => s.user)
  const patchUser = useAuthStore((s) => s.patchUser)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [firstName, setFirstName] = useState(user?.firstName ?? "")
  const [lastName, setLastName] = useState(user?.lastName ?? "")
  const [title, setTitle] = useState(user?.title ?? "")
  const [errors, setErrors] = useState<FormErrors>({})

  const updateError = (name: string, error: string | null) => {
    setErrors((prev) => {
      const next = { ...prev }
      if (error === null) {
        delete next[name]
      } else {
        next[name] = error
      }
      return next
    })
  }

  const submitNames = useCallback(
    async (nextFirstName: string, nextLastName: string) => {
      const fnErr = validateRequiredMax100(nextFirstName, "نام")
      const lnErr = validateRequiredMax100(nextLastName, "نام خانوادگی")
      if (fnErr || lnErr) return

      try {
        await meService.updateProfile({
          firstName: nextFirstName.trim(),
          lastName: nextLastName.trim(),
        })
        patchUser({
          firstName: nextFirstName.trim(),
          lastName: nextLastName.trim(),
        })
        toastManager.add({ title: "اطلاعات بروزرسانی شد", type: "success" })
      } catch (err) {
        toastManager.add({
          title: err instanceof Error ? err.message : "ذخیره ناموفق بود.",
          type: "error",
        })
      }
    },
    [patchUser]
  )

  // Explicit args keep the debounced call free of stale-closure values; the
  // hook reads the latest callback on each render, so re-creation is safe.
  const saveNames = useDebouncedCallback(
    (nextFirstName: string, nextLastName: string) => {
      void submitNames(nextFirstName, nextLastName)
    },
    { delay: AUTOSAVE_DELAY_MS, maxWait: AUTOSAVE_MAX_WAIT_MS }
  )

  const handleFirstNameChange = (value: string) => {
    setFirstName(value)
    updateError("firstName", validateRequiredMax100(value, "نام"))
    saveNames.call(value, lastName)
  }

  const handleLastNameChange = (value: string) => {
    setLastName(value)
    updateError("lastName", validateRequiredMax100(value, "نام خانوادگی"))
    saveNames.call(firstName, value)
  }

  const displayName = useMemo(
    () =>
      [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "کاربر",
    [user?.firstName, user?.lastName]
  )

  const handleSelectAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toastManager.add({ title: "فرمت تصویر نامعتبر است", type: "error" })
      return
    }
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) {
      toastManager.add({
        title: `حداکثر حجم ${MAX_AVATAR_MB} مگابایت است`,
        type: "error",
      })
      return
    }
    setUploading(true)
    try {
      const { avatarUrl } = await meService.uploadAvatar(file)
      if (user) patchUser({ avatarUrl })
      toastManager.add({ title: "تصویر پروفایل بروزرسانی شد", type: "success" })
    } catch {
      toastManager.add({ title: "ذخیره تصویر ناموفق بود", type: "error" })
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteAvatar = async () => {
    setDeleting(true)
    try {
      await meService.deleteAvatar()
      if (user) patchUser({ avatarUrl: null })
      toastManager.add({ title: "تصویر پروفایل حذف شد", type: "success" })
    } catch {
      toastManager.add({ title: "حذف تصویر ناموفق بود", type: "error" })
    } finally {
      setDeleting(false)
    }
  }

  const fieldError = (name: string) => {
    const error = errors[name]
    return typeof error === "string" ? error : null
  }

  // Shared visual for both avatar affordances: the image (or initials
  // fallback) with a hover pen overlay signalling it is editable.
  const avatarVisual = (
    <>
      <Avatar className="size-8">
        <AvatarImage src={toStorageUrl(user?.avatarUrl)} alt={displayName} />
        <AvatarFallback className="text-xs">
          {displayName.charAt(0)}
        </AvatarFallback>
      </Avatar>
      <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        <Pen size={14} />
      </span>
    </>
  )

  return (
    <SectionCard>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={handleSelectAvatar}
      />

      <SectionRow label="تصویر پروفایل">
        {/* No avatar yet: click opens the file picker straight away. With an
            avatar set, the dropdown offers change + delete. */}
        {user?.avatarUrl ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  aria-label="تغییر تصویر پروفایل"
                  disabled={uploading || deleting}
                  className="group relative size-8 shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {avatarVisual}
                </button>
              }
            />
            <DropdownMenuContent align="start" className="w-32 min-w-0 p-1">
              <DropdownMenuItem
                className="gap-2 px-2 py-1 text-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImagePlus className="size-3.5" />
                {uploading ? "در حال آپلود…" : "تغییر تصویر"}
              </DropdownMenuItem>
              {user?.avatarUrl ? (
                <DropdownMenuItem
                  variant="destructive"
                  className="gap-2 px-2 py-1 text-sm"
                  disabled={deleting}
                  onClick={() => void handleDeleteAvatar()}
                >
                  <Trash2 className="size-3.5" />
                  {deleting ? "در حال حذف…" : "حذف تصویر"}
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <button
            type="button"
            aria-label="افزودن تصویر پروفایل"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="group relative size-8 shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {avatarVisual}
          </button>
        )}
      </SectionRow>

      <SectionRow label="شماره موبایل">
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm tracking-wide" dir="ltr">
            {user?.phone ?? "بدون شماره ثبت‌شده"}
          </span>
          <PhoneChangeDialog />
        </div>
      </SectionRow>

      <SectionRow label="نام" htmlFor="firstName">
        <div className="w-full space-y-1.5 sm:w-64">
          <Input
            id="firstName"
            name="firstName"
            value={firstName}
            onChange={(e) => handleFirstNameChange(e.target.value)}
            placeholder="نام خود را وارد کنید"
            maxLength={100}
            aria-invalid={Boolean(fieldError("firstName"))}
            onBlur={() => saveNames.flush()}
          />
          {fieldError("firstName") ? (
            <p className="text-xs text-destructive">
              {fieldError("firstName")}
            </p>
          ) : null}
        </div>
      </SectionRow>

      <SectionRow label="نام خانوادگی" htmlFor="lastName">
        <div className="w-full space-y-1.5 sm:w-64">
          <Input
            id="lastName"
            name="lastName"
            value={lastName}
            onChange={(e) => handleLastNameChange(e.target.value)}
            placeholder="نام خانوادگی خود را وارد کنید"
            maxLength={100}
            aria-invalid={Boolean(fieldError("lastName"))}
            onBlur={() => saveNames.flush()}
          />
          {fieldError("lastName") ? (
            <p className="text-xs text-destructive">{fieldError("lastName")}</p>
          ) : null}
        </div>
      </SectionRow>

      <SectionRow
        label="عنوان"
        description="عنوان شغلی یا نقش شما"
        htmlFor="title"
      >
        <div className="w-full space-y-1.5 sm:w-64">
          <Input
            id="title"
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مهندس نرم‌افزار"
            maxLength={128}
          />
        </div>
      </SectionRow>

      <BillingSectionRow />
    </SectionCard>
  )
}
