"use client"

import * as React from "react"
import { Check, Eye, EyeOff, Plus } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Tip } from "@workspace/ui/components/tooltip"
import { toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

import { addProductOptionValue } from "../../_data/product-store"
import { buildCombinations, comboKey, type Product } from "../../_data/products"
import type { OptionGroup } from "../../_data/product-classes"
import { toastManager } from "@workspace/ui/components/toast"

type MergedGroup = OptionGroup & { customCount: number }

/** Static class values plus the seller-created ones for this product. */
function mergedGroups(product: Product, groups: OptionGroup[]): MergedGroup[] {
  return groups.map((group) => {
    const custom = product.customValues?.[group.id] ?? []
    return {
      ...group,
      values: [...group.values, ...custom],
      customCount: custom.length,
    }
  })
}

/** Initial selection mirrors the live combinations - groups and values
    already in use stay on, everything else starts on for fresh products. */
function deriveSelection(product: Product, groups: MergedGroup[]) {
  const enabled = new Set<string>()
  const picked: Record<string, string[]> = {}
  for (const group of groups) {
    const used = new Set(
      product.variants
        .map((v) => v.optionValueIds[group.id])
        .filter((value): value is string => Boolean(value))
    )
    enabled.add(group.id)
    picked[group.id] =
      used.size > 0
        ? group.values.filter((v) => used.has(v.id)).map((v) => v.id)
        : group.values.map((v) => v.id)
  }
  return { enabled, picked }
}

/** groupId → valueId → Persian label, for O(1) combo title lookups. */
function makeLabelLookup(
  groups: MergedGroup[]
): Map<string, Map<string, string>> {
  return new Map(
    groups.map((group) => [
      group.id,
      new Map(group.values.map((value) => [value.id, value.label] as const)),
    ])
  )
}

function comboTitle(
  combo: Record<string, string>,
  lookup: Map<string, Map<string, string>>
): string {
  return Object.entries(combo)
    .map(([groupId, valueId]) => lookup.get(groupId)?.get(valueId) ?? valueId)
    .join(" · ")
}

/**
 * Values that still have at least one uncreated combination, per group.
 * A value disappears once every combination containing it already exists -
 * so creating everything hides the whole builder section.
 */
function remainingValues(
  groups: MergedGroup[],
  enabled: Set<string>,
  picked: Record<string, string[]>,
  existing: Set<string>
): Map<string, string[]> {
  const out = new Map<string, string[]>()
  for (const group of groups) {
    if (!enabled.has(group.id)) continue
    const rest = groups.filter(
      (other) =>
        other.id !== group.id &&
        enabled.has(other.id) &&
        (picked[other.id]?.length ?? 0) > 0
    )
    let combos: Record<string, string>[] = [{}]
    for (const other of rest) {
      const next: Record<string, string>[] = []
      for (const combo of combos) {
        for (const valueId of picked[other.id]!) {
          next.push({ ...combo, [other.id]: valueId })
          // Guard rail for the check only - the real cap lives in the
          // generator. Past this, assume the value still has work left.
          if (next.length > 500) break
        }
      }
      combos = next
    }
    const fresh = (picked[group.id] ?? []).filter((valueId) =>
      combos.some(
        (combo) => !existing.has(comboKey({ ...combo, [group.id]: valueId }))
      )
    )
    if (fresh.length > 0) out.set(group.id, fresh)
  }
  return out
}

function ValueCreator({
  groupId,
  productId,
  onCreated,
}: {
  groupId: string
  productId: string
  onCreated: (valueId: string) => void
}) {
  const [text, setText] = React.useState("")
  const add = () => {
    const created = addProductOptionValue(productId, groupId, text)
    if (!created) return
    toastManager.add({
      title: `مقدار «${created.label}» ساخته شد`,
      type: "success",
    })
    setText("")
    onCreated(created.id)
  }
  return (
    <div className="flex items-center gap-1.5">
      <Input
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="مقدار تازه…"
        aria-label="مقدار تازه"
        maxLength={30}
        className="h-7 w-32"
        onKeyDown={(event) => {
          if (event.key === "Enter" && text.trim()) add()
        }}
      />
      <Button
        leadingIcon={Plus}
        type="button"
        size="sm"
        variant="ghost"
        className="h-7 px-2 text-xs"
        disabled={!text.trim()}
        onClick={add}
      >
        افزودن
      </Button>
    </div>
  )
}

/**
 * Step one of variant management: pick which option groups take part,
 * create missing values like features, and generate the combinations -
 * «قرمز»، «lg» یا «قرمز · lg». The parent turns the emitted combinations
 * into priced rows. Only uncreated combinations are ever offered.
 */
export function VariantBuilder({
  product,
  groups,
  onGenerate,
}: {
  product: Product
  groups: OptionGroup[]
  onGenerate: (combos: Record<string, string>[]) => void
}) {
  const merged = React.useMemo(
    () => mergedGroups(product, groups),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [groups, product.customValues]
  )
  const [enabled, setEnabled] = React.useState<Set<string>>(
    () => deriveSelection(product, merged).enabled
  )
  const [picked, setPicked] = React.useState<Record<string, string[]>>(
    () => deriveSelection(product, merged).picked
  )

  // Combinations already on the product - values fully covered by these
  // disappear below, so the builder only ever offers what is not created.
  const existingKeys = React.useMemo(
    () =>
      new Set(
        product.variants.map((variant) => comboKey(variant.optionValueIds))
      ),
    [product.variants]
  )
  const remaining = React.useMemo(
    () => remainingValues(merged, enabled, picked, existingKeys),
    [merged, enabled, picked, existingKeys]
  )
  // Preview and generation run on the remaining values only - already
  // created combinations never come back.
  const effectivePicked = React.useMemo(() => {
    const next: Record<string, string[]> = {}
    for (const [groupId, valueIds] of remaining) next[groupId] = valueIds
    return next
  }, [remaining])
  const combos = React.useMemo(
    () => buildCombinations(merged, enabled, effectivePicked),
    [merged, enabled, effectivePicked]
  )
  const labelLookup = React.useMemo(() => makeLabelLookup(merged), [merged])
  // Per-group selection as Sets - membership tests inside the render loop
  // stay O(1) instead of scanning arrays.
  const chosenSets = React.useMemo(
    () =>
      new Map(
        merged.map((group) => [group.id, new Set(picked[group.id] ?? [])])
      ),
    [merged, picked]
  )
  const visibleGroups = merged.filter((group) => remaining.has(group.id))

  const toggleGroup = (groupId: string) => {
    setEnabled((prev) => {
      const next = new Set(prev)
      if (next.has(groupId)) next.delete(groupId)
      else next.add(groupId)
      return next
    })
  }

  const toggleValue = (groupId: string, valueId: string) => {
    setPicked((prev) => {
      const current = prev[groupId] ?? []
      return {
        ...prev,
        [groupId]: current.includes(valueId)
          ? current.filter((v) => v !== valueId)
          : [...current, valueId],
      }
    })
  }

  const selectValue = (groupId: string, valueId: string) => {
    setEnabled((prev) => new Set(prev).add(groupId))
    setPicked((prev) => {
      const current = prev[groupId] ?? []
      if (current.includes(valueId)) return prev
      return { ...prev, [groupId]: [...current, valueId] }
    })
  }

  return (
    <div className="flex flex-col gap-3 border-b border-border/60 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">ساخت ترکیب‌ها</span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {toFaNumber(combos.length)} ترکیب تازه
        </span>
      </div>

      {visibleGroups.length === 0 ? (
        <p className="text-xs leading-5 text-muted-foreground">
          همه ترکیب‌های ممکن ساخته شده‌اند - برای افزودن مورد تازه، مقدار جدیدی
          به یک گروه اضافه کنید.
        </p>
      ) : (
        visibleGroups.map((group) => {
          const on = enabled.has(group.id)
          const fresh = remaining.get(group.id) ?? []
          const freshSet = new Set(fresh)
          const chosen = chosenSets.get(group.id) ?? new Set<string>()
          const chosenFresh = fresh.filter((id) => chosen.has(id)).length
          return (
            <div key={group.id} className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <Tip
                  label={on ? `حذف ${group.label}` : `افزودن ${group.label}`}
                >
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleGroup(group.id)}
                    className={cn(
                      "inline-flex h-6 items-center gap-1 rounded-full border px-2 text-xs font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                      on
                        ? "border-border bg-muted text-foreground"
                        : "border-border text-muted-foreground opacity-70 hover:opacity-100"
                    )}
                  >
                    {on ? <Eye size={12} /> : <EyeOff size={12} />}
                    {group.label}
                  </button>
                </Tip>
                <span className="text-xss text-muted-foreground tabular-nums">
                  {toFaNumber(chosenFresh)} از {toFaNumber(group.values.length)}
                </span>
              </div>
              {on ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {group.values
                    .filter((value) => freshSet.has(value.id))
                    .map((value) => {
                      const active = chosen.has(value.id)
                      return (
                        <button
                          key={value.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleValue(group.id, value.id)}
                          className={cn(
                            "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                            active
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-background-1 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                          )}
                        >
                          {active ? <Check size={12} /> : null}
                          {value.swatch ? (
                            <span
                              aria-hidden="true"
                              className="size-3 shrink-0 rounded-full ring-1 ring-black/20"
                              style={{ backgroundColor: value.swatch }}
                            />
                          ) : null}
                          {value.label}
                        </button>
                      )
                    })}
                  <ValueCreator
                    groupId={group.id}
                    productId={product.id}
                    onCreated={(valueId) => selectValue(group.id, valueId)}
                  />
                </div>
              ) : null}
            </div>
          )
        })
      )}

      {visibleGroups.length > 0 ? (
        <>
          {combos.length > 0 ? (
            <p className="truncate text-xs text-muted-foreground">
              نمونه: {comboTitle(combos[0]!, labelLookup)}
              {combos.length > 1
                ? `، ${comboTitle(combos[1]!, labelLookup)}`
                : ""}
              {combos.length > 2 ? "، …" : ""}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              دست‌کم یک گروه با یک مقدار انتخاب کنید.
            </p>
          )}

          <div className="flex justify-end">
            <Button
              size="sm"
              disabled={combos.length === 0}
              onClick={() => onGenerate(combos)}
            >
              ساخت {toFaNumber(combos.length)} ترکیب
            </Button>
          </div>
        </>
      ) : null}
    </div>
  )
}
