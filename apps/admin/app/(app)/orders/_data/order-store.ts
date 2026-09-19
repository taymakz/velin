// Local order store - orders have no backend in this template, so orders
// created from the "سفارش جدید" flow and edits made on the detail page
// (status changes, item add/remove, cancellation) live in localStorage
// (key below) and are merged over the seeded `orders` mock.
//
// Mirrors product-store.ts: intentionally *no* "use client" directive -
// pure helpers and the seeded snapshot are import-safe on the server, hooks
// and mutations run in client components, and every browser-only access is
// guarded by `typeof window` with the server snapshot returning seeds only.

import * as React from "react"

import { createLocalStore } from "@/lib/local-store"
import {
  calcOrderTotals,
  orders,
  stageLabels,
  type Order,
  type OrderStage,
} from "./orders"

export type { Order, OrderStage }
export { stageLabels }

const STORAGE_KEY = "velin.orders.v1"

type StoredOrder = Omit<Order, "createdAt" | "updatedAt"> & {
  createdAt: string
  updatedAt: string
}

type StoredState = {
  /** Full snapshots of orders created in the admin (new-order flow). */
  created: StoredOrder[]
  /** Whole-order overrides for seeded rows, keyed by id. */
  patches: Record<string, StoredOrder>
  /** Monotonic counter for locally created ids. */
  seq: number
}

const EMPTY_STATE: StoredState = {
  created: [],
  patches: {},
  seq: 0,
}

// ── persistence ──────────────────────────────────────────────────────────────

const orderStore = createLocalStore<StoredState>({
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
      seq: typeof parsed.seq === "number" ? parsed.seq : 0,
    }
  },
})

function getStored(): StoredState {
  return orderStore.read()
}

/** Persistence + notify, after in-place mutation of the state object. */
function emit() {
  orderStore.write(orderStore.read())
}

// ── (de)serialization ────────────────────────────────────────────────────────

function revive(storedOrder: StoredOrder): Order {
  return {
    ...storedOrder,
    // Backfills for snapshots stored before these fields existed.
    discount: storedOrder.discount ?? 0,
    shippingCost: storedOrder.shippingCost ?? 0,
    paymentStatus: storedOrder.paymentStatus ?? "unpaid",
    trackingCode: storedOrder.trackingCode ?? "",
    customerNote: storedOrder.customerNote ?? "",
    adminNote: storedOrder.adminNote ?? "",
    // Overrides saved after these fields shipped; older snapshots lack them.
    province: storedOrder.province ?? null,
    city: storedOrder.city ?? null,
    createdAt: new Date(storedOrder.createdAt),
    updatedAt: new Date(storedOrder.updatedAt),
    statusHistory: (storedOrder.statusHistory ?? []).map((event) => ({
      stage: event.stage,
      at: new Date(event.at),
    })),
  }
}

function dehydrate(order: Order): StoredOrder {
  return {
    ...order,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  }
}

// ── public API ───────────────────────────────────────────────────────────────

/** Seed order merged with its local patch, or the seed untouched. */
function applyPatch(seed: Order): Order {
  const patch = getStored().patches[seed.id]
  if (!patch) return seed
  return { ...revive(patch), id: seed.id }
}

