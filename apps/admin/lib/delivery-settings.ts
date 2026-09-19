/* Delivery (shipping) methods for the ecommerce dashboard: a flexible,
   admin-managed list - add, remove and configure each courier. No backend
   yet, so this sits on lib/local-store.ts - localStorage-backed with
   pub-sub and cross-tab sync so the page reads through
   useSyncExternalStore. Amounts stay strings (digits-only) to keep the
   inputs controlled without NaN juggling. Coverage is stored as ids and
   resolved against the bundled province dataset; a null province means
   nationwide. */

import { persianProvinces } from "@workspace/ui/lib/persian-provinces"

import { createLocalStore } from "./local-store"

export const DELIVERY_CARRIERS = [
  "velinpost",
  "tipax",
  "post",
  "alopeik",
  "snap",
  "tapsi",
] as const
export type DeliveryCarrier = (typeof DELIVERY_CARRIERS)[number]

export const CARRIER_LABELS: Record<DeliveryCarrier, string> = {
  velinpost: "پست ولین",
  tipax: "تیپاکس",
  post: "پست ایران",
  alopeik: "الوپیک",
  snap: "اسنپ",
  tapsi: "تپسی",
}

export const DELIVERY_PAYMENTS = ["online", "cod", "both"] as const
export type DeliveryPayment = (typeof DELIVERY_PAYMENTS)[number]

export const DELIVERY_PAYMENT_LABELS: Record<DeliveryPayment, string> = {
  online: "آنلاین",
  cod: "پرداخت درب منزل",
  both: "هر دو",
}

/** One covered area: a province plus its covered cities. An empty city
    list means the whole province. */
export interface CoverageEntry {
  provinceId: number
  cityIds: number[]
}

export interface DeliveryMethod {
  id: string
  carrier: DeliveryCarrier
  enabled: boolean
  /** هزینه ارسال. */
  price: string
  /** حداقل مبلغ سفارش برای این روش. */
  minPrice: string
  payment: DeliveryPayment
  /** Covered areas. Empty = nationwide. */
  coverage: CoverageEntry[]
}

export interface DeliverySettings {
  methods: DeliveryMethod[]
}

const STORAGE_KEY = "delivery-settings"

function makeMethod(
  id: string,
  carrier: DeliveryCarrier,
  overrides: Partial<Omit<DeliveryMethod, "id" | "carrier">> = {}
): DeliveryMethod {
  return {
    id,
    carrier,
    enabled: true,
    price: "",
    minPrice: "0",
    payment: "both",
    coverage: [],
    ...overrides,
  }
}

export function createDeliveryMethod(carrier: DeliveryCarrier): DeliveryMethod {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `m-${Date.now()}-${Math.floor(Math.random() * 1e6)}`
  return makeMethod(id, carrier)
}

export const defaultDeliverySettings: DeliverySettings = {
  methods: [
    makeMethod("seed-velinpost", "velinpost", { price: "30000" }),
    makeMethod("seed-tipax", "tipax", {
      price: "65000",
      payment: "online",
    }),
    makeMethod("seed-post", "post", { price: "45000" }),
  ],
}

const deliveryStore = createLocalStore<DeliverySettings>({
  storageKey: STORAGE_KEY,
  fallback: defaultDeliverySettings,
  parse: (raw) => {
    if (typeof raw !== "object" || raw === null) return null
    const parsed = raw as Partial<DeliverySettings>
    if (!Array.isArray(parsed.methods)) return null
    const methods = parsed.methods
      .map((method, index) => asMethod(method, index))
      .filter((method): method is DeliveryMethod => method !== null)
    return { methods }
  },
})

export const subscribeDeliverySettings = deliveryStore.subscribe
export const getDeliverySettingsSnapshot = deliveryStore.getSnapshot
export const getServerDeliverySettingsSnapshot = deliveryStore.getServerSnapshot

function isCarrier(value: unknown): value is DeliveryCarrier {
  return (
    typeof value === "string" &&
    (DELIVERY_CARRIERS as readonly string[]).includes(value)
  )
}

function isPayment(value: unknown): value is DeliveryPayment {
  return (
    typeof value === "string" &&
    (DELIVERY_PAYMENTS as readonly string[]).includes(value)
  )
}

