"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { AppLogo } from "@workspace/ui/components/app-logo"
import { toastManager } from "@workspace/ui/components/toast"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { sanitizeBackUrl, clearAuthCookies } from "@/lib/auth"
import { broadcastAuthEvent } from "@/lib/auth-channel"
import { useAuthStore } from "@/lib/stores/auth.store"
import { authService } from "@/services/auth.service"

import { MfaStep } from "./_components/mfa-step"
import { OtpStep } from "./_components/otp-step"
import { PasswordStep } from "./_components/password-step"
import { PhoneStep } from "./_components/phone-step"

type Flow = "phone" | "otp" | "password" | "mfa"

/**
 * The admin login state machine (identical to the reference implementation):
 *
 *   phone → check → password (has password) | otp (code sent inline)
 *   password → mfa (TOTP/backup challenge) | done
 *   otp → done
 *
 * backURL resolution: ?backURL= → localStorage.backURL → "/"
 */

interface AuthMachineState {
  flow: Flow
  phone: string
  hasPassword: boolean
  otpChannel: "SMS" | "TELEGRAM"
  otpSendAt: number
  error: string | null
}

type AuthMachineAction =
  | { type: "RESET" }
  | { type: "SET_ERROR"; error: string | null }
  | {
      type: "CHECKED"
      phone: string
      section: string
      otpChannel?: "SMS" | "TELEGRAM"
    }
  | { type: "OTP_SWITCHED"; channel?: "SMS" | "TELEGRAM" }
  | { type: "MFA_REQUIRED" }
  | { type: "BACK_TO_PASSWORD" }

/** One reducer for the whole login machine - every step transition is an action. */
function authMachineReducer(
  state: AuthMachineState,
  action: AuthMachineAction
): AuthMachineState {
  switch (action.type) {
    case "RESET":
      return {
        ...state,
        flow: "phone",
        hasPassword: false,
        otpChannel: "SMS",
        error: null,
      }
    case "SET_ERROR":
      return { ...state, error: action.error }
    case "CHECKED":
      return action.section === "password"
        ? {
            ...state,
            phone: action.phone,
            hasPassword: true,
            flow: "password",
            error: null,
          }
        : {
            ...state,
            phone: action.phone,
            hasPassword: false,
            otpChannel: action.otpChannel ?? "SMS",
            otpSendAt: Date.now(),
            flow: "otp",
            error: null,
          }
    case "OTP_SWITCHED":
      return {
        ...state,
        otpChannel: action.channel ?? "SMS",
        otpSendAt: Date.now(),
        flow: "otp",
        error: null,
      }
    case "MFA_REQUIRED":
      return { ...state, flow: "mfa", error: null }
    case "BACK_TO_PASSWORD":
      return { ...state, flow: "password", error: null }
  }
}

const INITIAL_MACHINE: AuthMachineState = {
  flow: "phone",
  phone: "",
  hasPassword: false,
  otpChannel: "SMS",
  otpSendAt: 0,
  error: null,
}

