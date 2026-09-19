"use client"

import { useState } from "react"

import { useDebouncedCallback } from "@workspace/ui/hooks/use-debounced-callback"
import { toastManager } from "@workspace/ui/components/toast"

import type { PlatformSettings } from "@/lib/platform-settings"
import { usePlatformSettings } from "./use-platform-settings"

/** String-valued settings keys (the ones text inputs edit). */
type TextField = {
  [K in keyof PlatformSettings]: PlatformSettings[K] extends string ? K : never
}[keyof PlatformSettings]

/** Trailing debounce before text changes are saved. */
const AUTOSAVE_DELAY_MS = 500
/** Text saves at least once per window even under continuous typing. */
const AUTOSAVE_MAX_WAIT_MS = 3000

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹"
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩"

/** Persian/Arabic keyboards emit non-ASCII digits - accept them as digits. */
function isDigitChar(ch: string): boolean {
  return (
    (ch >= "0" && ch <= "9") || FA_DIGITS.includes(ch) || AR_DIGITS.includes(ch)
  )
}

export function validateOptionalDigits(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  for (const ch of trimmed) {
    if (!isDigitChar(ch)) return "فقط عدد وارد کنید"
  }
  return null
}

export function validateRequiredMax100(
  value: string,
  label: string
): string | null {
  const trimmed = value.trim()
  if (!trimmed) return `${label} نمی‌تواند خالی باشد`
  if (trimmed.length > 100)
    return `${label} نمی‌تواند بیشتر از 100 کاراکتر باشد`
  return null
}

/** Controlled text input bound to a settings key: local draft while typing,
   debounced persist (flush on blur), invalid values never save - same
   autosave contract as the profile name fields. */
export function useAutosavedField(
  field: TextField,
  validate: (value: string) => string | null = () => null
) {
  const [settings, update] = usePlatformSettings()
  // Null draft = follow the store (picks up hydrated values after the
  // server snapshot); a string draft = the user is editing.
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const save = useDebouncedCallback(
    (next: string) => {
      if (validate(next)) return
      update({ [field]: next } as Partial<PlatformSettings>)
      toastManager.add({
        id: "settings-saved",
        title: "تنظیمات ذخیره شد",
        type: "success",
      })
    },
    { delay: AUTOSAVE_DELAY_MS, maxWait: AUTOSAVE_MAX_WAIT_MS }
  )

  return {
    value: draft ?? settings[field],
    error,
    onChange: (next: string) => {
      setDraft(next)
      setError(validate(next))
      save.call(next)
    },
    onBlur: () => save.flush(),
  }
}
