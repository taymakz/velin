"use client"

import { Form } from "@base-ui/react/form"
import { useCallback, useEffect, useMemo, useReducer, useRef } from "react"
import { Pen } from "reicon-react"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field"
import { MobileNumberInput } from "@workspace/ui/components/mobile-number-input"
import { OTPInput } from "@workspace/ui/components/otp-input"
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
import { Spinner } from "@workspace/ui/components/spinner"
import { toastManager } from "@workspace/ui/components/toast"
import {
  isValidIranPhone,
  normalizeIranPhone,
} from "@workspace/ui/lib/iranian-mobile"

import { useCountdownTimer } from "@workspace/ui/hooks/use-countdown-timer"
import { OTP_LENGTH } from "@/constants"
import { useAuthStore } from "@/lib/stores/auth.store"
import { meService } from "@/services/me.service"

const DEFAULT_RESEND_SECONDS = 120

type Step = "phone" | "otp"

function formatSecondsToMMSS(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, "0")}`
}

// One machine for the whole phone-change flow: which step we're on, both
// fields, their errors, and the in-flight flags. Transitions are listed below
// so every state change has a single named home.
type State = {
  open: boolean
  step: Step
  phone: string
  phoneError: string | null
  otp: string
  otpError: string | null
  sendingCode: boolean
  submittingOtp: boolean
}

type Action =
  | { type: "OPEN" }
  | { type: "CLOSE" }
  | { type: "SET_PHONE"; value: string }
  | { type: "PHONE_INVALID"; message: string }
  | { type: "REQUEST_START" }
  | { type: "REQUEST_OK" }
  | { type: "REQUEST_FAIL"; message: string; onOtpStep: boolean }
  | { type: "SET_OTP"; value: string }
  | { type: "VERIFY_START" }
  | { type: "VERIFY_FAIL"; message: string }
  | { type: "BACK_TO_PHONE" }

const initialState: State = {
  open: false,
  step: "phone",
  phone: "",
  phoneError: null,
  otp: "",
  otpError: null,
  sendingCode: false,
  submittingOtp: false,
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "OPEN":
      // Each open starts from a clean slate (fields and errors; the timer
      // and dedupe ref are reset by the caller).
      return { ...initialState, open: true }
    case "CLOSE":
      return { ...state, open: false }
    case "SET_PHONE": {
      const value = action.value
      const phoneError = !value.trim()
        ? "شماره موبایل را وارد کنید"
        : !isValidIranPhone(value)
          ? "شماره موبایل معتبر نیست."
          : null
      return { ...state, phone: value, phoneError }
    }
    case "PHONE_INVALID":
      return { ...state, phoneError: action.message }
    case "REQUEST_START":
      return { ...state, sendingCode: true, otpError: null }
    case "REQUEST_OK":
      return {
        ...state,
        sendingCode: false,
        step: "otp",
        otp: "",
        otpError: null,
      }
    case "REQUEST_FAIL":
      return action.onOtpStep
        ? { ...state, sendingCode: false, otpError: action.message }
        : { ...state, sendingCode: false, phoneError: action.message }
    case "SET_OTP":
      return { ...state, otp: action.value, otpError: null }
    case "VERIFY_START":
      return { ...state, submittingOtp: true, otpError: null }
    case "VERIFY_FAIL":
      return {
        ...state,
        submittingOtp: false,
        otpError: action.message,
        otp: "",
      }
    case "BACK_TO_PHONE":
      return { ...state, step: "phone" }
  }
}

export function PhoneChangeDialog() {
  const user = useAuthStore((state) => state.user)
  const patchUser = useAuthStore((state) => state.patchUser)

  const [state, dispatch] = useReducer(reducer, initialState)
  const {
    open,
    step,
    phone,
    phoneError,
    otp,
    otpError,
    sendingCode,
    submittingOtp,
  } = state

  const otpInputRef = useRef<HTMLInputElement | null>(null)
  const lastSubmittedOtpRef = useRef<string | null>(null)

  const {
    reset: resetTimer,
    secondsLeft,
    start: startTimer,
  } = useCountdownTimer()

  const normalizedPhone = useMemo(
    () => (isValidIranPhone(phone) ? normalizeIranPhone(phone) : null),
    [phone]
  )

  const busy = sendingCode || submittingOtp
  const canSendCode = Boolean(normalizedPhone) && !phoneError && !busy
  const canResendCode = !busy && secondsLeft <= 0

  const focusOtp = useCallback(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        otpInputRef.current?.focus()
      })
    })
  }, [])

  useEffect(() => {
    if (step === "otp") focusOtp()
  }, [step, focusOtp])

  const requestChangeOtp = useCallback(
    async (normalized: string) => {
      dispatch({ type: "REQUEST_START" })

      try {
        await meService.requestPhoneChange({ phone: normalized })
        startTimer(DEFAULT_RESEND_SECONDS)
        lastSubmittedOtpRef.current = null
        dispatch({ type: "REQUEST_OK" })
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "ارسال کد ناموفق بود"
        dispatch({ type: "REQUEST_FAIL", message, onOtpStep: step === "otp" })
      }
    },
    [startTimer, step]
  )

  const handleRequestOtp = async () => {
    const normalized = normalizedPhone
    if (!normalized || phoneError) {
      dispatch({
        type: "PHONE_INVALID",
        message: phoneError ?? "شماره موبایل معتبر نیست",
      })
      return
    }
    dispatch({ type: "SET_PHONE", value: normalized })
    await requestChangeOtp(normalized)
  }

  const handleVerifyOtp = useCallback(
    async (code: string) => {
      if (!normalizedPhone) {
        dispatch({ type: "VERIFY_FAIL", message: "شماره موبایل معتبر نیست" })
        focusOtp()
        return
      }

      if (code.length !== OTP_LENGTH) {
        dispatch({
          type: "VERIFY_FAIL",
          message: `کد تایید باید ${OTP_LENGTH} رقم باشد`,
        })
        focusOtp()
        return
      }

      if (lastSubmittedOtpRef.current === code) return

      lastSubmittedOtpRef.current = code
      dispatch({ type: "VERIFY_START" })

      try {
        const { user: updated } = await meService.verifyPhoneChange({
          code,
        })
        patchUser({ phone: updated.phone })

        toastManager.add({
          title: "شماره موبایل بروزرسانی شد",
          type: "success",
        })

        dispatch({ type: "CLOSE" })
      } catch (error) {
        dispatch({
          type: "VERIFY_FAIL",
          message:
            error instanceof Error ? error.message : "کد تایید نامعتبر است",
        })
        lastSubmittedOtpRef.current = null
        focusOtp()
      }
    },
    [normalizedPhone, patchUser, focusOtp]
  )

  const handleOtpChange = (value: string) => {
    dispatch({ type: "SET_OTP", value })

    if (value.length < OTP_LENGTH) {
      lastSubmittedOtpRef.current = null
      return
    }

    // Auto-submit once the last digit lands.
    void handleVerifyOtp(value)
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(nextOpen) => {
        dispatch({ type: nextOpen ? "OPEN" : "CLOSE" })
        if (nextOpen) {
          resetTimer()
          lastSubmittedOtpRef.current = null
        }
      }}
    >
      <ResponsiveDialogTrigger
        render={
          <button
            type="button"
            aria-label="تغییر شماره موبایل"
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted/60 text-muted-foreground shadow-[0_0_0_1px_lch(100_0_0/0.095),0_0.5px_1px_1px_lch(0_0_0/0.12)] transition-colors hover:bg-muted hover:text-foreground"
          >
            <Pen size={14} />
          </button>
        }
      />

      <ResponsiveDialogPopup className="lg:max-w-sm">
        <ResponsiveDialogHeader className="pe-12 text-right">
          <ResponsiveDialogTitle>تغییر شماره موبایل</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>

        {step === "phone" ? (
          <Form
            onFormSubmit={() => {
              void handleRequestOtp()
            }}
          >
            <ResponsiveDialogPanel className="space-y-4 px-4">
              <Field name="phone">
                <FieldLabel>شماره موبایل جدید</FieldLabel>

                <MobileNumberInput
                  size="lg"
                  value={phone}
                  onValueChange={(value) =>
                    dispatch({ type: "SET_PHONE", value })
                  }
                  invalid={Boolean(phoneError)}
                />

                <div className="min-h-5">
                  {phoneError ? <FieldError>{phoneError}</FieldError> : null}
                </div>
              </Field>
            </ResponsiveDialogPanel>

            <ResponsiveDialogFooter className="grid grid-cols-1 gap-2 px-4 sm:grid-cols-2">
              <Button
                leadingIcon={sendingCode ? Spinner : undefined}
                type="submit"
                variant="secondary"
                className="w-full sm:col-start-2 sm:w-fit sm:justify-self-end"
                disabled={!canSendCode}
              >
                ارسال کد تایید
              </Button>
            </ResponsiveDialogFooter>
          </Form>
        ) : (
          <>
            <ResponsiveDialogPanel className="space-y-4 px-4">
              <div className="flex justify-center" dir="ltr">
                <OTPInput
                  length={OTP_LENGTH}
                  value={otp}
                  onValueChange={handleOtpChange}
                  disabled={submittingOtp}
                  inputRef={otpInputRef}
                  inputClassName="size-12"
                />
              </div>

              <p className="min-h-5 text-center text-xs text-destructive">
                {otpError ?? ""}
              </p>
            </ResponsiveDialogPanel>

            <ResponsiveDialogFooter className="grid grid-cols-1 gap-2 px-4 sm:grid-cols-2">
              <Button
                variant="outline"
                disabled={!canResendCode}
                onClick={() => void requestChangeOtp(normalizedPhone ?? "")}
              >
                {canResendCode
                  ? "ارسال مجدد کد"
                  : `ارسال مجدد در ${formatSecondsToMMSS(secondsLeft)}`}
              </Button>

              <Button
                variant="outline"
                onClick={() => dispatch({ type: "BACK_TO_PHONE" })}
              >
                تغییر شماره
              </Button>
            </ResponsiveDialogFooter>
          </>
        )}
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}
