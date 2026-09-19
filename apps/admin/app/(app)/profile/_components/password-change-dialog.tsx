"use client"

// Change/set-password dialog. Pure form: state, validation, and submit live
// here; the parent card owns which profile dialog is open.
//
// Two steps when the account already has a password: first verify the
// current password (via the login endpoint - it validates credentials
// without changing anything), then collect the new one with a strength
// meter. Passwordless accounts skip straight to the new-password step.

import { Form } from "@base-ui/react/form"
import { useMemo, useState } from "react"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field"
import {
  PasswordStrengthInput,
  type PasswordRule,
} from "@workspace/ui/components/password-strength-input"
import { PasswordInput } from "@workspace/ui/components/password-input"
import {
  ResponsiveDialog,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "@workspace/ui/components/responsive-dialog"
import { toastManager } from "@workspace/ui/components/toast"
import { toFa } from "@workspace/ui/lib/format"

import { useAuthStore } from "@/lib/stores/auth.store"
import { authService } from "@/services/auth.service"
import { meService } from "@/services/me.service"

const PASSWORD_MIN = 8

/** Rules mirrored by the strength meter's default checklist. */
const NEW_PASSWORD_RULES: PasswordRule[] = [
  { label: "حداقل 8 کاراکتر", test: (value) => value.length >= PASSWORD_MIN },
  { label: "یک حرف بزرگ انگلیسی", test: (value) => /[A-Z]/.test(value) },
  { label: "یک عدد", test: (value) => /[0-9]/.test(value) },
  { label: "یک نماد", test: (value) => /[^A-Za-z0-9]/.test(value) },
]

type FormErrors = Record<string, string | string[]>

function newPasswordProblems(value: string): string | null {
  if (value.length < PASSWORD_MIN) {
    return `رمز عبور باید حداقل ${toFa(PASSWORD_MIN)} کاراکتر باشد`
  }
  const failed = NEW_PASSWORD_RULES.find((rule) => !rule.test(value))
  return failed ? `رمز عبور باید شامل ${failed.label} باشد` : null
}

export function PasswordChangeDialog({
  open,
  hasPassword,
  onOpenChange,
  onOpenReset,
  onPasswordSaved,
}: {
  open: boolean
  hasPassword: boolean
  onOpenChange: (open: boolean) => void
  onOpenReset: () => void
  onPasswordSaved: () => void
}) {
  // Step lives here; each step component owns its own local form state, so
  // no single component juggles a pile of related useStates.
  const [step, setStep] = useState<"current" | "new">(
    hasPassword ? "current" : "new"
  )

  const resetForm = () => {
    setStep(hasPassword ? "current" : "new")
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(value) => {
        onOpenChange(value)

        if (!value) {
          resetForm()
        }
      }}
    >
      <ResponsiveDialogTrigger
        render={<Button type="button" variant="outline" className="min-w-24" />}
      >
        {hasPassword ? "تغییر رمز" : "ثبت رمز"}
      </ResponsiveDialogTrigger>

      <ResponsiveDialogPopup dir="rtl" className="sm:max-w-sm">
        {hasPassword && step === "current" ? (
          <CurrentPasswordStep
            onVerified={() => setStep("new")}
            onOpenReset={onOpenReset}
          />
        ) : (
          <NewPasswordStep
            hasPassword={hasPassword}
            onPasswordSaved={onPasswordSaved}
            onDone={() => onOpenChange(false)}
          />
        )}
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/** Step 1: verify the current password via the login endpoint - it validates
    credentials without changing anything. */
function CurrentPasswordStep({
  onVerified,
  onOpenReset,
}: {
  onVerified: () => void
  onOpenReset: () => void
}) {
  const user = useAuthStore((state) => state.user)
  const [currentPassword, setCurrentPassword] = useState("")
  const [verifying, setVerifying] = useState(false)
  const [currentError, setCurrentError] = useState<string | null>(null)

  const handleVerify = async () => {
    if (!currentPassword) {
      setCurrentError("رمز عبور فعلی را وارد کنید")
      return
    }
    setVerifying(true)
    setCurrentError(null)
    try {
      // Validates the credentials without changing anything; MFA-enabled
      // accounts return { section: "mfa" } - reaching here at all means the
      // password itself was correct.
      await authService.loginPassword(user?.phone ?? "", currentPassword)
      onVerified()
    } catch {
      setCurrentError("رمز عبور فعلی صحیح نیست")
    } finally {
      setVerifying(false)
    }
  }

  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>تغییر رمز عبور</ResponsiveDialogTitle>

        <ResponsiveDialogDescription>
          برای ادامه، رمز عبور فعلی خود را وارد کنید.
        </ResponsiveDialogDescription>
      </ResponsiveDialogHeader>

      <Form
        className="contents"
        onFormSubmit={() => {
          void handleVerify()
        }}
      >
        <ResponsiveDialogPanel className="space-y-5">
          <Field
            name="currentPassword"
            className="gap-2"
            data-invalid={currentError ? true : undefined}
          >
            <FieldLabel>رمز عبور فعلی</FieldLabel>
            <PasswordInput
              name="currentPassword"
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value)
                if (currentError) setCurrentError(null)
              }}
              autoComplete="current-password"
              className="h-11"
            />
            {currentError ? (
              <FieldError role="alert">{currentError}</FieldError>
            ) : null}
          </Field>
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter>
          <div className="grid w-full grid-cols-2 items-center gap-2 sm:flex sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={onOpenReset}
            >
              فراموشی رمز عبور
            </Button>

            <Button
              type="submit"
              loading={verifying}
              disabled={!currentPassword}
              className="w-full sm:w-auto"
            >
              ادامه
            </Button>
          </div>
        </ResponsiveDialogFooter>
      </Form>
    </>
  )
}

