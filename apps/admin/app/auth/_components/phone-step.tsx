"use client"

import * as React from "react"
import { Form } from "@base-ui/react/form"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field"
import { MobileNumberInput } from "@workspace/ui/components/mobile-number-input"
import { Spinner } from "@workspace/ui/components/spinner"
import { isValidIranPhone } from "@workspace/ui/lib/iranian-mobile"
import { authService } from "@/services/auth.service"

export function PhoneStep({
  error,
  setError,
  loading,
  onChecked,
}: {
  /** Server-side error banner (shared across steps). */
  error: string | null
  setError: (e: string | null) => void
  loading: boolean
  onChecked: (
    phone: string,
    result: { section: string; otpChannel?: "SMS" | "TELEGRAM" }
  ) => void
}) {
  const [phone, setPhone] = React.useState("")
  // Local busy flag: the shared authActionLoading belongs to the later
  // steps, so the check request tracks its own flight (spinner + no
  // double-submit while the eligibility call is in flight).
  const [checking, setChecking] = React.useState(false)
  const busy = loading || checking

  // The component hands back the canonical 09XXXXXXXXX value (normalized
  // as you type/paste), so validity is a single check. The error shows as
  // soon as anything is typed, and the button stays disabled until valid.
  const valid = isValidIranPhone(phone)
  const showLiveError = phone.length > 0 && !valid
  // Single error surface: a server error (unknown number, rate limit) wins
  // over the live format error - both render in the same fixed FieldError
  // slot, so label + border + message always agree.
  const fieldError =
    error ?? (showLiveError ? "شماره موبایل معتبر نیست." : null)

  const submit = async () => {
    if (checking || !valid) return
    setError(null)
    setChecking(true)
    try {
      const result = await authService.loginCheck(phone)
      if (
        (result as { error?: string }).error === "otp_resend_limit_exceeded"
      ) {
        setError("ارسال کد بیش از حد مجاز است. بعداً تلاش کنید.")
        return
      }
      onChecked(phone, result)
    } catch (err) {
      const status = (err as { status?: number }).status
      if (status === 401 || status === 403) {
        setError("حساب مدیریتی معتبری با این شماره یافت نشد.")
      } else if (status === 429) {
        setError("درخواست‌های بیش از حد مجاز است. کمی بعد تلاش کنید.")
      } else {
        setError("بررسی شماره ناموفق بود.")
      }
    } finally {
      setChecking(false)
    }
  }

  return (
    // Base UI Form carries the error (keyed by Field name) so FieldError
    // renders it through the form's own validity system - no local error
    // state. onFormSubmit is the Base UI 1.8+ submit hook: preventDefault is
    // handled internally, and with no validators registered nothing blocks
    // submission. The fixed h-5 slot still holds the space because FieldError
    // unmounts whenever the field is valid.
    <Form
      errors={fieldError ? { phone: fieldError } : {}}
      onFormSubmit={() => submit()}
      className="grid gap-4"
    >
      <Field name="phone" data-invalid={fieldError ? true : undefined}>
        <FieldLabel htmlFor="phone">شماره موبایل</FieldLabel>
        <MobileNumberInput
          id="phone"
          size="lg"
          value={phone}
          onValueChange={(v) => {
            setPhone(v)
            // Stale server errors (unknown number, rate limit) belong to the
            // previous value - drop them as soon as the user types again.
            if (error) setError(null)
          }}
          invalid={Boolean(fieldError)}
          autoFocus
        />
        <div className="h-5">
          <FieldError role="alert" />
        </div>
      </Field>
      <Button
        type="submit"
        size="lg"
        variant="secondary"
        disabled={busy || !valid}
      >
        {busy ? <Spinner /> : "ادامه"}
      </Button>
    </Form>
  )
}
