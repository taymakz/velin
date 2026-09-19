"use client"

import { ElasticSlider } from "@workspace/ui/components/elastic-slider"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"
import { useState } from "react"
import { SectionCard, SectionRow } from "@/components/section"

import {
  CURRENCIES,
  CURRENCY_LABELS,
  type Currency,
} from "@/lib/platform-settings"
import { usePlatformSettings } from "./use-platform-settings"
import {
  useAutosavedField,
  validateOptionalDigits,
} from "./use-autosaved-field"

function validateTaxPercent(value: string): string | null {
  const digitsError = validateOptionalDigits(value)
  if (digitsError) return digitsError
  const trimmed = value.trim()
  if (!trimmed) return null
  const latin = trimmed
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
  const num = Number(latin)
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    return "درصد مالیات باید بین 0 تا 100 باشد"
  }
  return null
}

export function RegionalCard() {
  const [settings, update] = usePlatformSettings()
  const taxPercent = useAutosavedField("taxPercent", validateTaxPercent)
  // Live drag value: the slider updates this freely while dragging; the
  // autosaved setting only changes on release (onValueCommitted).
  const [liveTax, setLiveTax] = useState<number | null>(null)

  return (
    <SectionCard>
      <SectionRow
        label="واحد پول"
        description="در قیمت‌ها، سبد خرید و فاکتورها نمایش داده می‌شود."
        htmlFor="currency"
      >
        <Select
          value={settings.currency}
          onValueChange={(value) => update({ currency: value as Currency })}
        >
          <SelectTrigger id="currency" className="w-32 shrink-0">
            <SelectValue>{CURRENCY_LABELS[settings.currency]}</SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger>
            {CURRENCIES.map((currency) => (
              <SelectItem key={currency} value={currency}>
                {CURRENCY_LABELS[currency]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SectionRow>

      <SectionRow
        label="مالیات بر ارزش افزوده"
        description="درصدی که روی فاکتور اعمال می‌شود."
      >
        <div className="w-full sm:w-64">
          <ElasticSlider
            label="مالیات بر ارزش افزوده"
            aria-label="مالیات بر ارزش افزوده"
            min={0}
            max={100}
            step={1}
            value={liveTax ?? (Number(taxPercent.value) || 0)}
            onValueChange={setLiveTax}
            onValueCommitted={(value) => {
              setLiveTax(value)
              taxPercent.onChange(String(value))
            }}
            formatValue={(v) => `${v}٪`}
          />
        </div>
      </SectionRow>

      <SectionRow
        label="قیمت‌ها شامل مالیات است"
        description="وقتی روشن باشد، مالیات جداگانه روی فاکتور اضافه نمی‌شود."
      >
        <Switch
          checked={settings.pricesIncludeTax}
          onCheckedChange={(checked) =>
            update({ pricesIncludeTax: checked === true })
          }
        />
      </SectionRow>
    </SectionCard>
  )
}
