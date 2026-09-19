"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { KeyRoundIcon, ShieldAlertIcon } from "lucide-react"

import { Button, type ButtonIcon } from "@workspace/ui/components/button"
import { OTPInput } from "@workspace/ui/components/otp-input"
import {
  ResponsiveDialog,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { toastManager } from "@workspace/ui/components/toast"

import { meService } from "@/services/me.service"
import { TOTP_LENGTH, TOTP_BACKUP_LENGTH } from "@/constants"

const AuthenticatorIcon: ButtonIcon = ({ className, ...props }) => (
  <ShieldAlertIcon {...props} className={`${className ?? ""} size-4`} />
)

const BackupCodeIcon: ButtonIcon = ({ className, ...props }) => (
  <KeyRoundIcon {...props} className={`${className ?? ""} size-4`} />
)

type Mode = "totp" | "backup"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onDisabled: () => void
}

export function MfaDisableDialog({ open, onOpenChange, onDisabled }: Props) {
  const [mode, setMode] = useState<Mode>("totp")
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const inputRef = useRef<HTMLInputElement | null>(null)
  const lastSubmittedRef = useRef<string | null>(null)

  const isBackup = mode === "backup"
  const codeLength = isBackup ? TOTP_BACKUP_LENGTH : TOTP_LENGTH

  const resetState = useCallback(() => {
    setCode("")
    setError(null)
    setSubmitting(false)
    setMode("totp")
    lastSubmittedRef.current = null
  }, [])

  useEffect(() => {
    if (!open) return
    inputRef.current?.focus()
  }, [open, mode])

  const handleOpenChange = (next: boolean) => {
    onOpenChange(next)
    if (!next) resetState()
  }

  const submitCode = useCallback(
    async (value: string) => {
      const normalized = value.trim().toUpperCase()
      if (normalized.length !== codeLength) return

      if (lastSubmittedRef.current === normalized) return
      lastSubmittedRef.current = normalized

      setSubmitting(true)
      setError(null)

      try {
        await meService.disableMfa(normalized)

        toastManager.add({
          title: "ورود دومرحله‌ای غیرفعال شد",
          type: "success",
        })

        onDisabled()
        onOpenChange(false)
        resetState()
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "کد وارد شده نامعتبر است"
        setError(msg)
        setCode("")
        lastSubmittedRef.current = null
        requestAnimationFrame(() => inputRef.current?.focus())
      } finally {
        setSubmitting(false)
      }
    },
    [codeLength, onDisabled, onOpenChange, resetState]
  )

  const handleCodeChange = (value: string) => {
    setCode(value)
    setError(null)

    if (value.length === codeLength) {
      void submitCode(value)
    }
  }

  const switchMode = (newMode: Mode) => {
    setMode(newMode)
    setCode("")
    setError(null)
    lastSubmittedRef.current = null
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      <ResponsiveDialogPopup className="lg:max-w-md">
        <ResponsiveDialogHeader className="pe-12 text-right">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <ShieldAlertIcon className="size-5" />
            </div>
            <ResponsiveDialogTitle>
              غیرفعالسازی ورود دومرحله‌ای
            </ResponsiveDialogTitle>
          </div>
          <ResponsiveDialogDescription>
            {isBackup
              ? `کد پشتیبان ${TOTP_BACKUP_LENGTH} کاراکتری را وارد کنید`
              : `کد ${TOTP_LENGTH} رقمی برنامه احراز هویت را وارد کنید`}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-6 px-5 pt-2 pb-7">
          {/* OTP Field */}
          <div className="flex justify-center" dir="ltr">
            <OTPInput
              length={codeLength}
              value={code}
              onValueChange={handleCodeChange}
              variant={isBackup ? "backup" : "numeric"}
              disabled={submitting}
              inputRef={inputRef}
            />
          </div>

          <p className="min-h-5 text-center text-xs text-destructive">
            {error ?? ""}
          </p>

          {/* Mode switch */}
          <div className="grid grid-cols-1">
            <Button
              leadingIcon={isBackup ? AuthenticatorIcon : BackupCodeIcon}
              variant="outline"
              size="lg"
              onClick={() => switchMode(isBackup ? "totp" : "backup")}
              disabled={submitting}
            >
              {isBackup ? "کد اپ" : "کد پشتیبان"}
            </Button>
          </div>
        </ResponsiveDialogPanel>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}
