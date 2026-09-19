/* Personal billing account (holder + card + Shaba) for the profile area.
   No backend yet, so this sits on lib/local-store.ts - localStorage-backed
   with pub-sub and cross-tab sync so the card reads through
   useSyncExternalStore and re-renders when it saves. */

import { createLocalStore } from "./local-store"

export type BillingStatus = "pending" | "approved"

export interface BillingRecord {
  holder: string
  card: string
  shaba: string
  status: BillingStatus
  updatedAt: string
}

const STORAGE_KEY = "velin-billing"

function asRecord(value: unknown): BillingRecord | null {
  if (typeof value !== "object" || value === null) return null
  const v = value as Partial<BillingRecord>
  if (
    typeof v.holder !== "string" ||
    typeof v.card !== "string" ||
    typeof v.shaba !== "string"
  ) {
    return null
  }
  return {
    holder: v.holder,
    card: v.card,
    shaba: v.shaba,
    status: v.status === "approved" ? "approved" : "pending",
    updatedAt: typeof v.updatedAt === "string" ? v.updatedAt : "",
  }
}

const billingStore = createLocalStore<BillingRecord | null>({
  storageKey: STORAGE_KEY,
  fallback: null,
  parse: asRecord,
})

export const subscribeBilling = billingStore.subscribe
export const readBilling = billingStore.read
export const getBillingSnapshot = billingStore.getSnapshot
/** Keeps returning `"null"` for the server pass - the store's fallback. */
export const getServerBillingSnapshot = billingStore.getServerSnapshot

export function saveBilling(record: BillingRecord) {
  billingStore.write(record)
}
