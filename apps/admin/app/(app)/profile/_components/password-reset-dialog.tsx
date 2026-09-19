"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { Button } from "@workspace/ui/components/button"
import { OTPInput } from "@workspace/ui/components/otp-input"
import {
  ResponsiveDialog,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { toastManager } from "@workspace/ui/components/toast"
import { useCountdownTimer } from "@workspace/ui/hooks/use-countdown-timer"

import { useAuthStore } from "@/lib/stores/auth.store"
import { meService } from "@/services/me.service"
import { OTP_LENGTH } from "@/constants"

const RESEND_SECONDS = 120

/**
 * Verify a RESET_PASSWORD code over SMS; on success the stored password is
 * cleared and the user can set a fresh one from the password card.
 *
 * Rendered OUTSIDE the change-password dialog: the card closes that one and
 * opens this as a standalone dialog so each modal gets its own backdrop.
 */
export function PasswordResetDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const user = useAuthStore((state) => state.user)
  const patchUser = useAuthStore((state) => state.patchUser)

  const [otp, setOtp] = useState("")
  const [otpError, setOtpError] = useState<string | null>(null)
  const [sendingCode, setSendingCode] = useState(false)
  const [submittingOtp, setSubmittingOtp] = useState(false)

  /** 0 = no request yet (timer idle); bumps restart the countdown. */
  const [timerKey, setTimerKey] = useState(0)
  const timer = useCountdownTimer(timerKey === 0 ? 0 : RESEND_SECONDS, timerKey)

  const otpInputRef = useRef<HTMLInputElement | null>(null)
  const lastSubmittedOtpRef = useRef<string | null>(null)

  const resetDialogState = useCallback(() => {
    setOtp("")
    setOtpError(null)
    setSendingCode(false)
    setSubmittingOtp(false)
    setTimerKey(0)
    lastSubmittedOtpRef.current = null
  }, [])

  const focusOtp = useCallback(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        otpInputRef.current?.focus()
      })
    })
  }, [])

  useEffect(() => {
    if (open) focusOtp()
  }, [open, focusOtp])

  const requestOtp = useCallback(async () => {
    setSendingCode(true)
    setOtpError(null)

    try {
      await meService.requestPasswordReset()

      setOtp("")
      setOtpError(null)
      lastSubmittedOtpRef.current = null
      setTimerKey((key) => key + 1)
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "ارسال کد ناموفق بود"

      setOtpError(message)
      toastManager.add({
        title: "کد تایید ارسال نشد",
        description: message,
        type: "error",
      })
    } finally {
      setSendingCode(false)
    }
  }, [])

  const handleVerifyOtp = useCallback(
    async (code: string) => {
      if (code.length !== OTP_LENGTH) {
        setOtpError(`کد تایید باید ${OTP_LENGTH} رقم باشد`)
        focusOtp()
        return
      }

      if (lastSubmittedOtpRef.current === code) return
      lastSubmittedOtpRef.current = code

      setSubmittingOtp(true)
      setOtpError(null)

      try {
        await meService.verifyPasswordReset(code)

        if (user) {
          patchUser({ hasPassword: false })
        }

        toastManager.add({
          title: "رمز عبور شما حذف شد",
          description:
            "اکنون می‌توانید با استفاده از گزینه ثبت رمز عبور جدید، یک رمز عبور جدید برای حساب خود تنظیم کنید.",
          type: "success",
        })

        onOpenChange(false)
        resetDialogState()
      } catch (error) {
        setOtpError(
          error instanceof Error ? error.message : "کد تایید نامعتبر است"
        )
        setOtp("")
        lastSubmittedOtpRef.current = null
        focusOtp()
      } finally {
        setSubmittingOtp(false)
      }
    },
    [user, patchUser, focusOtp, resetDialogState, onOpenChange]
  )

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen)

    if (nextOpen) {
      void requestOtp()
    } else {
      resetDialogState()
    }
  }

  const handleOtpChange = (value: string) => {
    setOtp(value)
    setOtpError(null)

    if (value.length < OTP_LENGTH) {
      lastSubmittedOtpRef.current = null
      return
    }

    void handleVerifyOtp(value)
  }

  const canResendCode =
    !sendingCode && !submittingOtp && timerKey > 0 && !timer.running

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      <ResponsiveDialogPopup dir="rtl" className="sm:max-w-sm">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>بازیابی رمز عبور</ResponsiveDialogTitle>

          <ResponsiveDialogDescription>
            {user?.phone ? (
              <>
                کد تایید به شماره{" "}
                <span dir="ltr" className="font-mono">
                  {user.phone}
                </span>{" "}
                ارسال می‌شود.
              </>
            ) : (
              "کد تایید به شماره شما ارسال می‌شود."
            )}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-5">
          <div className="flex justify-center" dir="ltr">
            <OTPInput
              length={OTP_LENGTH}
              variant="numeric"
              value={otp}
              onValueChange={handleOtpChange}
              disabled={submittingOtp}
              inputRef={otpInputRef}
              inputClassName="size-12"
              label="کد تایید"
            />
          </div>

          <div aria-live="polite">
            {otpError ? (
              <p
                className="text-center text-sm leading-5 text-destructive"
                role="alert"
              >
                {otpError}
              </p>
            ) : null}
          </div>
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter>
          <Button
            size="lg"
            variant="outline"
            className="w-full tabular-nums"
            disabled={!canResendCode}
            loading={sendingCode}
            onClick={() => void requestOtp()}
          >
            {timerKey > 0 && timer.running
              ? `ارسال مجدد کد (${timer.formatted})`
              : "ارسال مجدد کد"}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}
