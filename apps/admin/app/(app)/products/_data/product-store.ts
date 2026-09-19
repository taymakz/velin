// Local product store - the products area has no backend in this template, so
// deletions, duplicates and status changes made in the admin live in
// localStorage (key below) and are merged over the seeded `products` mock.
//
// Intentionally *no* "use client" directive: the pure helpers and the seeded
// snapshot are import-safe on the server, while the hooks and mutations run in
// client components. Every browser-only access is guarded by `typeof window`,
// and the server snapshot returns the seeds only.

import * as React from "react"

import { createLocalStore } from "@/lib/local-store"
import {
  DEFAULT_ORDER_RULES,
  DEFAULT_SHIPPING,
  DEFAULT_STOCK_POLICY,
  EMPTY_SEO,
  findProductById,
  isLowStock,
  isOutOfStock,
  lowStockThreshold,
  LOW_STOCK_THRESHOLD,
  PRODUCT_BRANDS,
  PRODUCT_CATEGORIES,
  PRODUCT_STATUSES,
  productStatusDotClass,
  productStatusLabels,
  products,
  SALES_CHANNELS,
  SHIPPING_CLASSES,
  statusRank,
  TAX_CLASSES,
  type Product,
  type ProductFieldChange,
  type ProductHistoryEvent,
  type ProductStatus,
  type ProductVariant,
} from "./products"
import type { ProductClassId, OptionValue } from "./product-classes"
import { findProductClass } from "./product-classes"
import { toLatinSlug } from "@workspace/ui/lib/persian-slug"
import { toFaNumber } from "@workspace/ui/lib/format"
import { formatDate } from "@workspace/ui/lib/persian-date"

export type { Product, ProductFieldChange, ProductStatus, ProductVariant }
export {
  findProductById,
  isLowStock,
  isOutOfStock,
  lowStockThreshold,
  LOW_STOCK_THRESHOLD,
  PRODUCT_BRANDS,
  PRODUCT_CATEGORIES,
  PRODUCT_STATUSES,
  productStatusDotClass,
  productStatusLabels,
  statusRank,
}

const STORAGE_KEY = "velin.products.v1"

const ACTOR = "مدیر فروشگاه"

type StoredProduct = Omit<Product, "createdAt" | "updatedAt" | "publishAt"> & {
  createdAt: string
  updatedAt: string
  publishAt: string | null
}

type StoredState = {
  /** Full snapshots of products created in the admin (e.g. duplicates). */
  created: StoredProduct[]
  /** Whole-product overrides for seeded rows, keyed by id. */
  patches: Record<string, StoredProduct>
  deleted: string[]
  /** Monotonic counter for locally created ids, so copies never collide. */
  seq: number
}

const EMPTY_STATE: StoredState = {
  created: [],
  patches: {},
  deleted: [],
  seq: 0,
}

// ── persistence ──────────────────────────────────────────────────────────────

