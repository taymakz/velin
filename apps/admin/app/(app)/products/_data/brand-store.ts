// Local brand registry - the houses a product can wear. A brand carries three
// things: a Persian title («سامسونگ»), an English title («Samsung») and a
// Latin kebab-case slug (`samsung`), which the add form derives from the
// English title by default.
//
// The seeded entries mirror the mock catalog's allow-list (`PRODUCT_BRANDS` in
// products.ts) so the registry and the generated catalog never disagree about
// which brands exist. Brands created in the admin live in localStorage and are
// the only ones that can be deleted; seeded rows stay immutable.
//
// Intentionally *no* "use client" directive: the pure helpers and the seeded
// snapshot are import-safe on the server, while the hooks and mutations run in
// client components. Browser-only access is guarded by `typeof window`.

import * as React from "react"

import { createLocalStore } from "@/lib/local-store"

/** A brand logo. Brands only take SVG, and the file is inlined as a data URL
    so the registry stays a single self-contained local record. */
export type BrandLogo = {
  dataUrl: string
  /** Original file name, shown in the upload list. */
  name: string
  /** Bytes. */
  size: number
}

export type Brand = {
  id: string
  /** Persian display title, e.g. «سامسونگ». */
  name: string
  /** English title the slug is derived from, e.g. `Samsung`. */
  nameEn: string
  /** Latin kebab-case key used in URLs and filters, e.g. `samsung`. */
  slug: string
  /** Null until a logo is uploaded. */
  logo: BrandLogo | null
  /** True when created in the admin - only these can be deleted. */
  custom: boolean
}

export type NewBrandInput = {
  name: string
  nameEn: string
  slug: string
  logo: BrandLogo | null
}

/** Slug shape accepted by the add form: latin kebab-case, no edge dashes. */
export const BRAND_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const STORAGE_KEY = "velin.brands.v1"

type StoredState = {
  created: Brand[]
  /** Whole-row overrides for seeded brands, keyed by id. */
  patches: Record<string, Brand>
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

/**
 * Seeded brands as `[Persian title, English title, slug]`, in the same order
 * and covering the same names as the catalog's `PRODUCT_BRANDS`.
 */
const SEED_BRANDS: readonly (readonly [string, string, string])[] = [
  // Devices and computer hardware.
  ["اپل", "Apple", "apple"],
  ["سامسونگ", "Samsung", "samsung"],
  ["شیائومی", "Xiaomi", "xiaomi"],
  ["سونی", "Sony", "sony"],
  ["ایسوس", "ASUS", "asus"],
  ["لنوو", "Lenovo", "lenovo"],
  ["انکر", "Anker", "anker"],
  ["لاجیتک", "Logitech", "logitech"],
  // Software publishers.
  ["مایکروسافت", "Microsoft", "microsoft"],
  ["ادوبی", "Adobe", "adobe"],
  ["کسپرسکی", "Kaspersky", "kaspersky"],
  // Subscription services.
  ["نتفلیکس", "Netflix", "netflix"],
  ["اسپاتیفای", "Spotify", "spotify"],
  ["گوگل", "Google", "google"],
  // Apparel houses.
  ["نایک", "Nike", "nike"],
  ["آدیداس", "Adidas", "adidas"],
  ["پوما", "Puma", "puma"],
  ["لیوایز", "Levi's", "levis"],
  ["زارا", "Zara", "zara"],
  // Consumable suppliers.
  ["انرژایزر", "Energizer", "energizer"],
  ["دوراسل", "Duracell", "duracell"],
  ["اچ‌پی", "HP", "hp"],
  ["کانن", "Canon", "canon"],
]

/** Seed rows, keyed by slug so ids survive a reorder of the list above. */
const SEED_BRANDS_ROWS: Brand[] = SEED_BRANDS.map(([name, nameEn, slug]) => ({
  id: `brand-${slug}`,
  name,
  nameEn,
  slug,
  logo: null,
  custom: false,
}))

// ── persistence ──────────────────────────────────────────────────────────────

const brandStore = createLocalStore<StoredState>({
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
  return brandStore.read()
}

/** Persistence + notify, after in-place mutation of the state object. */
function emit() {
  brandStore.write(brandStore.read())
}

// ── public API ───────────────────────────────────────────────────────────────

function snapshot(): Brand[] {
  const state = typeof window === "undefined" ? EMPTY_STATE : getStored()
  const deleted = new Set(state.deleted)
  const seeds = SEED_BRANDS_ROWS.map((seed) => {
    const patch = state.patches[seed.id]
    return patch ? { ...patch, id: seed.id, custom: false } : seed
  })
  return [...seeds, ...state.created.filter((brand) => !deleted.has(brand.id))]
}

/** Seeded brands + locally created ones, in registry-then-newest order. */
export function listBrands(): Brand[] {
  return snapshot()
}

/** Case-insensitive uniqueness check on the slug. */
export function brandSlugTaken(slug: string, exceptId?: string): boolean {
  const needle = slug.trim().toLowerCase()
  if (!needle) return false
  return snapshot().some(
    (brand) =>
      brand.id !== exceptId && brand.slug.trim().toLowerCase() === needle
  )
}

/** Case-insensitive uniqueness check across both titles - the same house can't
    be added twice under its Persian or its English name. */
export function brandTitleTaken(title: string, exceptId?: string): boolean {
  const needle = title.trim().toLowerCase()
  if (!needle) return false
  return snapshot().some(
    (brand) =>
      brand.id !== exceptId &&
      (brand.name.trim().toLowerCase() === needle ||
        brand.nameEn.trim().toLowerCase() === needle)
  )
}

/** Creates a locally stored brand and returns it. */
export function createBrand(input: NewBrandInput): Brand {
  const state = getStored()
  state.seq += 1
  const created: Brand = {
    id: `brand-local-${state.seq}`,
    name: input.name.trim(),
    nameEn: input.nameEn.trim(),
    slug: input.slug.trim().toLowerCase(),
    logo: input.logo,
    custom: true,
  }
  state.created.unshift(created)
  emit()
  return created
}

/** Writes an edit back: locally created rows are replaced in place, seeded
    rows are stored as a patch so the registry itself stays untouched. */
export function updateBrand(id: string, input: NewBrandInput): void {
  const state = getStored()
  const existing = snapshot().find((brand) => brand.id === id)
  if (!existing) return
  const next: Brand = {
    ...existing,
    name: input.name.trim(),
    nameEn: input.nameEn.trim(),
    slug: input.slug.trim().toLowerCase(),
    logo: input.logo,
  }
  const index = state.created.findIndex((brand) => brand.id === id)
  if (index >= 0) {
    state.created[index] = next
    emit()
    return
  }
  state.patches[id] = { ...next, id, custom: false }
  emit()
}

/** Removes a locally created brand. Seeded brands are immutable - the caller
    only offers delete for `custom` rows. */
export function deleteBrand(id: string) {
  const state = getStored()
  state.created = state.created.filter((brand) => brand.id !== id)
  delete state.patches[id]
  if (!state.deleted.includes(id)) state.deleted.push(id)
  emit()
}

// ── React bindings ───────────────────────────────────────────────────────────

const listCache: { key: string; result: Brand[] } = { key: "", result: [] }

function getCachedList(): Brand[] {
  const key = brandStore.getSnapshot()
  if (listCache.key !== key) {
    listCache.key = key
    listCache.result = snapshot()
  }
  return listCache.result
}

export function useBrandRegistry(): Brand[] {
  return React.useSyncExternalStore(
    brandStore.subscribe,
    getCachedList,
    () => SEED_BRANDS_ROWS
  )
}
