"use client"

import * as React from "react"
import { useSyncExternalStore } from "react"
import { useTheme } from "next-themes"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"

import {
  FONT_SIZES,
  getPreferencesSnapshot,
  getServerPreferencesSnapshot,
  subscribePreferences,
  savePreferences,
  type FontSize,
  type Preferences,
} from "@/lib/preferences"

import { SectionCard, SectionRow } from "@/components/section"

/** Theme is owned by next-themes; everything else lives in
    lib/preferences.ts (localStorage + <html> classes). */
const THEME_LABELS: Record<string, string> = {
  system: "سیستم",
  light: "روشن",
  dark: "تاریک",
}

const FONT_SIZE_LABELS: Record<FontSize, string> = {
  smaller: "کوچک‌تر",
  small: "کوچک",
  default: "پیش‌فرض",
  large: "بزرگ",
  larger: "بزرگ‌تر",
}

function useMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
}

function usePreferences(): Preferences {
  const snapshot = useSyncExternalStore(
    subscribePreferences,
    getPreferencesSnapshot,
    getServerPreferencesSnapshot
  )
  return React.useMemo(() => JSON.parse(snapshot), [snapshot])
}

export function InterfacePreferencesCard() {
  const mounted = useMounted()
  const { theme, setTheme } = useTheme()
  const prefs = usePreferences()

  const update = (patch: Partial<Preferences>) => {
    savePreferences({ ...prefs, ...patch })
  }

  return (
    <SectionCard>
      <SectionRow label="پوسته رابط کاربری" htmlFor="interface-theme">
        <Select
          value={mounted ? (theme ?? "system") : "system"}
          onValueChange={(value) => setTheme(value as string)}
        >
          <SelectTrigger id="interface-theme" className="w-32 shrink-0">
            <SelectValue>
              {mounted ? (THEME_LABELS[theme ?? "system"] ?? "سیستم") : "سیستم"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger>
            {Object.entries(THEME_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SectionRow>

      <SectionRow
        label="نشانگر اشاره‌گر"
        description="نشانگر موس روی عناصر قابل کلیک به شکل دست تغییر می‌کند."
      >
        <Switch
          checked={prefs.pointerCursor}
          onCheckedChange={(checked) =>
            update({ pointerCursor: checked === true })
          }
        />
      </SectionRow>

      <SectionRow
        label="زیرخط لینک‌ها"
        description="لینک‌ها با زیرخط نمایش داده می‌شوند."
      >
        <Switch
          checked={prefs.underlineLinks}
          onCheckedChange={(checked) =>
            update({ underlineLinks: checked === true })
          }
        />
      </SectionRow>

      <SectionRow
        label="اندازه فونت"
        description="اندازه پایه متن در کل برنامه."
        htmlFor="font-size"
      >
        <Select
          value={prefs.fontSize}
          onValueChange={(value) => update({ fontSize: value as FontSize })}
        >
          <SelectTrigger id="font-size" className="w-32 shrink-0">
            <SelectValue>{FONT_SIZE_LABELS[prefs.fontSize]}</SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger>
            {FONT_SIZES.map((size) => (
              <SelectItem key={size} value={size}>
                {FONT_SIZE_LABELS[size]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SectionRow>
    </SectionCard>
  )
}