const productStore = createLocalStore<StoredState>({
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
  return productStore.read()
}

/** Persistence + notify, after in-place mutation of the state object. */
function emit() {
  productStore.write(productStore.read())
}

// ── (de)serialization ────────────────────────────────────────────────────────

function revive(storedProduct: StoredProduct): Product {
  // Snapshots written before variants existed carry neither `classId` nor
  // `variants`; fall back to a single-SKU consumable row instead of feeding the
  // variant helpers an undefined array.
  const legacy = storedProduct as Partial<StoredProduct>
  return {
    ...storedProduct,
    classId: legacy.classId ?? "consumable",
    // Every field added after the first snapshot landed needs a default here,
    // otherwise an old local copy would read as undefined all over the page.
    barcode: legacy.barcode ?? null,
    cost: legacy.cost ?? 0,
    shipping: legacy.shipping ?? DEFAULT_SHIPPING,
    taxClass: legacy.taxClass ?? "standard",
    taxInclusive: legacy.taxInclusive ?? true,
    orderRules: legacy.orderRules ?? DEFAULT_ORDER_RULES,
    stockPolicy: legacy.stockPolicy ?? DEFAULT_STOCK_POLICY,
    tags: Array.isArray(legacy.tags) ? legacy.tags : [],
    collections: Array.isArray(legacy.collections) ? legacy.collections : [],
    badges: Array.isArray(legacy.badges) ? legacy.badges : [],
    channels: Array.isArray(legacy.channels) ? legacy.channels : [],
    publishAt: legacy.publishAt ? new Date(legacy.publishAt) : null,
    pricingMode:
      legacy.pricingMode ??
      ((findProductClass(legacy.classId ?? "consumable")?.optionGroups.length ??
        0) > 0
        ? "variable"
        : "simple"),
    variants: Array.isArray(legacy.variants)
      ? legacy.variants.map((variant) => ({
          ...variant,
          barcode: variant.barcode ?? null,
          cost: variant.cost ?? 0,
          weightGrams: variant.weightGrams ?? null,
        }))
      : [],
    nameEn: legacy.nameEn ?? "",
    description: Array.isArray(legacy.description) ? legacy.description : null,
    shortDescription: legacy.shortDescription ?? "",
    seo: { ...EMPTY_SEO, ...legacy.seo },
    reviewList: Array.isArray(legacy.reviewList) ? legacy.reviewList : [],
    relatedIds: Array.isArray(legacy.relatedIds) ? legacy.relatedIds : [],
    upsellIds: Array.isArray(legacy.upsellIds) ? legacy.upsellIds : [],
    classFields:
      legacy.classFields && typeof legacy.classFields === "object"
        ? legacy.classFields
        : {},
    purchaseFields: Array.isArray(legacy.purchaseFields)
      ? legacy.purchaseFields
      : [],
    history: Array.isArray(legacy.history)
      ? legacy.history.map((event) => ({
          ...event,
          at: new Date(event.at),
        }))
      : [],
    features: Array.isArray(legacy.features) ? legacy.features : [],
    trackStock: legacy.trackStock ?? true,
    installmentEnabled: legacy.installmentEnabled ?? false,
    installmentProviders: Array.isArray(legacy.installmentProviders)
      ? legacy.installmentProviders
      : [],
    customValues:
      legacy.customValues && typeof legacy.customValues === "object"
        ? legacy.customValues
        : {},
    gallery: Array.isArray(legacy.gallery)
      ? legacy.gallery.map((item) => ({ ...item, alt: item.alt ?? null }))
      : [],
    createdAt: new Date(storedProduct.createdAt),
    updatedAt: new Date(storedProduct.updatedAt),
  }
}

function dehydrate(product: Product): StoredProduct {
  return {
    ...product,
    // `variants` is a plain array of plain objects, so the spread above is
    // already JSON-safe; only the dates need converting.
    variants: product.variants.map((variant) => ({ ...variant })),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
    publishAt: product.publishAt ? product.publishAt.toISOString() : null,
  }
}

// ── history diffs ────────────────────────────────────────────────────────────

/** Persian label for every path the history can describe. */
const FIELD_LABELS: Record<string, string> = {
  status: "وضعیت",
  price: "قیمت",
  salePrice: "قیمت حراجی",
  cost: "قیمت تمام‌شده",
  stock: "موجودی",
  trackStock: "رهگیری موجودی",
  sku: "شناسه کالا",
  barcode: "بارکد",
  slug: "نشانی",
  name: "نام",
  nameEn: "نام انگلیسی",
  shortDescription: "توضیح کوتاه",
  description: "توضیحات",
  category: "دسته‌بندی",
  brand: "برند",
  classId: "کلاس محصول",
  pricingMode: "حالت قیمت‌گذاری",
  variants: "ترکیب‌ها",
  customValues: "مقادیر سفارشی",
  features: "مشخصات",
  gallery: "گالری",
  image: "تصویر اصلی",
  relatedIds: "محصولات مرتبط",
  upsellIds: "پیشنهاد ارتقا",
  reviewList: "دیدگاه‌ها",
  classFields: "فیلدهای کلاس",
  purchaseFields: "فیلدهای خریدار",
  installmentEnabled: "فروش اقساطی",
  installmentProviders: "سرویس‌های اقساطی",
  tags: "برچسب‌ها",
  collections: "مجموعه‌ها",
  badges: "نشان‌ها",
  publishAt: "زمان انتشار",
  channels: "کانال‌های فروش",
  taxClass: "کلاس مالیات",
  taxInclusive: "قیمت شامل مالیات",
  "shipping.weightGrams": "وزن بسته",
  "shipping.lengthCm": "طول بسته",
  "shipping.widthCm": "عرض بسته",
  "shipping.heightCm": "ارتفاع بسته",
  "shipping.classId": "کلاس ارسال",
  "orderRules.min": "حداقل سفارش",
  "orderRules.max": "حداکثر سفارش",
  "orderRules.step": "پله سفارش",
  "stockPolicy.allowBackorder": "اجازه پیش‌خرید",
  "stockPolicy.hideWhenOutOfStock": "پنهان‌کردن در نبود موجودی",
  "stockPolicy.lowStockThreshold": "آستانه کمبود موجودی",
  "stockPolicy.restockNotify": "اطلاع‌رسانی موجودی",
  "seo.metaTitle": "عنوان متا",
  "seo.metaDescription": "توضیح متا",
  "seo.ogImage": "تصویر OG",
  "seo.canonical": "نشانی کانونیکال",
  "seo.noindex": "حذف از نتایج جستجو",
  "seo.focusKeyword": "کلمه کلیدی",
  "seo.enTitle": "عنوان متا (EN)",
  "seo.enDescription": "توضیح متا (EN)",
}

/** Objects the diff walks into instead of showing as one opaque row. */
const NESTED_FIELDS = new Set(["shipping", "orderRules", "stockPolicy", "seo"])

/** Store the previous value only while it stays cheap to keep - a gallery of
    inline data URLs is the one payload that can blow the quota. */
const RESTORE_SIZE_LIMIT = 20_000
const CLEARED = "-"

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    !(value instanceof Date)
  )
}