export function AuthPageClient() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const setUser = useAuthStore((s) => s.setUser)
  const setAuthActionLoading = useAuthStore((s) => s.setAuthActionLoading)
  const authActionLoading = useAuthStore((s) => s.authActionLoading)
  const sessionState = useAuthStore((s) => s.sessionState)

  const [machine, dispatch] = React.useReducer(
    authMachineReducer,
    INITIAL_MACHINE
  )
  const setError = React.useCallback(
    (error: string | null) => dispatch({ type: "SET_ERROR", error }),
    []
  )

  // Resolved once per mount - never during render (purity rules).
  const backUrlRef = React.useRef<string>("/")

  React.useEffect(() => {
    const param = searchParams.get("backURL")
    if (param) {
      try {
        window.localStorage.setItem("backURL", param)
      } catch {
        // Storage may be blocked (private mode); the flow continues without it.
      }
      backUrlRef.current = sanitizeBackUrl(param) ?? "/"
      // Clean the address bar without a navigation: this is URL cosmetics,
      // not a page change, so history.replaceState is the honest tool -
      // a router.replace here flashed the login page and re-ran the effect.
      window.history.replaceState(null, "", "/auth")
      return
    }
    let stored: string | null = null
    try {
      stored = window.localStorage.getItem("backURL")
    } catch {
      // Same as above: storage failure just means no remembered back URL.
    }
    const url = sanitizeBackUrl(stored)
    if (url) backUrlRef.current = url
  }, [searchParams])

  // Restart whenever the session flips anonymous (e.g. another tab logged out).
  React.useEffect(() => {
    if (sessionState === "anonymous") dispatch({ type: "RESET" })
  }, [sessionState])

  // Already authenticated (valid cookie on arrival, or another tab just
  // logged in and the bootstrap revalidated) - the login form has nothing
  // left to do, so follow the pending destination instead of sitting here.
  React.useEffect(() => {
    if (sessionState === "authenticated") {
      // Session state only exists client-side (cookie probed via API), so
      // middleware/SSR redirect can't know it - this effect is the redirect.
      // eslint-disable-next-line react-doctor/nextjs-no-client-side-redirect -- client-only session state; there is no server-side signal to redirect on
      router.replace(backUrlRef.current)
    }
  }, [sessionState, router])

  const completeLogin = React.useCallback(async () => {
    setAuthActionLoading(true)
    try {
      const me = await authService.getAdminMe()
      setUser(
        {
          id: me.user.id,
          phone: me.user.phone,
          firstName: me.user.firstName,
          lastName: me.user.lastName,
          avatarUrl: me.user.avatarUrl ?? null,
          hasPassword: me.user.hasPassword,
        },
        me.permissions
      )
      broadcastAuthEvent({ type: "login" })
      toastManager.add({
        id: "auth-login-success",
        title: "با موفقیت وارد شدید",
        type: "success",
      })
      try {
        window.localStorage.removeItem("backURL")
      } catch {
        // Nothing to clean up if storage is blocked.
      }
      router.replace(backUrlRef.current)
    } catch {
      setError("دریافت اطلاعات حساب ناموفق بود.")
    } finally {
      setAuthActionLoading(false)
    }
  }, [router, setUser, setAuthActionLoading, setError])

  const handleChecked = React.useCallback(
    (
      resolvedPhone: string,
      result: { section: string; otpChannel?: "SMS" | "TELEGRAM" }
    ) => {
      dispatch({
        type: "CHECKED",
        phone: resolvedPhone,
        section: result.section,
        otpChannel: result.otpChannel,
      })
    },
    []
  )

  /** Switch from password to OTP: force-send a fresh code. */
  const switchToOtp = React.useCallback(async () => {
    setAuthActionLoading(true)
    setError(null)
    try {
      await authService.loginRequest(machine.phone)
      // Matches the reference flow: switching from password always delivers
      // a fresh SMS code.
      dispatch({ type: "OTP_SWITCHED", channel: "SMS" })
    } catch (err) {
      const status = (err as { status?: number }).status
      if (status === 429) setError("ارسال مجدد کد بیش از حد مجاز است.")
      else setError("ارسال کد ناموفق بود.")
    } finally {
      setAuthActionLoading(false)
    }
  }, [machine.phone, setAuthActionLoading, setError])

  return (
    <div className="bg-background-1 flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm gap-6 bg-transparent ring-0">
        <CardHeader className="items-center gap-4 text-center">
          <AppLogo className="mx-auto mb-2 size-12" />
          <CardTitle className="text-lg">ورود به پنل مدیریت</CardTitle>
          {machine.flow === "phone" && (
            <CardDescription>
              برای ادامه، شماره موبایل حساب مدیریتی خود را وارد کنید.
              <br />
              <span className="text-amber-600 dark:text-amber-400">
                در نسخه دمو، هر شماره موبایلی پذیرفته می‌شود.
              </span>
            </CardDescription>
          )}
          {machine.flow === "password" && (
            <CardDescription>
              <span className="text-amber-600 dark:text-amber-400">
                در نسخه دمو، هر رمز عبوری پذیرفته می‌شود.
              </span>
            </CardDescription>
          )}
          {machine.flow === "otp" && (
            <CardDescription>
              <span className="text-amber-600 dark:text-amber-400">
                در نسخه دمو، هر کد تاییدی پذیرفته می‌شود.
              </span>
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          {machine.flow === "phone" && (
            <PhoneStep
              error={machine.error}
              setError={setError}
              loading={authActionLoading}
              onChecked={handleChecked}
            />
          )}
          {machine.flow === "otp" && (
            <OtpStep
              phone={machine.phone}
              otpChannel={machine.otpChannel}
              otpSendAt={machine.otpSendAt}
              hasPassword={machine.hasPassword}
              error={machine.error}
              setError={setError}
              onComplete={completeLogin}
              onChangeNumber={() => {
                void clearAuthCookies().then(() => markAnonymousSafe())
                dispatch({ type: "RESET" })
              }}
              switchToOtp={switchToOtp}
              onBackToPassword={() => dispatch({ type: "BACK_TO_PASSWORD" })}
            />
          )}
          {machine.flow === "password" && (
            <PasswordStep
              phone={machine.phone}
              error={machine.error}
              setError={setError}
              onComplete={completeLogin}
              onMfaRequired={() => dispatch({ type: "MFA_REQUIRED" })}
              switchToOtp={switchToOtp}
              onBackToPhone={() => {
                void clearAuthCookies().then(() => markAnonymousSafe())
                dispatch({ type: "RESET" })
              }}
            />
          )}
          {machine.flow === "mfa" && <MfaStep onComplete={completeLogin} />}
        </CardContent>
      </Card>
    </div>
  )
}

function markAnonymousSafe() {
  useAuthStore.getState().markAnonymous()
}
