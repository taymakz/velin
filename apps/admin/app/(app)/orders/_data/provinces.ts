// Province/city resolution for orders - bridges the two PersianLabs datasets:
// `IRAN_PROVINCE_SHAPES` (ISO 3166-2 codes, the map) and `persianProvinces`
// (numeric ids, the city selector). Orders carry an optional override (ISO
// code + city display name, persisted via patchOrder); everything else falls
// back to a deterministic per-order assignment, so the dashboard map and the
// order detail page always agree with each other.

import { IRAN_PROVINCE_SHAPES } from "@workspace/ui/lib/iran-map-data"
import {
  persianProvinces,
  type PersianCity,
  type PersianProvince,
} from "@workspace/ui/lib/persian-provinces"

import { orderIndex, orderShippingAddress, type Order } from "./orders"

/** Destination of the dashboard's flight animation. */
export const TEHRAN_ISO = "IR-23"

/** The map writes it with a space; the city dataset without. */
const PROVINCE_ALIASES: Record<string, string> = {
  "کهگیلویه و بویراحمد": "کهگیلویه و بویر احمد",
}

/** Normalise a city-dataset province name onto the map's spelling. */
function toMapName(datasetName: string): string {
  return PROVINCE_ALIASES[datasetName] ?? datasetName
}

const SHAPE_BY_ISO = new Map(
  IRAN_PROVINCE_SHAPES.map((shape) => [shape.id, shape])
)
const ISO_BY_MAP_NAME = new Map(
  IRAN_PROVINCE_SHAPES.map((shape) => [shape.fa, shape.id])
)
const PERSIAN_BY_MAP_NAME = new Map(
  persianProvinces.map((province) => [toMapName(province.name), province])
)

/** Persian display name for an ISO code (falls back to the code itself). */
export function provinceFaName(iso: string): string {
  return SHAPE_BY_ISO.get(iso)?.fa ?? iso
}

/** ISO code for a city-dataset province name (null when unknown). */
export function isoForPersianProvinceName(name: string): string | null {
  return ISO_BY_MAP_NAME.get(toMapName(name)) ?? null
}

/**
 * Override first, else a deterministic slot by order id - stable across
 * sorts and pages, so every surface assigns the same province to an order
 * until an explicit override is saved.
 */
export function orderProvinceIso(order: Order): string {
  if (order.province) return order.province
  const slot = Math.abs(orderIndex(order)) % IRAN_PROVINCE_SHAPES.length
  return IRAN_PROVINCE_SHAPES[slot]!.id
}

/** Override city, else the deterministic mock shipping city. */
export function orderCityName(order: Order): string {
  return order.city ?? orderShippingAddress(order).city
}

export interface OrderLocation {
  province: PersianProvince | null
  city: PersianCity | null
}

/**
 * Seed value for the CitySelector editor. The override wins when set,
 * otherwise the deterministic fallback is mapped onto the city dataset -
 * the city only when it actually belongs to that province (a fallback city
 * from the 6-city mock list may not, and then the city stays unpicked).
 */
export function orderLocationValue(order: Order): OrderLocation {
  const shape = SHAPE_BY_ISO.get(orderProvinceIso(order))
  const province = (shape && PERSIAN_BY_MAP_NAME.get(shape.fa)) ?? null
  if (!province) return { province: null, city: null }
  const wanted = orderCityName(order)
  const city = province.cities.find((item) => item.name === wanted) ?? null
  return { province, city }
}
