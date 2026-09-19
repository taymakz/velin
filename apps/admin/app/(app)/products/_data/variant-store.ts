// Local variant registry - the «تنوع‌ها» the admin defines and attaches to
// classes. A variant is either:
//
//   • solo        - one axis («رنگ», «سایز», …) with its own picker control;
//   • combination - a named bundle of 2…12 existing solo variants, e.g. the
//                   seeded «رنگ و سایز».
//
// Seeded entries come from the well-known option presets; locally created ones
// live in localStorage (key below) and can be deleted. There is intentionally
// no default-value editing here anymore: values belong to the product.
//
// Intentionally *no* "use client" directive: the pure helpers and the seeded
// snapshot are import-safe on the server, while the hooks and mutations run in
// client components. Browser-only access is guarded by `typeof window`.

import * as React from "react"

import { createLocalStore } from "@/lib/local-store"
import {
  DEFAULT_OPTION_VALUES,
  type OptionValue,
  type VariantControl,
} from "./product-classes"

export type VariantMode = "solo" | "combination"

export const VARIANT_MODE_LABELS: Record<VariantMode, string> = {
  solo: "تکی",
  combination: "ترکیبی",
}

/** Minimum / maximum members a combination variant may bundle. */
export const MIN_COMBINATION_PARTS = 2
export const MAX_COMBINATION_PARTS = 12

/** A variant as the admin sees it: a seeded registry entry or a local one. */
export type EditableVariant = {
  id: string
  /** Persian display name, e.g. «رنگ» or «رنگ و سایز». */
  name: string
  /** English slug used as the technical key, e.g. `color` / `color-size`. */
  slug: string
  mode: VariantMode
  /** How the customer picks it on the product pages. */
  control: VariantControl
  /** Value pool - seeded variants ship one; new ones start empty. */
  values: OptionValue[]
  /** Combination only: ids of the solo variants it bundles. */
  parts: string[]
  /** True when created in the admin - only these can be deleted. */
  custom: boolean
}

export type NewVariantInput = {
  name: string
  slug: string
  mode: VariantMode
  control: VariantControl
  parts: string[]
}

// v2: `{ type, label, values }` became `{ slug, name, control, mode, parts }`.
const STORAGE_KEY = "velin.variants.v2"

type StoredState = {
  created: EditableVariant[]
  /** Whole-row overrides for seeded variants, keyed by id. */
  patches: Record<string, EditableVariant>
  deleted: string[]
  /** Monotonic counter for locally created ids. */
  seq: number
}

const EMPTY_STATE: StoredState = {
  created: [],
  patches: {},
  deleted: [],
  seq: 0,
}

// ── persistence ──────────────────────────────────────────────────────────────

const variantStore = createLocalStore<StoredState>({
  storageKey: STORAGE_KEY,
  fallback: EMPTY_STATE,
  parse: (raw) => {
    if (typeof raw !== "object" || raw === null) return null
    const parsed = raw as Partial<StoredState>
    return {
      created: Array.isArray(parsed.created) ? parsed.created : [],
      patches:
        parsed.patches && typeof parsed.patches === "object"
          ? parsed.patches
          : {},
      deleted: Array.isArray(parsed.deleted) ? parsed.deleted : [],
      seq: typeof parsed.seq === "number" ? parsed.seq : 0,
    }
  },
})

function getStored(): StoredState {
  return variantStore.read()
}

/** Persistence + notify, after in-place mutation of the state object. */
function emit() {
  variantStore.write(variantStore.read())
}

// ── public API ───────────────────────────────────────────────────────────────

/** Seeded solo axes - one per option preset, keyed by its English type id. */
const SEED_SOLO: EditableVariant[] = Object.values(DEFAULT_OPTION_VALUES).map(
  (preset) => ({
    id: `opt-${preset.type}`,
    name: preset.label,
    slug: preset.type,
    mode: "solo",
    control: preset.type === "color" ? "color" : "select",
    values: preset.values.map((value) => ({ ...value })),
    parts: [],
    custom: false,
  })
)

/** Seeded example of a combination variant: «رنگ و سایز». */
const SEED_COMBINATION: EditableVariant = {
  id: "opt-color-size",
  name: "رنگ و سایز",
  slug: "color-size",
  mode: "combination",
  control: "color",
  values: [],
  parts: ["opt-color", "opt-size"],
  custom: false,
}

const SEED_VARIANTS: EditableVariant[] = [...SEED_SOLO, SEED_COMBINATION]

function snapshot(): EditableVariant[] {
  const state = typeof window === "undefined" ? EMPTY_STATE : getStored()
  const deleted = new Set(state.deleted)
  const seeds = SEED_VARIANTS.map((seed) => {
    const patch = state.patches[seed.id]
    return patch ? { ...patch, id: seed.id, custom: false } : seed
  })
  return [
    ...seeds,
    ...state.created.filter((variant) => !deleted.has(variant.id)),
  ]
}

