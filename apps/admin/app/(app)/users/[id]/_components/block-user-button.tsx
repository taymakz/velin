"use client"

import * as React from "react"
import { BanIcon, RotateCcwIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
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
} from "@workspace/ui/components/responsive-alert-dialog"
import { toastManager } from "@workspace/ui/components/toast"

import { patchUser } from "../../_data/user-store"
import type { User } from "../../_data/users"

/** Block / unblock control with the same confirm copy as the users table. */
export function BlockUserButton({ user }: { user: User }) {
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const blocked = user.status === "blocked"

  if (!blocked) {
    return (
      <>
        <Button
          variant="destructive"
          size="sm"
          leadingIcon={BanIcon}
          onClick={() => setConfirmOpen(true)}
        >
          مسدودسازی
        </Button>
        <ResponsiveAlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <ResponsiveAlertDialogContent>
            <ResponsiveAlertDialogHeader>
              <ResponsiveAlertDialogMedia>
                <BanIcon className="size-6 text-destructive" />
              </ResponsiveAlertDialogMedia>
              <ResponsiveAlertDialogTitle>
                مسدودسازی {user.name}؟
              </ResponsiveAlertDialogTitle>
              <ResponsiveAlertDialogDescription>
                کاربر بلافاصله از حساب خود خارج می‌شود و دسترسی‌اش قطع خواهد شد.
                این عمل در گزارش‌ها ثبت می‌شود.
              </ResponsiveAlertDialogDescription>
            </ResponsiveAlertDialogHeader>
            <ResponsiveAlertDialogFooter>
              <ResponsiveAlertDialogCancel>انصراف</ResponsiveAlertDialogCancel>
              <ResponsiveAlertDialogAction
                variant="destructive"
                onClick={() => {
                  // AlertDialogAction carries no built-in close - dismiss
                  // explicitly or the portal keeps covering the page.
                  patchUser(user.id, { status: "blocked" })
                  toastManager.add({
                    title: `${user.name} مسدود شد`,
                    type: "success",
                  })
                  setConfirmOpen(false)
                }}
              >
                مسدودسازی
              </ResponsiveAlertDialogAction>
            </ResponsiveAlertDialogFooter>
          </ResponsiveAlertDialogContent>
        </ResponsiveAlertDialog>
      </>
    )
  }

  return (
    <Button
      variant="outline"
      size="sm"
      leadingIcon={RotateCcwIcon}
      onClick={() => {
        patchUser(user.id, { status: "active" })
        toastManager.add({
          title: `مسدودیت ${user.name} برداشته شد`,
          type: "success",
        })
      }}
    >
      رفع مسدودیت
    </Button>
  )
}
