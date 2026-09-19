"use client"

import { useState } from "react"

import { Badge } from "@workspace/ui/components/badge"

import { useAuthStore } from "@/lib/stores/auth.store"

import { PasswordChangeDialog } from "./password-change-dialog"
import { PasswordResetDialog } from "./password-reset-dialog"
import { SectionRow } from "@/components/section"

export function PasswordCard() {
  const user = useAuthStore((state) => state.user)
  const patchUser = useAuthStore((state) => state.patchUser)

  const hasPassword = Boolean(user?.hasPassword)

  const [open, setOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)

  /** Swap modals: close the change-password dialog, open the reset one -
      each renders with its own backdrop instead of stacking. */
  const handleOpenReset = () => {
    setOpen(false)
    setResetOpen(true)
  }

  return (
    <>
      <SectionRow
        label="رمز عبور"
        badge={
          hasPassword ? (
            <Badge variant="success">تنظیم شده</Badge>
          ) : (
            <Badge variant="destructive">تنظیم نشده</Badge>
          )
        }
      >
        <div className="flex shrink-0 items-center gap-2">
          <PasswordChangeDialog
            open={open}
            hasPassword={hasPassword}
            onOpenChange={setOpen}
            onOpenReset={handleOpenReset}
            onPasswordSaved={() => {
              if (!hasPassword && user) patchUser({ hasPassword: true })
            }}
          />

          {hasPassword ? (
            <PasswordResetDialog open={resetOpen} onOpenChange={setResetOpen} />
          ) : null}
        </div>
      </SectionRow>
    </>
  )
}