/** Step 2: collect the new password with the strength meter. */
function NewPasswordStep({
  hasPassword,
  onPasswordSaved,
  onDone,
}: {
  hasPassword: boolean
  onPasswordSaved: () => void
  onDone: () => void
}) {
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [errors, setErrors] = useState<FormErrors>({})
  const [saving, setSaving] = useState(false)

  const rulesSatisfied = useMemo(
    () => NEW_PASSWORD_RULES.every((rule) => rule.test(newPassword)),
    [newPassword]
  )
  const confirmMatches =
    confirmPassword.length > 0 && confirmPassword === newPassword

  const canSubmit = useMemo(() => {
    if (saving) return false
    if (!rulesSatisfied) return false
    if (!confirmPassword) return false
    if (Object.keys(errors).length > 0) return false

    return true
  }, [saving, rulesSatisfied, confirmPassword, errors])

  const handleSubmit = async () => {
    const nextErrors: FormErrors = {}

    const newPasswordError = newPasswordProblems(newPassword)
    if (newPasswordError) {
      nextErrors.newPassword = newPasswordError
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "تکرار رمز عبور الزامی است"
    } else if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = "تکرار رمز عبور با رمز عبور جدید یکسان نیست"
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setSaving(true)

    try {
      await meService.updatePassword({
        newPassword,
        confirmNewPassword: confirmPassword,
      })

      onPasswordSaved()
      onDone()

      toastManager.add({
        title: hasPassword ? "رمز عبور بروزرسانی شد" : "رمز عبور تنظیم شد",
        description: hasPassword
          ? undefined
          : "اکنون می‌توانید با استفاده از رمز عبور جدید وارد شوید.",
        type: "success",
      })
    } catch (caughtError) {
      setErrors({
        form:
          caughtError instanceof Error
            ? caughtError.message
            : "عملیات ناموفق بود",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>
          {hasPassword ? "تغییر رمز عبور" : "ثبت رمز عبور"}
        </ResponsiveDialogTitle>

        <ResponsiveDialogDescription>
          {hasPassword
            ? "رمز جدید خود را وارد کنید."
            : "رمز عبور جدید خود را تعیین کنید."}
        </ResponsiveDialogDescription>
      </ResponsiveDialogHeader>

      <Form
        className="contents"
        onFormSubmit={() => {
          void handleSubmit()
        }}
      >
        <ResponsiveDialogPanel className="space-y-5">
          <Field
            name="newPassword"
            className="gap-2"
            data-invalid={newPassword && !rulesSatisfied ? true : undefined}
          >
            <FieldLabel>رمز عبور جدید</FieldLabel>
            <PasswordStrengthInput
              name="newPassword"
              value={newPassword}
              placeholder=""
              onValueChange={(value) => {
                setNewPassword(value)
                setErrors((prev) => {
                  const next = { ...prev }
                  delete next.newPassword
                  if (confirmPassword && value !== confirmPassword) {
                    next.confirmPassword =
                      "تکرار رمز عبور با رمز عبور جدید یکسان نیست"
                  } else {
                    delete next.confirmPassword
                  }
                  return next
                })
              }}
              rules={NEW_PASSWORD_RULES}
              autoComplete="new-password"
            />
          </Field>

          <Field
            name="confirmPassword"
            className="gap-2"
            data-invalid={errors.confirmPassword ? true : undefined}
          >
            <FieldLabel>تکرار رمز عبور جدید</FieldLabel>
            <PasswordInput
              name="confirmPassword"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value)
                setErrors((prev) => {
                  const next = { ...prev }
                  const problem = !event.target.value
                    ? null
                    : event.target.value === newPassword
                      ? null
                      : "تکرار رمز عبور با رمز عبور جدید یکسان نیست"
                  if (problem) next.confirmPassword = problem
                  else delete next.confirmPassword
                  return next
                })
              }}
              autoComplete="new-password"
              className="h-11"
            />
            {errors.confirmPassword ? (
              <FieldError>{errors.confirmPassword}</FieldError>
            ) : null}
          </Field>

          {errors.form ? <FieldError>{errors.form}</FieldError> : null}
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter>
          <Button
            type="submit"
            loading={saving}
            disabled={!canSubmit}
            className="w-full"
          >
            تغییر رمز عبور
          </Button>
        </ResponsiveDialogFooter>
      </Form>
    </>
  )
}