/** Newest first. Server snapshot = seeds only. */
export function listOrders(): Order[] {
  if (typeof window === "undefined") return [...orders]
  const state = getStored()
  const rows: Order[] = []
  for (const seed of orders) rows.push(applyPatch(seed))
  for (const createdOrder of state.created) rows.push(revive(createdOrder))
  return rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

export function getOrder(id: string): Order | undefined {
  const state = getStored()
  const created = state.created.find((o) => o.id === id)
  if (created) return revive(created)
  const seed = orders.find((o) => o.id === id)
  return seed ? applyPatch(seed) : undefined
}

/** Creates a locally-tracked order for the new-order flow. */
export function createOrder(input: {
  userId: string
  lineItems: Order["lineItems"]
}): Order {
  const state = getStored()
  state.seq += 1
  const seq = state.seq
  const now = new Date()
  const qty = (input.lineItems ?? []).reduce((sum, item) => sum + item.qty, 0)
  const subtotal = (input.lineItems ?? []).reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  )
  const order: Order = {
    // 9100+ keeps locally created ids clear of the seeded range (ord-0001…
    // ord-0600 and the ord-9001 example).
    id: `ord-${String(9100 + seq).padStart(4, "0")}`,
    userId: input.userId,
    items: qty,
    total: calcOrderTotals(subtotal, 0, 0).total,
    discount: 0,
    shippingCost: 0,
    stage: "ordered",
    carrier: "",
    trackingCode: "",
    payment: "online",
    paymentStatus: "unpaid",
    customerNote: "",
    adminNote: "",
    statusHistory: [{ stage: "ordered", at: now }],
    createdAt: now,
    updatedAt: now,
    lineItems: input.lineItems ?? [],
  }
  state.created.unshift(dehydrate(order))
  emit()
  return order
}

/** Applies a partial update (status, items, carrier, …) and bumps updatedAt.
    A stage change also appends to the status history. */
export function patchOrder(id: string, patch: Partial<Omit<Order, "id">>) {
  const current = getOrder(id)
  if (!current) return
  const now = new Date()
  const next: Order = { ...current, ...patch, id, updatedAt: now }
  if (patch.stage && patch.stage !== current.stage) {
    next.statusHistory = [
      ...(current.statusHistory ?? []),
      { stage: patch.stage, at: now },
    ]
  }
  const state = getStored()
  const snapshot = dehydrate(next)
  const createdIndex = state.created.findIndex((o) => o.id === id)
  if (createdIndex >= 0) {
    state.created[createdIndex] = snapshot
  } else {
    state.patches[id] = snapshot
  }
  emit()
}

/** Cancels an order, recording the chosen (or custom) reason label. A paid
    order is marked refunded. */
export function cancelOrder(id: string, reason: string) {
  const current = getOrder(id)
  if (!current) return
  patchOrder(id, {
    stage: "cancelled",
    cancelReason: reason,
    ...(current.paymentStatus === "paid"
      ? { paymentStatus: "refunded" as const }
      : null),
  })
}

/** Convenience for the status Select on the detail page. */
export function setOrderStage(id: string, stage: OrderStage) {
  patchOrder(id, { stage })
}

// ── React bindings ───────────────────────────────────────────────────────────

// getSnapshot must stay referentially stable between store mutations, so
// results are cached per revision (keyed on the core's snapshot string).
const listCache: { key: string; result: Order[] } = {
  key: "",
  result: [],
}

const SEED_SNAPSHOT: Order[] = [...orders]

function getCachedList(): Order[] {
  const key = orderStore.getSnapshot()
  if (listCache.key !== key) {
    listCache.key = key
    listCache.result = listOrders()
  }
  return listCache.result
}

export function useOrderList() {
  return React.useSyncExternalStore(
    orderStore.subscribe,
    getCachedList,
    () => SEED_SNAPSHOT
  )
}

const orderCache = new Map<string, { key: string; result: Order | undefined }>()

function getCachedOrder(id: string): Order | undefined {
  const key = orderStore.getSnapshot()
  const hit = orderCache.get(id)
  if (hit && hit.key === key) return hit.result
  const result = getOrder(id)
  orderCache.set(id, { key, result })
  // Only live ids stay cached - navigation never grows this without bound.
  if (orderCache.size > 8) {
    const oldest = orderCache.keys().next()
    if (!oldest.done) orderCache.delete(oldest.value)
  }
  return result
}

/**
 * Store-backed order lookup. `getServerSnapshot` (and the hydration pass)
 * read `initial` - the seed resolved on the server - so locally created
 * orders render right after hydration and seeds paint without flicker.
 */
export function useOrder(id: string, initial?: Order) {
  return React.useSyncExternalStore(
    orderStore.subscribe,
    () => getCachedOrder(id),
    () => initial
  )
}
