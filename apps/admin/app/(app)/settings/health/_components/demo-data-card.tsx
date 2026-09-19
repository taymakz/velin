"use client"

import * as React from "react"
import { DatabaseBackupIcon } from "lucide-react"

import { resetDemoData } from "@/lib/demo-data"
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
import { SectionCard, SectionRow } from "@/components/section"

/** Reset the browser demo dataset - mounted on the service-status page.
    Assembled from existing primitives (SectionCard/SectionRow + the shared
    responsive alert dialog); the PersianLabs catalog has no such composite. */
export function DemoDataCard() {
  const [confirmOpen, setConfirmOpen] = React.useState(false)

  return (
    <SectionCard>
      <SectionRow
        label="بازنشانی داده‌های نمایشی"
        description="همه داده‌های نمایشی (محصولات، سفارش‌ها، کاربران، نوشته‌ها…) از مرورگر شما پاک و از نو ساخته می‌شوند. نشست ورود و تنظیمات رابط شما حفظ می‌شود."
      >
        <Button
          leadingIcon={DatabaseBackupIcon}
          variant="outline"
          className="text-destructive"
          onClick={() => setConfirmOpen(true)}
        >
          بازنشانی داده‌ها
        </Button>
      </SectionRow>

      <ResponsiveAlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <ResponsiveAlertDialogContent>
          <ResponsiveAlertDialogHeader>
            <ResponsiveAlertDialogMedia>
              <DatabaseBackupIcon className="size-6 text-destructive" />
            </ResponsiveAlertDialogMedia>
            <ResponsiveAlertDialogTitle>
              بازنشانی داده‌های نمایشی؟
            </ResponsiveAlertDialogTitle>
            <ResponsiveAlertDialogDescription>
              همه داده‌هایی که در این مرورگر ساخته یا ویرایش کرده‌اید پاک می‌شود
              و داده‌های اولیه از نو ساخته می‌شوند. این کنش بازگشت‌پذیر نیست.
            </ResponsiveAlertDialogDescription>
          </ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogFooter>
            <ResponsiveAlertDialogCancel variant="ghost">
              انصراف
            </ResponsiveAlertDialogCancel>
            <ResponsiveAlertDialogAction onClick={resetDemoData}>
              بازنشانی کن
            </ResponsiveAlertDialogAction>
          </ResponsiveAlertDialogFooter>
        </ResponsiveAlertDialogContent>
      </ResponsiveAlertDialog>
    </SectionCard>
  )
}
