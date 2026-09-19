"use client"

import { Plus, X } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import {
  Combobox,
  ComboboxChip,
  ComboboxChipsClear,
  ComboboxChipsIcon,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxIcon,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  ComboboxVirtualList,
} from "@workspace/ui/components/combobox"
import {
  persianProvinces,
  type PersianCity,
  type PersianProvince,
} from "@workspace/ui/lib/persian-provinces"

import type { CoverageEntry } from "@/lib/delivery-settings"

function ProvincePicker({
  value,
  usedIds,
  onChange,
}: {
  value: PersianProvince
  /** Province ids taken by sibling rows - excluded from the options. */
  usedIds: Set<number>
  onChange: (provinceId: number) => void
}) {
  const options = persianProvinces.filter(
    (province) => province.id === value.id || !usedIds.has(province.id)
  )
  return (
    <Combobox
      items={options}
      itemToStringLabel={(province: PersianProvince) => province.name}
      value={value}
      onValueChange={(province) => {
        if (province) onChange(province.id)
      }}
    >
      <ComboboxInputGroup>
        <ComboboxInput placeholder="استان…" />
        <ComboboxIcon />
      </ComboboxInputGroup>
      <ComboboxContent>
        <ComboboxEmpty>استانی یافت نشد.</ComboboxEmpty>
        <ComboboxList>
          {(item: PersianProvince) => (
            <ComboboxItem key={item.id} value={item}>
              {item.name}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function CitiesPicker({
  province,
  selectedIds,
  onChange,
}: {
  province: PersianProvince
  selectedIds: number[]
  onChange: (cityIds: number[]) => void
}) {
  const selectedIdSet = new Set(selectedIds)
  const selected = province.cities.filter((city) => selectedIdSet.has(city.id))
  return (
    <Combobox<PersianCity, true>
      multiple
      items={province.cities}
      itemToStringLabel={(city: PersianCity) => city.name}
      value={selected}
      onValueChange={(cities) => onChange(cities.map((city) => city.id))}
    >
      <ComboboxChips>
        <ComboboxValue>
          {(values: PersianCity[]) =>
            values.map((city) => (
              <ComboboxChip key={city.id}>{city.name}</ComboboxChip>
            ))
          }
        </ComboboxValue>
        <ComboboxChipsInput placeholder="شهرها… (خالی = کل استان)" />
        <ComboboxChipsClear />
        <ComboboxChipsIcon />
      </ComboboxChips>
      <ComboboxContent>
        <ComboboxEmpty>شهری یافت نشد.</ComboboxEmpty>
        <ComboboxVirtualList>
          {(item: PersianCity, index) => (
            <ComboboxItem key={item.id} index={index} value={item}>
              {item.name}
            </ComboboxItem>
          )}
        </ComboboxVirtualList>
      </ComboboxContent>
    </Combobox>
  )
}

/** Multi province/city coverage editor. An empty list means nationwide. */
export function CoverageEditor({
  value,
  onChange,
  className,
}: {
  value: CoverageEntry[]
  onChange: (next: CoverageEntry[]) => void
  className?: string
}) {
  const usedIds = new Set(value.map((entry) => entry.provinceId))
  const addable =
    persianProvinces.find((province) => !usedIds.has(province.id)) ?? null

  return (
    <div className={cn("w-full space-y-2 sm:w-72", className)}>
      {value.map((entry, index) => {
        const province = persianProvinces.find(
          (candidate) => candidate.id === entry.provinceId
        )
        if (!province) return null
        return (
          <div
            key={entry.provinceId}
            className="space-y-2 rounded-lg border border-border/70 p-2"
          >
            <div className="flex items-center gap-1.5">
              <div className="min-w-0 flex-1">
                <ProvincePicker
                  value={province}
                  usedIds={usedIds}
                  onChange={(provinceId) =>
                    onChange(
                      value.map((candidate, candidateIndex) =>
                        candidateIndex === index
                          ? { provinceId, cityIds: [] }
                          : candidate
                      )
                    )
                  }
                />
              </div>
              <button
                type="button"
                aria-label={`حذف ${province.name}`}
                onClick={() =>
                  onChange(
                    value.filter(
                      (_, candidateIndex) => candidateIndex !== index
                    )
                  )
                }
                className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="size-4" />
              </button>
            </div>
            <CitiesPicker
              province={province}
              selectedIds={entry.cityIds}
              onChange={(cityIds) =>
                onChange(
                  value.map((candidate, candidateIndex) =>
                    candidateIndex === index
                      ? { ...candidate, cityIds }
                      : candidate
                  )
                )
              }
            />
          </div>
        )
      })}
      {value.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          محدوده‌ای انتخاب نشده - این روش در سراسر کشور فعال است.
        </p>
      ) : null}
      <Button
        leadingIcon={Plus}
        type="button"
        variant="outline"
        size="sm"
        disabled={!addable}
        onClick={() => {
          if (addable)
            onChange([...value, { provinceId: addable.id, cityIds: [] }])
        }}
      >
        افزودن استان
      </Button>
    </div>
  )
}