/** Seeded variants + locally created ones, in registry-then-newest order. */
export function listEditableVariants(): EditableVariant[] {
  return snapshot()
}

/** Case-insensitive uniqueness check on the Persian name. */
export function variantNameTaken(name: string, exceptId?: string): boolean {
  const needle = name.trim().toLowerCase()
  if (!needle) return false
  return snapshot().some(
    (variant) =>
      variant.id !== exceptId && variant.name.trim().toLowerCase() === needle
  )
}

/** Case-insensitive uniqueness check on the English slug. */
export function variantSlugTaken(slug: string, exceptId?: string): boolean {
  const needle = slug.trim().toLowerCase()
  if (!needle) return false
  return snapshot().some(
    (variant) =>
      variant.id !== exceptId && variant.slug.trim().toLowerCase() === needle
  )
}

/** Creates a locally stored variant and returns it. */
export function createVariant(input: NewVariantInput): EditableVariant {
  const state = getStored()
  state.seq += 1
  const parts =
    input.mode === "combination"
      ? [...new Set(input.parts)].slice(0, MAX_COMBINATION_PARTS)
      : []
  const created: EditableVariant = {
    id: `opt-local-${state.seq}`,
    name: input.name.trim(),
    slug: input.slug.trim().toLowerCase(),
    mode: input.mode,
    control: input.control,
    values: [],
    parts,
    custom: true,
  }
  state.created.unshift(created)
  emit()
  return created
}

/** Writes an edit back: locally created rows are replaced in place, seeded
    rows are stored as a patch so the registry itself stays untouched. */
export function updateVariant(id: string, input: NewVariantInput): void {
  const state = getStored()
  const existing = snapshot().find((variant) => variant.id === id)
  if (!existing) return
  const parts =
    input.mode === "combination"
      ? [...new Set(input.parts)].slice(0, MAX_COMBINATION_PARTS)
      : []
  const next: EditableVariant = {
    ...existing,
    name: input.name.trim(),
    slug: input.slug.trim().toLowerCase(),
    mode: input.mode,
    control: input.control,
    parts,
  }
  const index = state.created.findIndex((variant) => variant.id === id)
  if (index >= 0) {
    state.created[index] = next
    emit()
    return
  }
  state.patches[id] = { ...next, id, custom: false }
  emit()
}

/** Moves a locally created variant out of the registry. Seeded variants are
    immutable - the caller only offers delete for `custom` rows. */
export function deleteVariant(id: string) {
  const state = getStored()
  state.created = state.created.filter((variant) => variant.id !== id)
  delete state.patches[id]
  if (!state.deleted.includes(id)) state.deleted.push(id)
  emit()
}

/** Solo variants a selection resolves to: the variant itself, or - for a
    combination - the solo variants it bundles (missing parts dropped). */
export function resolveSoloVariants(
  variant: EditableVariant,
  all: EditableVariant[]
): EditableVariant[] {
  if (variant.mode === "solo") return [variant]
  const byId = new Map(all.map((entry) => [entry.id, entry]))
  return variant.parts
    .map((partId) => byId.get(partId))
    .filter((part): part is EditableVariant => part !== undefined)
}

/**
 * Badge label for one picked variant. A solo variant keeps its own name, so
 * two separately picked axes stay two badges («رنگ», «سایز») - they are
 * independent choices, not a combination. Only a combination variant - the
 * explicitly built «رنگ و سایز» entry - bundles its members into one label.
 */
export function variantBadgeLabel(
  variant: EditableVariant,
  all: EditableVariant[]
): string {
  if (variant.mode === "solo") return variant.name
  return resolveSoloVariants(variant, all)
    .map((solo) => solo.name)
    .join(" + ")
}

/** Persian names of a combination's members, for «رنگ + سایز» style lines. */
export function combinationNames(
  variant: EditableVariant,
  all: EditableVariant[]
): string[] {
  return resolveSoloVariants(variant, all).map((part) => part.name)
}

/** Slug shape accepted by the create dialog: latin kebab-case. */
export const VARIANT_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

// ── React bindings ───────────────────────────────────────────────────────────

const listCache: { key: string; result: EditableVariant[] } = {
  key: "",
  result: [],
}

function getCachedList(): EditableVariant[] {
  const key = variantStore.getSnapshot()
  if (listCache.key !== key) {
    listCache.key = key
    listCache.result = snapshot()
  }
  return listCache.result
}

export function useVariantRegistry(): EditableVariant[] {
  return React.useSyncExternalStore(
    variantStore.subscribe,
    getCachedList,
    () => SEED_VARIANTS
  )
}
