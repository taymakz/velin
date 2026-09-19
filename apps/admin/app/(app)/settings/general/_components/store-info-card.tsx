"use client"

import { Badge } from "@workspace/ui/components/badge"
import { Input } from "@workspace/ui/components/input"
import { Switch } from "@workspace/ui/components/switch"
import { Textarea } from "@workspace/ui/components/textarea"
import { SectionCard, SectionRow } from "@/components/section"

import { usePlatformSettings } from "./use-platform-settings"
import {
  useAutosavedField,
  validateRequiredMax100,
} from "./use-autosaved-field"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateEmail(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  return EMAIL_RE.test(trimmed) ? null : "ایمیل معتبر نیست"
}

function validatePhone(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  if (trimmed.length > 20) return "شماره تماس خیلی طولانی است"
  for (const ch of trimmed) {
    if (!(
      (ch >= "0" && ch <= "9") ||
      "0123456789٠١٢٣٤٥٦٧٨٩".includes(ch) ||
      "+-() ".includes(ch)
    )) {
      return "شماره تماس معتبر نیست"
    }
  }
  return null
}

function FieldError({ message }: { message: string | null }) {
  if (!message) return null
  return <p className="text-xs text-destructive">{message}</p>
}

export function StoreInfoCard() {
  const [settings, update] = usePlatformSettings()
  const storeName = useAutosavedField("storeName", (v) =>
    validateRequiredMax100(v, "نام فروشگاه")
  )
  const supportPhone = useAutosavedField("supportPhone", validatePhone)
  const supportEmail = useAutosavedField("supportEmail", validateEmail)
  const address = useAutosavedField("address")

  return (
    <SectionCard>
      <SectionRow
        label="نام فروشگاه"
        description="در فاکتورها و پیامک‌های مشتری نمایش داده می‌شود."
        htmlFor="store-name"
      >
        <div className="w-full space-y-1.5 sm:w-64">
          <Input
            id="store-name"
            value={storeName.value}
            onChange={(e) => storeName.onChange(e.target.value)}
            onBlur={storeName.onBlur}
            placeholder="فروشگاه اینترنتی ولین"
            maxLength={100}
            aria-invalid={Boolean(storeName.error)}
          />
          <FieldError message={storeName.error} />
        </div>
      </SectionRow>

      <SectionRow
        label="تلفن پشتیبانی"
        description="برای پیگیری سفارش‌ها توسط مشتری."
        htmlFor="support-phone"
      >
        <div className="w-full space-y-1.5 sm:w-64">
          <Input
            id="support-phone"
            dir="ltr"
            value={supportPhone.value}
            onChange={(e) => supportPhone.onChange(e.target.value)}
            onBlur={supportPhone.onBlur}
            placeholder="021-12345678"
            maxLength={20}
            aria-invalid={Boolean(supportPhone.error)}
          />
          <FieldError message={supportPhone.error} />
        </div>
      </SectionRow>

      <SectionRow
        label="ایمیل پشتیبانی"
        description="پاسخ‌گویی به مشتریان و ارسال فاکتور."
        htmlFor="support-email"
      >
        <div className="w-full space-y-1.5 sm:w-64">
          <Input
            id="support-email"
            dir="ltr"
            value={supportEmail.value}
            onChange={(e) => supportEmail.onChange(e.target.value)}
            onBlur={supportEmail.onBlur}
            placeholder="support@example.com"
            maxLength={128}
            aria-invalid={Boolean(supportEmail.error)}
          />
          <FieldError message={supportEmail.error} />
        </div>
      </SectionRow>

      <SectionRow
        label="آدرس فروشگاه"
        description="در صفحه تماس و انتهای فاکتور چاپ می‌شود."
        htmlFor="store-address"
      >
        <div className="w-full space-y-1.5 sm:w-64">
          <Textarea
            id="store-address"
            value={address.value}
            onChange={(e) => address.onChange(e.target.value)}
            onBlur={address.onBlur}
            placeholder="تهران، خیابان ولیعصر…"
            maxLength={300}
            rows={2}
          />
        </div>
      </SectionRow>

      <SectionRow
        label="وضعیت فروشگاه"
        description="وقتی بسته باشد، مشتریان نمی‌توانند سفارش جدید ثبت کنند."
        badge={
          <Badge variant={settings.storeOpen ? "success" : "warning"}>
            {settings.storeOpen ? "باز" : "بسته"}
          </Badge>
        }
      >
        <Switch
          checked={settings.storeOpen}
          onCheckedChange={(checked) => update({ storeOpen: checked === true })}
        />
      </SectionRow>
    </SectionCard>
  )
}
