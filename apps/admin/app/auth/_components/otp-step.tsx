"use client"

import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { OTPInput } from "@workspace/ui/components/otp-input"
import { OTP_LENGTH } from "@/constants"
import { useCountdownTimer } from "@workspace/ui/hooks/use-countdown-timer"
import { useAuthStore } from "@/lib/stores/auth.store"
import { authService } from "@/services/auth.service"

export function OtpStep({
  phone,
  otpChannel,
  otpSendAt,
  hasPassword,
  error,
  setError,
  onComplete,
  onChangeNumber,
  onBackToPassword,
}: {
  phone: string
  otpChannel: "SMS" | "TELEGRAM"
  otpSendAt: number
  hasPassword: boolean
  error: string | null
  setError: (e: string | null) => void
  onComplete: () => Promise<void>
  onChangeNumber: () => void
  switchToOtp: () => Promise<void>
  onBackToPassword?: () => void
}) {
  const setAuthActionLoading = useAuthStore((s) => s.setAuthActionLoading)
  const authActionLoading = useAuthStore((s) => s.authActionLoading)

  const [code, setCode] = React.useState("")
  // The effective channel derives from the prop; state only holds the user's
  // override (e.g. "force SMS"). Copying the prop into useState goes stale
  // when the parent re-requests the code with a different channel.
  const [channelOverride, setChannelOverride] = React.useState<
    "SMS" | "TELEGRAM" | null
  >(null)
  const channel = channelOverride ?? otpChannel
  const [attempt, setAttempt] = React.useState(0)
  const [localError, setLocalError] = React.useState<string | null>(null)
  const lastSubmittedRef = React.useRef<string | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const countdown = useCountdownTimer(120, `${otpSendAt}:${attempt}:${channel}`)

  const submitCode = React.useCallback(
    async (submitted: string) => {
      if (authActionLoading) return
      if (lastSubmittedRef.current === submitted) return
      lastSubmittedRef.current = submitted

      setAuthActionLoading(true)
      setLocalError(null)
      setError(null)
      try {
        await authService.loginOtpVerify(phone, submitted)
        await onComplete()
      } catch (err) {
        lastSubmittedRef.current = null
        setCode("")
        const status = (err as { status?: number }).status
        if (status === 401) setLocalError("کد تایید نامعتبر یا منقضی شده است.")
        else setLocalError("بررسی کد ناموفق بود.")

        requestAnimationFrame(() =>
          requestAnimationFrame(() => inputRef.current?.focus())
        )
      } finally {
        setAuthActionLoading(false)
      }
    },
    [phone, onComplete, setAuthActionLoading, setError, authActionLoading]
  )

  const resend = async (forceSms = false) => {
    if (countdown.running && !forceSms) return
    setAuthActionLoading(true)
    setLocalError(null)
    try {
      const result = await authService.loginRequest(
        phone,
        forceSms ? "SMS" : undefined
      )
      // Only record an override when the response (or the forced request)
      // actually changes the channel - otherwise keep following the prop.
      const nextChannel = result.channel ?? (forceSms ? "SMS" : null)
      if (nextChannel) setChannelOverride(nextChannel)
      setCode("")
      lastSubmittedRef.current = null
      // Restart the cooldown.
      setAttempt((a) => a + 1)
    } catch (err) {
      const status = (err as { status?: number }).status
      if (status === 429) setLocalError("ارسال مجدد کد بیش از حد مجاز است.")
      else setLocalError("ارسال کد ناموفق بود.")
    } finally {
      setAuthActionLoading(false)
    }
  }

  return (
    <div className="grid gap-5">
      <p className="text-center text-sm text-muted-foreground">
        کد تایید {OTP_LENGTH} رقمی{" "}
        {channel === "TELEGRAM" ? "در تلگرام" : "پیامک‌شده به"}{" "}
        <span dir="ltr" className="font-mono">
          {phone}
        </span>{" "}
        ارسال شد.
      </p>

      <div dir="ltr" className="flex justify-center">
        <OTPInput
          length={OTP_LENGTH}
          variant="numeric"
          value={code}
          disabled={authActionLoading}
          onValueChange={(v) => {
            setCode(v)
            if (v.length === OTP_LENGTH) void submitCode(v)
          }}
          inputRef={inputRef}
          inputClassName="size-12"
        />
      </div>
      <div aria-live="polite" className="h-5">
        {(localError || error) && (
          <p className="text-center text-sm text-destructive" role="alert">
            {localError ?? error}
          </p>
        )}
      </div>

      {/* Auto-submit on complete only - no submit button: a wrong code
          clears the boxes and refocuses the first one (see submitCode). */}
      <div className="flex flex-col items-center gap-2 text-sm">
        {countdown.running ? (
          <p className="text-muted-foreground">
            ارسال دوباره کد ({countdown.formatted})
          </p>
        ) : (
          <Button
            variant="ghost"
            size="lg"
            className="w-full"
            onClick={() => void resend()}
          >
            ارسال دوباره کد
          </Button>
        )}
        <div className="grid w-full grid-cols-2 gap-2">
          {hasPassword ? (
            <Button variant="ghost" size="lg" onClick={onBackToPassword}>
              ورود با رمز عبور
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="lg"
            className={hasPassword ? undefined : "col-span-2"}
            onClick={onChangeNumber}
          >
            بازگشت
          </Button>
        </div>
        {channel === "TELEGRAM" && countdown.running ? (
          <button
            type="button"
            disabled={authActionLoading}
            className="text-xs text-muted-foreground underline underline-offset-4 disabled:opacity-50"
            onClick={() => void resend(true)}
          >
            دریافت کد با پیامک
          </button>
        ) : null}
      </div>
    </div>
  )
}