/** Structural comparison - the patch values are plain JSON by construction. */
function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime()
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => sameValue(item, b[i]))
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)])
    for (const key of keys) {
      if (!sameValue(a[key], b[key])) return false
    }
    return true
  }
  return false
}

function jsonSize(value: unknown): number {
  try {
    return JSON.stringify(value)?.length ?? 0
  } catch {
    return Number.POSITIVE_INFINITY
  }
}

const COUNT_LABELS: Record<string, string> = {
  variants: "ترکیب",
  gallery: "رسانه",
  description: "بلوک",
  tags: "برچسب",
  collections: "مجموعه",
  badges: "نشان",
  features: "مشخصه",
  purchaseFields: "فیلد",
  reviewList: "دیدگاه",
  relatedIds: "محصول",
  upsellIds: "محصول",
  installmentProviders: "سرویس",
}

/** Renders one value for the history row: numbers as Toman/gram/cm, lists as
    counts, long text clipped. */
function formatChangeValue(path: string, value: unknown): string {
  if (value == null) return CLEARED
  if (typeof value === "boolean") return value ? "روشن" : "خاموش"
  if (value instanceof Date) return formatDate(value, "yyyy/MM/dd HH:mm")
  if (path === "status") {
    return productStatusLabels[value as ProductStatus] ?? String(value)
  }
  if (path === "shipping.classId") {
    return (
      SHIPPING_CLASSES.find((item) => item.id === value)?.label ?? String(value)
    )
  }
  if (path === "taxClass") {
    return TAX_CLASSES.find((item) => item.id === value)?.label ?? String(value)
  }
  if (path === "channels") {
    const list = Array.isArray(value) ? value : []
    if (list.length === 0) return CLEARED
    return list
      .map(
        (id) => SALES_CHANNELS.find((channel) => channel.id === id)?.label ?? id
      )
      .join("، ")
  }
  if (Array.isArray(value)) {
    const unit = COUNT_LABELS[path]
    return `${toFaNumber(value.length)}${unit ? ` ${unit}` : " مورد"}`
  }
  if (typeof value === "number") {
    if (path === "price" || path === "salePrice" || path === "cost") {
      return value === 0 ? CLEARED : `${toFaNumber(value)} تومان`
    }
    if (path.endsWith("weightGrams")) return `${toFaNumber(value)} گرم`
    if (path.endsWith("Cm")) return `${toFaNumber(value)} سانتی‌متر`
    return toFaNumber(value)
  }
  if (typeof value === "string") {
    const text = value.trim()
    if (text === "") return CLEARED
    return text.length > 48 ? `${text.slice(0, 48)}…` : text
  }
  return "…"
}

