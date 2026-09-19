"use client"

import * as React from "react"
import { Form } from "@base-ui/react/form"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { PasswordInput } from "@workspace/ui/components/password-input"
import { Spinner } from "@workspace/ui/components/spinner"
import { useAuthStore } from "@/lib/stores/auth.store"
import { authService } from "@/services/auth.service"

export function PasswordStep({
  phone,
  error,
  setError,
  onComplete,
  onMfaRequired,
  switchToOtp,
  onBackToPhone,
}: {
  phone: string
  error: string | null
  setError: (e: string | null) => void
  onComplete: () => Promise<void>
  onMfaRequired: () => void
  switchToOtp: () => Promise<void>
  onBackToPhone: () => void
}) {
  const setAuthActionLoading = useAuthStore((s) => s.setAuthActionLoading)
  const authActionLoading = useAuthStore((s) => s.authActionLoading)
  const [password, setPassword] = React.useState("")
  const [localError, setLocalError] = React.useState<string | null>(null)
  // Single error surface like the phone step: server error wins over the
  // local one, both in one fixed slot so the form never shifts.
  const fieldError = error ?? localError

  const submit = async () => {
    if (password.length < 1) {
      setLocalError("رمز عبور الزامی است.")
      return
    }
    setLocalError(null)
    setError(null)
    setAuthActionLoading(true)
    try {
      const result = await authService.loginPassword(phone, password)
      if (result.section === "mfa") {
        onMfaRequired()
        return
      }
      await onComplete()
    } catch (err) {
      const status = (err as { status?: number }).status
      if (status === 401) setError("رمز عبور نادرست است.")
      else if (status === 423) setError("حساب موقتاً قفل شده است.")
      else setError("ورود ناموفق بود.")
    } finally {
      setAuthActionLoading(false)
    }
  }

  return (
    <Form onFormSubmit={() => submit()} className="grid gap-4">
      {/* Hidden username input carries the phone for password managers. */}
      <input
        type="text"
        name="username"
        autoComplete="username"
        value={phone}
        hidden
        readOnly
      />
      <Field data-invalid={fieldError ? true : undefined}>
        <FieldLabel htmlFor="password">رمز عبور</FieldLabel>
        <div dir="ltr">
          <PasswordInput
            id="password"
            autoComplete="current-password"
            size="lg"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />
        </div>
        <div className="h-5">
          {fieldError ? (
            <p className="text-sm text-destructive" role="alert">
              {fieldError}
            </p>
          ) : null}
        </div>
      </Field>
      <Button
        type="submit"
        size="lg"
        variant="secondary"
        disabled={authActionLoading}
      >
        {authActionLoading ? <Spinner /> : "ورود"}
      </Button>
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="w-full"
          onClick={() => void switchToOtp()}
        >
          ورود با کد تایید
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="w-full"
          onClick={onBackToPhone}
        >
          بازگشت
        </Button>
      </div>
    </Form>
  )
}