function asText(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback
}

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback
}

function asCoverageEntry(value: unknown): CoverageEntry | null {
  if (typeof value !== "object" || value === null) return null
  const { provinceId, cityIds } = value as {
    provinceId?: unknown
    cityIds?: unknown
  }
  const province = persianProvinces.find((p) => p.id === provinceId) ?? null
  if (!province) return null
  const ids = Array.isArray(cityIds) ? cityIds : []
  const valid = [...new Set(ids.filter((id) => typeof id === "number"))]
  return {
    provinceId: province.id,
    cityIds: valid.filter((id) =>
      province.cities.some((city) => city.id === id)
    ),
  }
}

/** Reads the coverage list; also migrates the legacy single-coverage
    shape ({ provinceId, cityId }) from before multi-select. */
function asCoverageList(value: unknown): CoverageEntry[] {
  if (Array.isArray(value)) {
    const seen = new Set<number>()
    const entries: CoverageEntry[] = []
    for (const item of value) {
      const entry = asCoverageEntry(item)
      if (entry && !seen.has(entry.provinceId)) {
        seen.add(entry.provinceId)
        entries.push(entry)
      }
    }
    return entries
  }
  if (typeof value === "object" && value !== null) {
    const { provinceId, cityId } = value as {
      provinceId?: unknown
      cityId?: unknown
    }
    if (provinceId === null || provinceId === undefined) return []
    const entry = asCoverageEntry({
      provinceId,
      cityIds: cityId === null || cityId === undefined ? [] : [cityId],
    })
    return entry ? [entry] : []
  }
  return []
}

function asMethod(value: unknown, index: number): DeliveryMethod | null {
  if (typeof value !== "object" || value === null) return null
  const method = value as Partial<DeliveryMethod>
  if (!isCarrier(method.carrier)) return null
  const seed = defaultDeliverySettings.methods[0]!
  return {
    id: asText(method.id, `m-${index}`),
    carrier: method.carrier,
    enabled: asBool(method.enabled, seed.enabled),
    price: asText(method.price, seed.price),
    minPrice: asText(method.minPrice, seed.minPrice),
    payment: isPayment(method.payment) ? method.payment : seed.payment,
    coverage: asCoverageList(method.coverage),
  }
}

export function readDeliverySettings(): DeliverySettings {
  return deliveryStore.read()
}

export function saveDeliverySettings(settings: DeliverySettings) {
  deliveryStore.write(settings)
}

/** Two coverage lists overlap when they share at least one city - an
    empty list (nationwide) or an empty city list (whole province) overlaps
    everything in its scope. */
export function coveragesOverlap(
  a: CoverageEntry[],
  b: CoverageEntry[]
): boolean {
  if (a.length === 0 || b.length === 0) return true
  for (const entryA of a) {
    for (const entryB of b) {
      if (entryA.provinceId !== entryB.provinceId) continue
      if (entryA.cityIds.length === 0 || entryB.cityIds.length === 0) {
        return true
      }
      if (entryA.cityIds.some((id) => entryB.cityIds.includes(id))) {
        return true
      }
    }
  }
  return false
}

/** Finds another method with the same carrier whose coverage overlaps the
    candidate - same-carrier methods must not cover the same area. */
export function findCoverageConflict(
  methods: DeliveryMethod[],
  carrier: DeliveryCarrier,
  coverage: CoverageEntry[],
  ignoreId?: string
): DeliveryMethod | null {
  return (
    methods.find(
      (method) =>
        method.id !== ignoreId &&
        method.carrier === carrier &&
        coveragesOverlap(method.coverage, coverage)
    ) ?? null
  )
}

/** Human summary of a coverage list for badges and descriptions. */
export function summarizeCoverage(coverage: CoverageEntry[]): string {
  if (coverage.length === 0) return "سراسری"
  const provinces = coverage.length
  const cities = coverage.reduce((sum, entry) => sum + entry.cityIds.length, 0)
  const provincePart = `${provinces} استان`
  if (cities === 0) return provincePart
  return `${provincePart} · ${cities} شهر`
}