/** Headline verb for a diff - keeps the specialised wording the list had. */
function historyActionFor(
  changes: ProductFieldChange[],
  current: Product
): string {
  const paths = new Set(changes.map((change) => change.path))
  if (paths.size === 1 && paths.has("status")) return "تغییر وضعیت"
  if (paths.has("variants")) return "به‌روزرسانی ترکیب‌ها"
  if ([...paths].every((path) => path === "price" || path === "salePrice")) {
    return "تغییر قیمت"
  }
  if ([...paths].every((path) => path === "gallery" || path === "image")) {
    return "به‌روزرسانی گالری"
  }
  if (paths.size === 0) return "ویرایش محصول"
  // A new draft going live through the scheduler is worth naming.
  if (
    paths.has("publishAt") &&
    current.status === "draft" &&
    paths.size === 1
  ) {
    return "زمان‌بندی انتشار"
  }
  return "ویرایش محصول"
}

/**
 * Field-level diff of one patch: one entry per changed leaf, plus the previous
 * top-level values that «بازگردانی» replays. Sub-diffs of the nested setup
 * objects (shipping, order rules, stock policy, SEO) are flattened to dotted
 * paths so a weight edit does not read as «ارسال» changed.
 */
function collectChanges(
  current: Product,
  patch: Record<string, unknown>
): {
  changes: ProductFieldChange[]
  restore: Record<string, unknown>
  restorable: boolean
} {
  const changes: ProductFieldChange[] = []
  const restore: Record<string, unknown> = {}
  let restorable = true
  const before = current as unknown as Record<string, unknown>

  for (const [key, next] of Object.entries(patch)) {
    if (next === undefined) continue
    const previous = before[key]
    if (sameValue(previous, next)) continue
    if (
      NESTED_FIELDS.has(key) &&
      isPlainObject(previous) &&
      isPlainObject(next)
    ) {
      for (const [sub, subNext] of Object.entries(next)) {
        const subPrevious = previous[sub]
        if (sameValue(subPrevious, subNext)) continue
        const path = `${key}.${sub}`
        changes.push({
          path,
          label: FIELD_LABELS[path] ?? `${FIELD_LABELS[key] ?? key} · ${sub}`,
          before: formatChangeValue(path, subPrevious),
          after: formatChangeValue(path, subNext),
        })
      }
    } else {
      const beforeText = formatChangeValue(key, previous)
      // Same length, different content - a reorder, a caption or a renamed
      // row. «۳ رسانه → ۳ رسانه» would read as no change at all, so say so.
      const sameCount =
        Array.isArray(previous) &&
        Array.isArray(next) &&
        previous.length === next.length
      changes.push({
        path: key,
        label: FIELD_LABELS[key] ?? key,
        before: beforeText,
        after: sameCount
          ? `${formatChangeValue(key, next)} · ویرایش‌شده`
          : formatChangeValue(key, next),
      })
    }
    if (jsonSize(previous) <= RESTORE_SIZE_LIMIT) restore[key] = previous
    else restorable = false
  }

  return { changes, restore, restorable }
}

const COALESCE_MS = 60_000

/**
 * Appends an event, merging it into the previous one when it is the same kind
 * of edit to the same fields inside a minute - so typing a price leaves one
 * history row (and one undo step) instead of seven.
 */
function appendEvent(
  history: ProductHistoryEvent[],
  next: ProductHistoryEvent
): ProductHistoryEvent[] {
  const last = history[history.length - 1]
  const mergeable =
    last != null &&
    last.changes != null &&
    last.changes.length > 0 &&
    last.action === next.action &&
    next.at.getTime() - last.at.getTime() <= COALESCE_MS &&
    last.changes.length === next.changes?.length &&
    last.changes.every((change) =>
      next.changes?.some((other) => other.path === change.path)
    )
  if (mergeable) {
    // The oldest undo target wins: restoring a burst should land before the
    // first keystroke, not in the middle of it.
    const restore =
      last.restore && next.restore
        ? { ...next.restore, ...last.restore }
        : undefined
    history[history.length - 1] = {
      ...next,
      id: last.id,
      ...(restore ? { restore } : {}),
    }
    return history
  }
  return [...history, next]
}

// ── public API ───────────────────────────────────────────────────────────────

/** Seed product merged with its local patch, or the seed untouched. */
function applyPatch(seed: Product): Product {
  const patch = getStored().patches[seed.id]
  if (!patch) return seed
  return { ...revive(patch), id: seed.id }
}

/** How the store is seeded for the server pass (and the `deleted`-free view). */
function seedSnapshot(): Product[] {
  return [...products].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
  )
}

