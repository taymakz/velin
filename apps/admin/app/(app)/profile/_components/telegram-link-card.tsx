"use client"

import React, { useState } from "react"
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query"

import { Badge } from "@workspace/ui/components/badge"
import { Button, type ButtonIcon } from "@workspace/ui/components/button"
import { CopyButton } from "@workspace/ui/components/copy-button"
import { Input } from "@workspace/ui/components/input"
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogDescription,
  ResponsiveDialogDesktopOnly,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { toastManager } from "@workspace/ui/components/toast"

import { meService } from "@/services/me.service"
import { queryStaleTimes } from "@/lib/query-config"
import { LogosTelegram } from "@workspace/ui/components/icons/logos-telegram"

import { SectionCard, SectionRow } from "@/components/section"

const TelegramButtonIcon: ButtonIcon = ({ className }) => (
  <LogosTelegram
    className={`${className ?? ""} size-5 shrink-0`}
    aria-hidden="true"
  />
)

const TELEGRAM_STATUS_KEY = ["me", "telegram"] as const

export function TelegramLinkCard() {
  const queryClient = useQueryClient()

  // With useSuspenseQuery the (app) layout boundary holds the previous page
  // until the Telegram status lands.
  const status = useSuspenseQuery({
    queryKey: TELEGRAM_STATUS_KEY,
    queryFn: () => meService.telegramStatus(),
    // Config-grade data - explicitly invalidated after link/unlink.
    staleTime: queryStaleTimes.config,
  })

  const [linkOpen, setLinkOpen] = useState(false)
  const [unlinkOpen, setUnlinkOpen] = useState(false)
  const [linkData, setLinkData] = useState<{
    code: string
    deepLink: string
  } | null>(null)
  const [checking, setChecking] = useState(false)

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: TELEGRAM_STATUS_KEY })

  const startLink = useMutation({
    mutationFn: () => meService.startTelegramLink(),
    onSuccess: (data) => {
      setLinkData(data)
      setLinkOpen(true)
      invalidate()
    },
    onError: (err) => {
      toastManager.add({
        title: err instanceof Error ? err.message : "خطا در شروع اتصال تلگرام",
        type: "error",
      })
    },
  })

  const unlink = useMutation({
    mutationFn: () => meService.unlinkTelegram(),
    onSuccess: () => {
      setLinkData(null)
      setUnlinkOpen(false)
      invalidate()
      toastManager.add({ title: "اتصال تلگرام قطع شد", type: "success" })
    },
    onError: (err) => {
      toastManager.add({
        title: err instanceof Error ? err.message : "خطا در قطع اتصال",
        type: "error",
      })
    },
  })

  const checkInFlight = React.useRef(false)

  const runCheck = React.useCallback(async () => {
    // Skip if a check (manual or automatic) is already running.
    if (checkInFlight.current) return
    checkInFlight.current = true
    setChecking(true)
    // Simulated network delay so the loading state is visible.
    await new Promise((resolve) => setTimeout(resolve, 1000))
    try {
      const res = await status.refetch()
      if (res.data?.linked) {
        setLinkOpen(false)
        toastManager.add({
          title: "تلگرام با موفقیت متصل شد",
          type: "success",
        })
      }
    } catch {
      // Idle on failure - the error toast comes from the query itself.
    } finally {
      setChecking(false)
      checkInFlight.current = false
    }
  }, [status])

  // Auto-check while the link dialog is open, every 4 seconds.
  React.useEffect(() => {
    if (!linkOpen || !linkData) return
    const intervalId = window.setInterval(() => {
      void runCheck().catch(() => {})
    }, 4000)
    return () => window.clearInterval(intervalId)
  }, [linkOpen, linkData, runCheck])

  const statusData = status.data
  const linked = statusData.linked === true
  const username = linked ? statusData.username : null

  return (
    <SectionCard>
      <SectionRow
        label="اتصال تلگرام"
        badge={
          linked ? (
            <Badge variant="success">
              متصل{username ? ` - @${username}` : ""}
            </Badge>
          ) : (
            <Badge variant="destructive">متصل نیست</Badge>
          )
        }
      >
        <div className="flex shrink-0 items-center gap-2">
          {linked ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setUnlinkOpen(true)}
            >
              قطع اتصال
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              loading={startLink.isPending}
              onClick={() => startLink.mutate()}
            >
              اتصال
            </Button>
          )}
        </div>
      </SectionRow>

      <ResponsiveDialog open={linkOpen} onOpenChange={setLinkOpen}>
        <ResponsiveDialogPopup dir="rtl" className="sm:max-w-sm">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>اتصال به تلگرام</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              با کلیک روی «فعال‌سازی»، به ربات تلگرام هدایت می‌شوید. اگر تلگرام
              در دسترس شما فیلتر است، از فیلترشکن یا پروکسی استفاده کنید.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          {linkData && (
            <ResponsiveDialogPanel className="space-y-4">
              <Button
                leadingIcon={TelegramButtonIcon}
                className="w-full bg-[linear-gradient(180deg,#2AABEE_0%,#229ED9_100%)] text-white hover:bg-[#1d8fc2] hover:text-white"
                nativeButton={false}
                render={
                  <a
                    href={linkData.deepLink}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="فعال‌سازی در تلگرام"
                  />
                }
              >
                فعال‌سازی در تلگرام
              </Button>

              <div className="flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground">یا</span>
                <span className="h-px flex-1 bg-border" />
              </div>

              <div className="space-y-1.5">
                <span className="mb-2 block text-xs leading-5 text-muted-foreground">
                  اگر ارسال خودکار انجام نشد، این کد را برای ربات ارسال کنید:
                </span>
                <div className="relative">
                  <Input
                    readOnly
                    dir="ltr"
                    value={linkData.code}
                    onFocus={(event) => event.currentTarget.select()}
                    className="text-center font-mono tracking-[0.35em]"
                  />
                  <CopyButton
                    text={linkData.code}
                    size="icon-sm"
                    className="absolute top-1/2 right-1.5 -translate-y-1/2"
                  />
                </div>
              </div>
            </ResponsiveDialogPanel>
          )}

          <ResponsiveDialogFooter>
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              loading={checking}
              onClick={() => void runCheck()}
            >
              بررسی مجدد اتصال
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogPopup>
      </ResponsiveDialog>

      <ResponsiveDialog open={unlinkOpen} onOpenChange={setUnlinkOpen}>
        <ResponsiveDialogPopup dir="rtl" className="sm:max-w-sm">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>قطع اتصال تلگرام</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              با قطع اتصال، دیگر اعلان‌ها و کد ورود را در تلگرام دریافت
              نمی‌کنید.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <ResponsiveDialogFooter>
            <ResponsiveDialogDesktopOnly>
              <ResponsiveDialogClose render={<Button variant="outline" />}>
                انصراف
              </ResponsiveDialogClose>
            </ResponsiveDialogDesktopOnly>
            <Button
              variant="destructive"
              loading={unlink.isPending}
              onClick={() => unlink.mutate()}
            >
              قطع اتصال
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogPopup>
      </ResponsiveDialog>
    </SectionCard>
  )
}
