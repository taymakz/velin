"use client"

import * as React from "react"
import { KeyRound, Trash2 } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { OTPInput } from "@workspace/ui/components/otp-input"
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
  ResponsiveAlertDialogTrigger,
} from "@workspace/ui/components/responsive-alert-dialog"
import { Spinner } from "@workspace/ui/components/spinner"
import { toastManager } from "@workspace/ui/components/toast"
import { useCountdownTimer } from "@workspace/ui/hooks/use-countdown-timer"

import { OTP_LENGTH } from "@/constants"
import { useAuthStore } from "@/lib/stores/auth.store"
import { meService } from "@/services/me.service"

import { SectionCard, SectionRow } from "@/components/section"

const DEFAULT_RESEND_SECONDS = 120

function formatSecondsToMMSS(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, "0")}`
}

export function DangerZoneCard() {
  const user = useAuthStore((state) => state.user)
  const markAnonymous = useAuthStore((state) => state.markAnonymous)

  const [open, setOpen] = React.useState(false)
  const [step, setStep] = React.useState<"confirm" | "otp">("confirm")
  const [otp, setOtp] = React.useState("")
  const [otpError, setOtpError] = React.useState<string | null>(null)
  const [sendingCode, setSendingCode] = React.useState(false)
  const [verifying, setVerifying] = React.useState(false)

  const otpInputRef = React.useRef<HTMLInputElement | null>(null)
  const lastSubmittedOtpRef = React.useRef<string | null>(null)

  const {
    reset: resetTimer,
    secondsLeft,
    start: startTimer,
  } = useCountdownTimer()

  const busy = sendingCode || verifying
  const canResendCode = !busy && secondsLeft <= 0

  const focusOtp = React.useCallback(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        otpInputRef.current?.focus()
      })
    })
  }, [])

  const sendDeletionCode = React.useCallback(async () => {
    setSendingCode(true)
    setOtpError(null)
    try {
      await meService.requestAccountDeletion()
      startTimer(DEFAULT_RESEND_SECONDS)
      lastSubmittedOtpRef.current = null
    } catch (error) {
      setOtpError(
        error instanceof Error ? error.message : "ارسال کد ناموفق بود"
      )
    } finally {
      setSendingCode(false)
    }
  }, [startTimer])

  // Confirming moves to the OTP step inside the same dialog and sends the
  // code - the content cross-fades instead of closing and reopening.
  const handleConfirmDelete = React.useCallback(() => {
    setOtp("")
    setOtpError(null)
    setStep("otp")
    focusOtp()
    void sendDeletionCode()
  }, [focusOtp, sendDeletionCode])

  const handleVerifyOtp = React.useCallback(
    async (code: string) => {
      if (code.length !== OTP_LENGTH) {
        setOtpError(`کد تایید باید ${OTP_LENGTH} رقم باشد`)
        focusOtp()
        return
      }

      if (lastSubmittedOtpRef.current === code) return
      lastSubmittedOtpRef.current = code
      setVerifying(true)
      setOtpError(null)

      try {
        await meService.verifyAccountDeletion({ code })
        toastManager.add({
          title: "حساب شما برای همیشه حذف شد",
          type: "success",
        })
        // AuthGate bounces anonymous sessions to /auth.
        markAnonymous()
      } catch (error) {
        setOtpError(
          error instanceof Error ? error.message : "کد تایید نامعتبر است"
        )
        lastSubmittedOtpRef.current = null
        setOtp("")
        focusOtp()
      } finally {
        setVerifying(false)
      }
    },
    [focusOtp, markAnonymous]
  )

  const handleOtpChange = (value: string) => {
    setOtp(value)
    setOtpError(null)

    if (value.length < OTP_LENGTH) {
      lastSubmittedOtpRef.current = null
    }
  }

  return (
    <SectionCard>
      <SectionRow
        label="حذف حساب"
        description="حساب و همه داده‌های مرتبط با آن برای همیشه حذف می‌شود. این اقدام قابل بازگشت نیست."
      >
        <ResponsiveAlertDialog
          open={open}
          onOpenChange={(nextOpen) => {
            setOpen(nextOpen)
            if (nextOpen) {
              resetTimer()
              lastSubmittedOtpRef.current = null
            } else {
              setOtp("")
              setOtpError(null)
              setStep("confirm")
            }
          }}
        >
          <ResponsiveAlertDialogTrigger
            nativeButton
            render={
              <Button variant="destructive" type="button" className="w-fit">
                حذف حساب
              </Button>
            }
          />
          <ResponsiveAlertDialogContent>
            {step === "confirm" ? (
              <>
                <ResponsiveAlertDialogHeader>
                  <ResponsiveAlertDialogMedia>
                    <Trash2 className="size-6 text-destructive" />
                  </ResponsiveAlertDialogMedia>
                  <ResponsiveAlertDialogTitle>
                    حذف حساب؟
                  </ResponsiveAlertDialogTitle>
                  <ResponsiveAlertDialogDescription>
                    این اقدام غیرقابل بازگشت است. همه داده‌های حساب شما برای
                    همیشه حذف می‌شود.
                  </ResponsiveAlertDialogDescription>
                </ResponsiveAlertDialogHeader>
                <ResponsiveAlertDialogFooter>
                  <ResponsiveAlertDialogCancel variant="ghost">
                    انصراف
                  </ResponsiveAlertDialogCancel>
                  <ResponsiveAlertDialogAction
                    variant="destructive"
                    onClick={handleConfirmDelete}
                  >
                    حذف حساب
                  </ResponsiveAlertDialogAction>
                </ResponsiveAlertDialogFooter>
              </>
            ) : (
              <>
                <ResponsiveAlertDialogHeader>
                  <ResponsiveAlertDialogMedia>
                    <KeyRound className="size-6 text-destructive" />
                  </ResponsiveAlertDialogMedia>
                  <ResponsiveAlertDialogTitle>
                    تایید حذف حساب
                  </ResponsiveAlertDialogTitle>
                  <ResponsiveAlertDialogDescription>
                    کد تایید به شماره موبایل{" "}
                    <span dir="ltr" className="font-mono">
                      {user?.phone}
                    </span>{" "}
                    ارسال شد. پس از تایید، حساب شما برای همیشه حذف می‌شود.
                  </ResponsiveAlertDialogDescription>
                </ResponsiveAlertDialogHeader>

                <div className="space-y-4 px-4">
                  <div className="flex justify-center" dir="ltr">
                    <OTPInput
                      length={OTP_LENGTH}
                      value={otp}
                      onValueChange={handleOtpChange}
                      disabled={busy}
                      inputRef={otpInputRef}
                      inputClassName="size-12"
                    />
                  </div>

                  <p className="min-h-5 text-center text-xs text-destructive">
                    {otpError ?? ""}
                  </p>

                  <div className="flex justify-center">
                    <Button
                      leadingIcon={sendingCode ? Spinner : undefined}
                      variant="link"
                      type="button"
                      disabled={!canResendCode}
                      onClick={() => void sendDeletionCode()}
                      className="h-auto p-0 text-xs tabular-nums"
                    >
                      {canResendCode
                        ? "ارسال مجدد کد"
                        : `ارسال مجدد در ${formatSecondsToMMSS(secondsLeft)}`}
                    </Button>
                  </div>
                </div>

                <ResponsiveAlertDialogFooter>
                  <Button
                    variant="ghost"
                    type="button"
                    onClick={() => setOpen(false)}
                  >
                    انصراف
                  </Button>

                  <Button
                    leadingIcon={verifying ? Spinner : undefined}
                    variant="destructive"
                    type="button"
                    disabled={busy || otp.length !== OTP_LENGTH}
                    onClick={() => void handleVerifyOtp(otp)}
                  >
                    تایید
                  </Button>
                </ResponsiveAlertDialogFooter>
              </>
            )}
          </ResponsiveAlertDialogContent>
        </ResponsiveAlertDialog>
      </SectionRow>
    </SectionCard>
  )
}