/** Every visible product, newest first. Server snapshot = seeds only. */
export function listEditableProducts(): Product[] {
  if (typeof window === "undefined") return seedSnapshot()
  const state = getStored()
  const deleted = new Set(state.deleted)
  const rows: Product[] = []
  for (const seed of products) {
    if (deleted.has(seed.id)) continue
    rows.push(applyPatch(seed))
  }
  for (const createdProduct of state.created) {
    if (!deleted.has(createdProduct.id)) rows.push(revive(createdProduct))
  }
  return rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

/** Seed lookup by id. Server-safe. */
export function findSeedProduct(id: string): Product | undefined {
  return findProductById(id)
}

/** Seed product merged with its local patch, or a locally created one. */
export function getEditableProduct(id: string): Product | undefined {
  const state = getStored()
  const created = state.created.find((p) => p.id === id)
  if (created) return revive(created)
  const seed = findProductById(id)
  if (!seed) return undefined
  if (state.deleted.includes(id)) return undefined
  return applyPatch(seed)
}

function replaceProduct(id: string, next: Product) {
  const state = getStored()
  const snapshot = dehydrate(next)
  const createdIndex = state.created.findIndex((p) => p.id === id)
  if (createdIndex >= 0) {
    state.created[createdIndex] = snapshot
    return
  }
  state.patches[id] = snapshot
}

/** Slug uniqueness across seeds, local creations and patched rows. */
export function productSlugTaken(slug: string, exceptId?: string): boolean {
  const needle = slug.trim().toLowerCase()
  if (!needle) return false
  if (
    products.some(
      (p) => p.id !== exceptId && p.slug.trim().toLowerCase() === needle
    )
  )
    return true
  if (typeof window === "undefined") return false
  const state = getStored()
  return (
    state.created.some(
      (p) => p.id !== exceptId && p.slug.trim().toLowerCase() === needle
    ) ||
    Object.values(state.patches).some(
      (p) => p.id !== exceptId && p.slug.trim().toLowerCase() === needle
    )
  )
}

/** Slug shape accepted by the create form: latin kebab-case, no edge dashes. */
export const PRODUCT_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export type NewProductInput = {
  name: string
  nameEn: string
  slug: string
  category: string
  /** Null means "no brand". */
  brand: string | null
  classId: ProductClassId
}

/** Creates a draft product from the create form. Variants, pricing and
    stock are filled in on the detail page - a fresh draft starts empty. */
export function createProduct(input: NewProductInput): Product {
  const state = getStored()
  state.seq += 1
  const seq = state.seq
  const now = new Date()
  const id = `prd-new-${seq}`
  const product: Product = {
    id,
    sku: `VLN-N${1000 + seq}`,
    barcode: null,
    slug: input.slug.trim().toLowerCase(),
    name: input.name.trim(),
    nameEn: input.nameEn.trim(),
    image: `https://picsum.photos/seed/velin-new-${seq}/160/160`,
    category: input.category,
    brand: input.brand ?? "",
    classId: input.classId,
    pricingMode:
      (findProductClass(input.classId)?.optionGroups.length ?? 0) > 0
        ? "variable"
        : "simple",
    variants: [],
    price: 0,
    salePrice: null,
    cost: 0,
    stock: 0,
    status: "draft",
    description: null,
    shortDescription: "",
    seo: EMPTY_SEO,
    shipping: DEFAULT_SHIPPING,
    taxClass: "standard",
    taxInclusive: true,
    orderRules: DEFAULT_ORDER_RULES,
    stockPolicy: DEFAULT_STOCK_POLICY,
    tags: [],
    collections: [],
    badges: [],
    publishAt: null,
    channels: [],
    reviewList: [],
    relatedIds: [],
    upsellIds: [],
    classFields: {},
    purchaseFields: [],
    history: [
      {
        id: `h-${now.getTime()}`,
        at: now,
        actor: "مدیر فروشگاه",
        action: "ایجاد محصول",
      },
    ],
    features: [],
    installmentEnabled: false,
    installmentProviders: [],
    customValues: {},
    trackStock: true,
    gallery: [1, 2, 3].map((n) => ({
      id: `med-new-${seq}-${n}`,
      kind: "image" as const,
      src: `https://picsum.photos/seed/velin-new-${seq}-${n}/640/640`,
      poster: null,
      alt: null,
    })),
    rating: 0,
    reviews: 0,
    sales: 0,
    views: 0,
    createdAt: now,
    updatedAt: now,
  }
  state.created.unshift(dehydrate(product))
  emit()
  return product
}

/** Merges a partial update into any product (seed or local) and bumps
    updatedAt. Variant/price/stock edits on the detail page flow through here
    and stay reactive through `useEditableProduct`.

    Every patch is diffed field by field and appended to the product history as
    one event (see `collectChanges`), which is what makes the history readable
    and each row undoable through `restoreProductEvent`. Pass `action` to name
    the edit yourself - used by the restore path. */
export function patchProduct(
  id: string,
  patch: Partial<Omit<Product, "id">>,
  options?: { action?: string; detail?: string }
) {
  const current = getEditableProduct(id)
  if (!current) return
  const now = new Date()
  const { changes, restore, restorable } = collectChanges(
    current,
    patch as Record<string, unknown>
  )
  let history = current.history
  if (changes.length > 0) {
    const labels = changes.map((change) => change.label)
    const detail =
      options?.detail ??
      (labels.length > 3
        ? `${labels.slice(0, 3).join("، ")} و ${toFaNumber(labels.length - 3)} مورد دیگر`
        : labels.join("، "))
    history = appendEvent(history, {
      id: `h-${now.getTime()}-${history.length}`,
      at: now,
      actor: ACTOR,
      action: options?.action ?? historyActionFor(changes, current),
      detail,
      changes,
      ...(restorable ? { restore } : null),
    })
  }
  replaceProduct(id, {
    ...current,
    ...patch,
    history: history.slice(-50),
    updatedAt: now,
  })
  emit()
}

/**
 * Undo one history event: replays the previous values it captured onto the
 * current row and logs that as its own (undoable) edit. Returns false when the
 * event carries no diff or its previous values were too big to keep.
 */
export function restoreProductEvent(
  productId: string,
  eventId: string
): boolean {
  const product = getEditableProduct(productId)
  if (!product) return false
  const event = product.history.find((item) => item.id === eventId)
  if (!event?.restore || Object.keys(event.restore).length === 0) return false
  patchProduct(productId, event.restore as Partial<Omit<Product, "id">>, {
    action: "بازگردانی",
    detail: `بازگردانی «${event.action}»`,
  })
  return true
}

/** Recomputes the row-level pure price, best deal and stock from a
    combination list and persists the whole set - every variant edit on the
    detail page funnels through here so the row derived fields never drift. */
export function applyVariants(product: Product, variants: ProductVariant[]) {
  const price = Math.min(...variants.map((v) => v.price))
  const stock = variants.reduce((sum, v) => sum + v.stock, 0)
  const deals = variants.map((v) => v.salePrice ?? v.price)
  const best = Math.min(...deals)
  patchProduct(product.id, {
    variants,
    price,
    stock,
    salePrice: best < price ? best : null,
  })
}

/** Creates a new option value inside one group for a single product -
    e.g. «آبی روشن» for رنگ. Stored on the product (not the shared class),
    so other products are unaffected. Returns the created value. */
export function addProductOptionValue(
  productId: string,
  groupId: string,
  label: string
): OptionValue | null {
  const product = getEditableProduct(productId)
  if (!product) return null
  const trimmed = label.trim()
  if (!trimmed) return null
  const group = findProductClass(product.classId)?.optionGroups.find(
    (g) => g.id === groupId
  )
  const taken = new Set([
    ...(group?.values.map((v) => v.id) ?? []),
    ...(product.customValues?.[groupId] ?? []).map((v) => v.id),
  ])
  const base =
    toLatinSlug(trimmed)
      .replace(/[^a-z0-9-]/g, "")
      .slice(0, 24) || "custom"
  let id = `c-${base}`
  for (let n = 2; taken.has(id); n++) id = `c-${base}-${n}`
  const value = { id, label: trimmed }
  patchProduct(productId, {
    customValues: {
      ...product.customValues,
      [groupId]: [...(product.customValues?.[groupId] ?? []), value],
    },
  })
  return value
}

/** Moves one product to the trash, dropping its local snapshot. */
export function deleteProduct(id: string) {
  const state = getStored()
  state.created = state.created.filter((p) => p.id !== id)
  delete state.patches[id]
  if (!state.deleted.includes(id)) state.deleted.push(id)
  emit()
}

/** Duplicates a product (seed or local) as a fresh draft copy. */
export function duplicateProduct(id: string): Product | undefined {
  const source = getEditableProduct(id)
  if (!source) return undefined
  const state = getStored()
  state.seq += 1
  const seq = state.seq
  const now = new Date()
  const nextId = `prd-dup-${seq}`
  const nextSku = `VLN-D${1000 + seq}`
  const copy: Product = {
    ...source,
    id: nextId,
    sku: nextSku,
    barcode: null,
    slug: `velin-dup-${seq}`,
    name: `${source.name} (کپی)`,
    status: "draft",
    sales: 0,
    views: 0,
    reviews: 0,
    // A copy starts unscheduled and unlisted - the seller decides again.
    publishAt: null,
    channels: [],
    // …and with its own history, so nothing here can undo a change that was
    // made to the original.
    history: [
      {
        id: `h-${now.getTime()}`,
        at: now,
        actor: ACTOR,
        action: `ایجاد محصول (کپی از «${source.name}»)`,
      },
    ],
    // Variants are copied with the new product's ids so the copy is not
    // pointing at the original's combinations.
    variants: source.variants.map((variant, index) => ({
      ...variant,
      id: `${nextId}-v${index + 1}`,
      sku: `${nextSku}-${Object.values(variant.optionValueIds)
        .map((valueId) => valueId.toUpperCase())
        .join("-")}`,
      // Barcodes are unique per unit, so a copy starts unlabelled.
      barcode: null,
    })),
    createdAt: now,
    updatedAt: now,
  }
  state.created.unshift(dehydrate(copy))
  emit()
  return copy
}

/** Status change for one or more products. */
export function setProductStatus(ids: string[], status: ProductStatus) {
  if (ids.length === 0) return
  const state = getStored()
  const now = new Date()
  const targets = new Set(ids)
  // `replaceProduct` below never touches `deleted`, so one snapshot is enough -
  // and it keeps the per-seed check O(1) instead of rescanning the array.
  const deleted = new Set(state.deleted)
  for (const seed of products) {
    if (!targets.has(seed.id)) continue
    if (deleted.has(seed.id)) continue
    replaceProduct(seed.id, {
      ...applyPatch(seed),
      status,
      updatedAt: now,
    })
  }
  for (const createdProduct of state.created) {
    if (!targets.has(createdProduct.id)) continue
    replaceProduct(createdProduct.id, {
      ...revive(createdProduct),
      status,
      updatedAt: now,
    })
  }
  emit()
}

/** Flips a single product between published and archived. */
export function toggleProductPublished(id: string) {
  const product = getEditableProduct(id)
  if (!product) return
  setProductStatus(
    [id],
    product.status === "published" ? "archived" : "published"
  )
}

// ── React bindings ───────────────────────────────────────────────────────────

// getSnapshot must stay referentially stable between store mutations, so
// results are cached per revision - recomputing fresh objects on every call
// would re-render subscribers in a loop.
const listCache: { key: string; result: Product[] } = {
  key: "",
  result: [],
}

// The hydration pass reads this before any browser-only access, so it must be
// a single stable identity: the seeds, computed once.
const SEED_SNAPSHOT: Product[] = seedSnapshot()

function getCachedList(): Product[] {
  const key = productStore.getSnapshot()
  if (listCache.key !== key) {
    listCache.key = key
    listCache.result = listEditableProducts()
  }
  return listCache.result
}

const productCache = new Map<
  string,
  { key: string; result: Product | undefined }
>()

function getCachedProduct(
  key: string,
  resolve: (key: string) => Product | undefined
): Product | undefined {
  const revision = productStore.getSnapshot()
  const hit = productCache.get(key)
  if (hit && hit.key === revision) return hit.result
  const result = resolve(key)
  productCache.set(key, { key: revision, result })
  // Only live ids stay cached - navigation never grows this without bound.
  if (productCache.size > 8) {
    const oldest = productCache.keys().next()
    if (!oldest.done) productCache.delete(oldest.value)
  }
  return result
}

export function useEditableProductList() {
  return React.useSyncExternalStore(
    productStore.subscribe,
    getCachedList,
    () => SEED_SNAPSHOT
  )
}

export function useEditableProduct(id: string) {
  return React.useSyncExternalStore(
    productStore.subscribe,
    () => getCachedProduct(id, getEditableProduct),
    () => undefined
  )
}
