// Local class registry - extends the seeded `PRODUCT_CLASSES` with classes
// created (and edited) in the admin. Seeded classes stay immutable as registry
// entries; edits to them are stored as local patches, and deletions as a
// hidden-id list.
//
// A class carries the variant AXES it varies on, plus the registry variant IDS
// it was built from. The two are not the same thing: `optionGroups` is the
// flattened, deduplicated axis list the product generator needs (a combination
// expands into its members), while `variantIds` is what the admin actually
// picked - one entry per selection, so a combination stays a single entry and
// can be shown as one badge («رنگ + سایز») instead of two loose axes.
//
// Intentionally *no* "use client" directive: the pure helpers and the seeded
// snapshot are import-safe on the server, while the hooks and mutations run in
// client components. Browser-only access is guarded by `typeof window`.

import * as React from "react"

import { createLocalStore } from "@/lib/local-store"
import {
  PRODUCT_CLASSES,
  type OptionValue,
  type ProductClass,
  type VariantControl,
} from "./product-classes"

/** One variant axis of a class, tied back to its registry variant. */
export type ClassAxis = {
  /** Registry variant id (for a combination's member, the solo variant's id). */
  id: string
  /** Persian display name, e.g. «رنگ». */
  name: string
  /** English slug of the registry variant, e.g. `color`. */
  slug: string
  control: VariantControl
  values: OptionValue[]
}

/** A class row as the admin sees it: the seeded registry plus local edits. */
export type EditableProductClass = {
  id: string
  /** Persian family noun, e.g. «پوشاک» - never a fulfilment word. */
  name: string
  fulfilment: ProductClass["fulfilment"]
  /** Empty = the class has no variants (single-SKU products). */
  optionGroups: ClassAxis[]
  /** Registry variant ids as picked, in picker order. A combination appears
      here once, not as its members. */
  variantIds: string[]
  description: string
  /** True when created in the admin - seeded rows only ever get patched. */
  custom: boolean
}

export type NewClassInput = {
  name: string
  fulfilment: ProductClass["fulfilment"]
  description: string
  optionGroups: ClassAxis[]
  variantIds: string[]
}

// v3: rows gained `variantIds` (the picked registry variants), which the table
// needs to keep «رنگ» + «سایز» apart from the «رنگ و سایز» combination. Older
// rows can't be migrated faithfully, so a key bump is enough.
const STORAGE_KEY = "velin.classes.v3"

type StoredState = {
  created: EditableProductClass[]
  /** Whole-row overrides for seeded classes, keyed by id. */
  patches: Record<string, EditableProductClass>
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

const classStore = createLocalStore<StoredState>({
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
  return classStore.read()
}

/** Persistence + notify, after in-place mutation of the state object. */
function emit() {
  classStore.write(classStore.read())
}

// ── public API ───────────────────────────────────────────────────────────────

/** Seeded classes mapped onto the editable shape - axis ids are the registry
    variant ids (`opt-<type>`), so the edit dialog can preselect them. Seeds
    list each axis as its own pick: the registry's combinations are opt-in. */
const SEED_CLASSES: EditableProductClass[] = PRODUCT_CLASSES.map((cls) => {
  const optionGroups = cls.optionGroups.map((group) => ({
    id: `opt-${group.type}`,
    name: group.label,
    slug: group.type,
    control: (group.type === "color" ? "color" : "select") as VariantControl,
    values: group.values.map((value) => ({ ...value })),
  }))
  return {
    id: cls.id,
    name: cls.name,
    fulfilment: cls.fulfilment,
    description: cls.description,
    optionGroups,
    variantIds: optionGroups.map((axis) => axis.id),
    custom: false,
  }
})

function snapshot(): EditableProductClass[] {
  const state = typeof window === "undefined" ? EMPTY_STATE : getStored()
  const deleted = new Set(state.deleted)
  const seeds = SEED_CLASSES.map((seed) => {
    const patch = state.patches[seed.id]
    return patch ? { ...patch, id: seed.id, custom: false } : seed
  })
  return [...seeds, ...state.created.filter((cls) => !deleted.has(cls.id))]
}

/** Seeded registry + locally created classes, in registry-then-newest order. */
export function listEditableClasses(): EditableProductClass[] {
  return snapshot()
}

/** Case-insensitive uniqueness check on the Persian name. */
export function classNameTaken(name: string, exceptId?: string): boolean {
  const needle = name.trim().toLowerCase()
  if (!needle) return false
  return snapshot().some(
    (cls) => cls.id !== exceptId && cls.name.trim().toLowerCase() === needle
  )
}

function toRow(
  base: EditableProductClass,
  input: NewClassInput
): EditableProductClass {
  return {
    ...base,
    name: input.name.trim(),
    fulfilment: input.fulfilment,
    description: input.description.trim(),
    optionGroups: input.optionGroups.map((axis) => ({
      ...axis,
      values: axis.values.map((value) => ({ ...value })),
    })),
    variantIds: [...input.variantIds],
  }
}

/** Creates a locally stored class and returns it. */
export function createProductClass(input: NewClassInput): EditableProductClass {
  const state = getStored()
  state.seq += 1
  const created = toRow(
    {
      id: `cls-local-${state.seq}`,
      name: input.name,
      fulfilment: input.fulfilment,
      description: input.description,
      optionGroups: [],
      variantIds: [],
      custom: true,
    },
    input
  )
  state.created.unshift(created)
  emit()
  return created
}

/** Writes an edit back: locally created rows are replaced in place, seeded
    rows are stored as a patch so the registry itself stays untouched. */
export function updateProductClass(id: string, input: NewClassInput): void {
  const state = getStored()
  const existing = snapshot().find((cls) => cls.id === id)
  if (!existing) return
  const next = toRow(existing, input)
  const index = state.created.findIndex((cls) => cls.id === id)
  if (index >= 0) {
    state.created[index] = next
    emit()
    return
  }
  state.patches[id] = { ...next, id, custom: false }
  emit()
}

/** Moves a class out of the registry (seeded rows are hidden, not unseeded). */
export function deleteProductClass(id: string) {
  const state = getStored()
  state.created = state.created.filter((cls) => cls.id !== id)
  delete state.patches[id]
  if (!state.deleted.includes(id)) state.deleted.push(id)
  emit()
}

// ── React bindings ───────────────────────────────────────────────────────────

const listCache: { key: string; result: EditableProductClass[] } = {
  key: "",
  result: [],
}

function getCachedList(): EditableProductClass[] {
  const key = classStore.getSnapshot()
  if (listCache.key !== key) {
    listCache.key = key
    listCache.result = snapshot()
  }
  return listCache.result
}

export function useClassRegistry(): EditableProductClass[] {
  return React.useSyncExternalStore(
    classStore.subscribe,
    getCachedList,
    () => SEED_CLASSES
  )
}
