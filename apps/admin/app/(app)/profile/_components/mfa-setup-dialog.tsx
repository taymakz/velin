"use client"

import * as React from "react"
import { CheckCircle2Icon, ShieldCheckIcon } from "lucide-react"

import AppLogo from "@workspace/ui/components/app-logo"
import { Button } from "@workspace/ui/components/button"
import { CopyButton } from "@workspace/ui/components/copy-button"
import { OTPInput } from "@workspace/ui/components/otp-input"
import { QrCode, QrCodeSkeleton } from "@workspace/ui/components/qr-code"
import {
  ResponsiveDialog,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"

import { TOTP_LENGTH } from "@/constants"

export type MfaSetupData = {
  secret: string
  otpAuthUrl: string
}

type Step = "setup" | "success"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void

  loadingSetup: boolean
  enablingMfa: boolean

  setupData: MfaSetupData | null

  setupCode: string
  setupError?: string | null

  onRequestSetup: () => void
  /** Verifies the code; resolves with the one-time backup codes or throws. */
  onConfirm: () => Promise<string[]>
  onCancel: () => void
  onChangeCode: (value: string) => void
}

export function MfaSetupDialog({
  open,
  onOpenChange,

  loadingSetup,
  enablingMfa,

  setupData,

  setupCode,
  setupError,

  onRequestSetup,
  onConfirm,
  onCancel,
  onChangeCode,
}: Props) {
  const [step, setStep] = React.useState<Step>("setup")
  const [backupCodes, setBackupCodes] = React.useState<string[]>([])
  const [verifyError, setVerifyError] = React.useState<string | null>(null)

  const otpInputRef = React.useRef<HTMLInputElement | null>(null)
  const lastSubmittedRef = React.useRef<string | null>(null)

  React.useEffect(() => {
    if (!open || step !== "setup" || !setupData || loadingSetup) return

    requestAnimationFrame(() => {
      otpInputRef.current?.focus()
    })
  }, [open, step, setupData, loadingSetup])

  /** Rejects on a wrong code; the parent resets `enablingMfa` in `finally`. */
  const submitVerification = React.useCallback(async () => {
    if (!setupData || setupCode.length !== TOTP_LENGTH) return
    if (lastSubmittedRef.current === setupCode) return

    lastSubmittedRef.current = setupCode

    try {
      const codes = await onConfirm()

      setBackupCodes(codes)
      setStep("success")
    } catch (error) {
      onChangeCode("")
      lastSubmittedRef.current = null
      setVerifyError("کد تأیید نامعتبر است. لطفاً دوباره تلاش کنید.")
      setTimeout(() => otpInputRef.current?.focus(), 150)
      throw error
    }
  }, [setupData, setupCode, onConfirm, onChangeCode])

  const handleCodeChange = (value: string) => {
    onChangeCode(value)
    setVerifyError(null)
  }

  const handleOpenChange = (next: boolean) => {
    onOpenChange(next)

    if (next) {
      onRequestSetup()
    } else {
      setStep("setup")
      setBackupCodes([])
    }
  }

  const handleClose = () => {
    onCancel()
    onOpenChange(false)
  }

  const handleDownloadBackupCodes = () => {
    if (!backupCodes.length) return

    const content = [
      "Backup Codes",
      "============",
      "",
      "این کدها را در جای امن نگه دارید.",
      "هر کد فقط یک بار قابل استفاده است.",
      "",
      ...backupCodes,
      "",
      `Generated: ${new Date().toLocaleString("fa-IR")}`,
    ].join("\n")

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")

    link.href = url
    link.download = "mfa-backup-codes.txt"

    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      <ResponsiveDialogPopup className="w-full overflow-hidden rounded-xl lg:max-w-lg">
        <ResponsiveDialogPanel className="p-0">
          {step === "setup" ? (
            <>
              <div className="px-5 pt-6 pb-5">
                {/* Header - centered icon + title */}
                <div className="flex flex-col items-center gap-2 text-center">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-success/15 text-success">
                    <ShieldCheckIcon className="size-5" />
                  </div>
                  <ResponsiveDialogTitle className="text-base font-semibold">
                    راه‌اندازی اپ تأییدکننده
                  </ResponsiveDialogTitle>
                </div>

                {/* Secret row keeps its height while loading so nothing
                    shifts when setupData arrives. */}
                <div
                  className="mt-4 flex h-6 items-center justify-center gap-2"
                  dir="ltr"
                >
                  {setupData ? (
                    <>
                      <code className="truncate font-mono text-xs">
                        {setupData.secret}
                      </code>
                      <CopyButton
                        text={setupData.secret}
                        variant="ghost"
                        size="icon-sm"
                      />
                    </>
                  ) : null}
                </div>

                {/* Explicit colors: pure white surface, black dots and logo -
                    identical in both themes regardless of CSS vars. */}
                <div className="mx-auto mt-3 size-60 rounded-lg bg-white p-2 [&_svg]:h-auto [&_svg]:w-full">
                  {loadingSetup || !setupData ? (
                    <QrCodeSkeleton
                      size={160}
                      className="bg-white text-black/5"
                    />
                  ) : (
                    <QrCode
                      value={setupData.otpAuthUrl}
                      size={160}
                      fgColor="#000000"
                      bgColor="#ffffff"
                      errorCorrectionLevel="H"
                      logo={<AppLogo className="size-[22px] text-black" />}
                    />
                  )}
                </div>

                {/* OTP */}
                <div className="mt-5 flex justify-center" dir="ltr">
                  <OTPInput
                    length={TOTP_LENGTH}
                    value={setupCode}
                    onValueChange={handleCodeChange}
                    size="default"
                    className="w-fit gap-2"
                    disabled={!setupData || enablingMfa}
                    inputRef={otpInputRef}
                    inputClassName="size-10 border-border/60 font-mono focus:border-foreground/60"
                  />
                </div>

                {(verifyError ?? setupError) ? (
                  <p className="mt-2 text-center text-sm text-destructive">
                    {verifyError ?? setupError}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center border-t border-border/60 bg-muted/20 px-5 py-3">
                <Button
                  className="w-full"
                  disabled={!setupData || setupCode.length !== TOTP_LENGTH}
                  loading={enablingMfa}
                  onClick={() => void submitVerification()}
                >
                  فعال‌سازی اپ تأییدکننده
                </Button>
              </div>
            </>
          ) : (
            /* Success Step */
            <>
              <div className="px-5 py-8 text-center">
                <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-success/10 text-success">
                  <CheckCircle2Icon className="size-8" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">
                  ورود دومرحله‌ای فعال شد
                </h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  حساب شما اکنون با احراز هویت دومرحله‌ای محافظت می‌شود.
                </p>
              </div>

              <div className="border-t border-border/60 bg-muted/20 px-5 py-4">
                <div
                  className="mb-2 flex items-center justify-between"
                  dir="rtl"
                >
                  <div className="font-mono text-xss tracking-[0.25em] text-muted-foreground uppercase">
                    کدهای بازیابی
                  </div>
                  <div className="flex gap-2">
                    <CopyButton
                      text={backupCodes.join("\n")}
                      variant="ghost"
                      size="icon-sm"
                    />
                    <button
                      type="button"
                      onClick={handleDownloadBackupCodes}
                      className="font-mono text-xss tracking-[0.25em] text-muted-foreground uppercase hover:text-foreground"
                    >
                      دانلود
                    </button>
                  </div>
                </div>
                <div
                  className="bg-background-1 grid grid-cols-1 gap-1.5 rounded-md border border-border/60 p-3"
                  dir="ltr"
                >
                  {backupCodes.map((code) => (
                    <code
                      key={code}
                      className="rounded bg-muted/60 px-1.5 py-1 text-center font-mono text-xss select-all"
                    >
                      {code}
                    </code>
                  ))}
                </div>
                <p
                  className="mt-2 text-center text-xs text-muted-foreground"
                  dir="rtl"
                >
                  این کدها را در جای امن ذخیره کنید. هر کد فقط یک بار قابل
                  استفاده است.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-border/60 px-5 py-3">
                <Button className="w-full" onClick={handleClose}>
                  ذخیره کردم؛ تکمیل و بستن
                </Button>
              </div>
            </>
          )}
        </ResponsiveDialogPanel>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}
