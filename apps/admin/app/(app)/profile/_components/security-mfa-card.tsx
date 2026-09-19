"use client"

import { useCallback, useState } from "react"
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { toastManager } from "@workspace/ui/components/toast"

import { meService } from "@/services/me.service"
import { queryStaleTimes } from "@/lib/query-config"

import { MfaDisableDialog } from "./mfa-disable-dialog"
import { MfaSetupDialog, type MfaSetupData } from "./mfa-setup-dialog"
import { SectionRow } from "@/components/section"

export function SecurityMfaCard() {
  const queryClient = useQueryClient()

  // With useSuspenseQuery the (app) layout boundary holds the previous page
  // until the MFA status lands.
  const status = useSuspenseQuery({
    queryKey: ["me", "mfa"],
    queryFn: () => meService.getMfaStatus(),
    // Config-grade data - explicitly invalidated after enable/disable.
    staleTime: queryStaleTimes.config,
  })
  const mfaEnabled = status.data.enabled === true

  const [setupDialogOpen, setSetupDialogOpen] = useState(false)
  const [setupData, setSetupData] = useState<MfaSetupData | null>(null)
  const [setupCode, setSetupCode] = useState("")
  const [setupError, setSetupError] = useState<string | null>(null)
  const [loadingSetup, setLoadingSetup] = useState(false)
  const [enablingMfa, setEnablingMfa] = useState(false)

  const [disableDialogOpen, setDisableDialogOpen] = useState(false)

  const invalidate = useCallback(
    () => void queryClient.invalidateQueries({ queryKey: ["me", "mfa"] }),
    [queryClient]
  )

  /** Loads (or reuses) the TOTP secret + otpauth URL for the QR. */
  const handleLoadMfaSetup = useCallback(async () => {
    if (setupData || loadingSetup) return

    setLoadingSetup(true)
    setSetupError(null)

    try {
      setSetupData(await meService.setupMfa())
      setSetupCode("")
    } catch (err) {
      setSetupError(
        err instanceof Error
          ? err.message
          : "دریافت اطلاعات فعال‌سازی ناموفق بود"
      )
    } finally {
      setLoadingSetup(false)
    }
  }, [setupData, loadingSetup])

  const handleEnableMfa = useCallback(async (): Promise<string[]> => {
    setEnablingMfa(true)

    try {
      const backupCodes = await meService.enableMfa(setupCode)

      invalidate()
      toastManager.add({ title: "ورود دومرحله‌ای فعال شد", type: "success" })

      setSetupCode("")
      return backupCodes
    } finally {
      setEnablingMfa(false)
    }
  }, [setupCode, invalidate])

  const handleSetupOpenChange = (open: boolean) => {
    setSetupDialogOpen(open)

    if (!open) {
      setSetupCode("")
      setSetupError(null)
    }
  }

  const handleChangeCode = (code: string) => {
    if (setupError) setSetupError(null)
    setSetupCode(code)
  }

  /** Runs after the disable dialog succeeds: the stored secret and any
      pre-fetched setup data are dead once MFA is off. */
  const handleDisabled = () => {
    setSetupData(null)
    invalidate()
  }

  return (
    <>
      <SectionRow
        label="احراز هویت دومرحله‌ای"
        badge={
          mfaEnabled ? (
            <Badge variant="success">فعال</Badge>
          ) : (
            <Badge variant="destructive">غیرفعال</Badge>
          )
        }
      >
        <div className="flex shrink-0 items-center gap-2">
          {!mfaEnabled ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void handleLoadMfaSetup()
                setSetupDialogOpen(true)
              }}
              loading={loadingSetup && !setupData}
              className="min-w-24"
            >
              فعال‌سازی
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="min-w-24"
              onClick={() => setDisableDialogOpen(true)}
            >
              غیرفعالسازی
            </Button>
          )}
        </div>
      </SectionRow>

      <MfaSetupDialog
        open={setupDialogOpen}
        onOpenChange={handleSetupOpenChange}
        loadingSetup={loadingSetup}
        enablingMfa={enablingMfa}
        setupData={setupData}
        setupCode={setupCode}
        setupError={setupError}
        onRequestSetup={() => void handleLoadMfaSetup()}
        onConfirm={handleEnableMfa}
        onCancel={() => handleSetupOpenChange(false)}
        onChangeCode={handleChangeCode}
      />

      <MfaDisableDialog
        open={disableDialogOpen}
        onOpenChange={setDisableDialogOpen}
        onDisabled={handleDisabled}
      />
    </>
  )
}
