"use client"

import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { OTPInput } from "@workspace/ui/components/otp-input"
import { Spinner } from "@workspace/ui/components/spinner"
import { TOTP_BACKUP_LENGTH, TOTP_LENGTH } from "@/constants"
import { useAuthStore } from "@/lib/stores/auth.store"
import { authService } from "@/services/auth.service"

/**
 * TOTP challenge after a successful password step - authenticator app code
 * (6 digits) or a single-use backup code (10 chars), toggled inline.
 */
export function MfaStep({ onComplete }: { onComplete: () => Promise<void> }) {
  const setAuthActionLoading = useAuthStore((s) => s.setAuthActionLoading)
  const authActionLoading = useAuthStore((s) => s.authActionLoading)

  const [backupMode, setBackupMode] = React.useState(false)
  const [code, setCode] = React.useState("")
  const [localError, setLocalError] = React.useState<string | null>(null)
  const lastSubmittedRef = React.useRef<string | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const length = backupMode ? TOTP_BACKUP_LENGTH : TOTP_LENGTH

  const submitCode = React.useCallback(
    async (submitted: string) => {
      if (authActionLoading) return
      if (lastSubmittedRef.current === submitted) return
      lastSubmittedRef.current = submitted

      setAuthActionLoading(true)
      setLocalError(null)
      try {
        if (backupMode) await authService.loginMfaBackup(submitted)
        else await authService.loginMfa(submitted)
        await onComplete()
      } catch (err) {
        lastSubmittedRef.current = null
        setCode("")
        const status = (err as { status?: number }).status
        if (status === 401) setLocalError("کد نامعتبر است.")
        else if (status === 410)
          setLocalError("چالش ورود منقضی شده؛ دوباره وارد شوید.")
        else setLocalError("بررسی کد ناموفق بود.")

        requestAnimationFrame(() =>
          requestAnimationFrame(() => inputRef.current?.focus())
        )
      } finally {
        setAuthActionLoading(false)
      }
    },
    [backupMode, onComplete, setAuthActionLoading, authActionLoading]
  )

  return (
    <div className="grid gap-5">
      <p className="text-center text-sm text-muted-foreground">
        {backupMode
          ? "یکی از کدهای پشتیبان یک‌بار‌مصرف خود را وارد کنید."
          : "کد دومرحله‌ای اپلیکیشن احراز هویت را وارد کنید."}
      </p>

      <div dir="ltr" className="flex justify-center">
        <OTPInput
          key={backupMode ? "backup" : "totp"}
          length={length}
          variant={backupMode ? "backup" : "numeric"}
          value={code}
          onValueChange={(v) => {
            setCode(v)
            if (v.length === length) void submitCode(v)
          }}
          inputClassName="size-12"
          inputRef={inputRef}
        />
      </div>
      <div aria-live="polite" className="h-5">
        {localError && (
          <p className="text-center text-sm text-destructive" role="alert">
            {localError}
          </p>
        )}
      </div>

      <Button
        size="lg"
        variant="secondary"
        disabled={authActionLoading || code.length !== length}
        onClick={() => void submitCode(code)}
      >
        {authActionLoading ? <Spinner /> : "تایید و ورود"}
      </Button>

      <Button
        variant="link"
        className="mx-auto h-auto p-0 text-sm"
        onClick={() => {
          setBackupMode((m) => !m)
          setCode("")
          lastSubmittedRef.current = null
        }}
      >
        {backupMode ? "بازگشت به کد اپلیکیشن" : "ورود با کد پشتیبان"}
      </Button>
    </div>
  )
}
