import { toFa } from "@workspace/ui/lib/format"

import { createLocalStore } from "./local-store"

/* Personal API keys for the profile area. No backend yet, so this sits on
   lib/local-store.ts - localStorage-backed with pub-sub and cross-tab sync
   so the page reads through useSyncExternalStore. Full secrets are stored
   (demo-grade); rows display a masked prefix and reveal on demand. */

export interface ApiKeyRecord {
  id: string
  name: string
  /** Full secret - shown once at creation, revealable per row. */
  secret: string
  createdAt: string
  lastUsedAt: string | null
  expiresAt: string | null
}

export const API_KEY_EXPIRIES = ["never", "30d", "90d", "180d"] as const
export type ApiKeyExpiry = (typeof API_KEY_EXPIRIES)[number]

export const API_KEY_EXPIRY_LABELS: Record<ApiKeyExpiry, string> = {
  never: "بدون انقضا",
  "30d": "30 روز",
  "90d": "90 روز",
  "180d": "180 روز",
}

const STORAGE_KEY = "velin-api-keys"

function randomId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID()
  }
  return `key-${Date.now()}-${Math.floor(Math.random() * 1e6)}`
}

const SECRET_ALPHABET =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"

function randomSecret(): string {
  const bytes = new Uint8Array(24)
  crypto.getRandomValues(bytes)
  const token = Array.from(bytes, (b) => SECRET_ALPHABET[b % 62]).join("")
  return `sk_demo_${token}`
}

/** Masked display form: `sk_li…a91c2` (first 5 + last 5). */
export function maskSecret(secret: string): string {
  if (secret.length < 16) return "•••"
  return `${secret.slice(0, 5)}…${secret.slice(-5)}`
}

/** Static demo seed - fixed ids/timestamps so reads are referentially
    stable (getSnapshot must stay pure: no writes, no randomness on read). */
const SEED: ApiKeyRecord[] = [
  {
    id: "seed-prod",
    name: "سرور اصلی",
    secret: "sk_demo_8f4ad2c19e7740bda91c2",
    createdAt: "2026-06-12T08:00:00.000Z",
    lastUsedAt: "2026-09-09T07:58:00.000Z",
    expiresAt: null,
  },
  {
    id: "seed-webhook",
    name: "گیرنده وب‌هوک",
    secret: "sk_demo_220bc91ad04e4f7a77fd",
    createdAt: "2026-07-30T08:00:00.000Z",
    lastUsedAt: "2026-09-08T18:00:00.000Z",
    expiresAt: "2026-12-08T08:00:00.000Z",
  },
  {
    id: "seed-dev",
    name: "توسعه محلی",
    secret: "sk_demo_aabc81d44e2f49a01d44",
    createdAt: "2026-09-07T08:00:00.000Z",
    lastUsedAt: "2026-09-09T07:59:30.000Z",
    expiresAt: null,
  },
  {
    id: "seed-staging",
    name: "استیجینگ موبایل",
    secret: "sk_demo_44910bc77d124ab8f2bc",
    createdAt: "2026-08-30T08:00:00.000Z",
    lastUsedAt: null,
    expiresAt: null,
  },
]

function asRecord(value: unknown): ApiKeyRecord | null {
  if (typeof value !== "object" || value === null) return null
  const v = value as Partial<ApiKeyRecord>
  if (
    typeof v.id !== "string" ||
    typeof v.name !== "string" ||
    v.name.trim() === "" ||
    typeof v.secret !== "string" ||
    typeof v.createdAt !== "string"
  ) {
    return null
  }
  return {
    id: v.id,
    name: v.name,
    secret: v.secret,
    createdAt: v.createdAt,
    lastUsedAt: typeof v.lastUsedAt === "string" ? v.lastUsedAt : null,
    expiresAt: typeof v.expiresAt === "string" ? v.expiresAt : null,
  }
}

function sortRecords(records: ApiKeyRecord[]): ApiKeyRecord[] {
  return [...records].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
}

/** Referentially stable fallback computed once (getSnapshot must stay
    pure: no writes, no randomness on read). */
const SEED_SORTED = sortRecords(SEED)

const apiKeysStore = createLocalStore<ApiKeyRecord[]>({
  storageKey: STORAGE_KEY,
  fallback: SEED_SORTED,
  parse: (raw) => {
    if (!Array.isArray(raw)) return null
    return sortRecords(
      raw.map(asRecord).filter((r): r is ApiKeyRecord => r !== null)
    )
  },
})

export const subscribeApiKeys = apiKeysStore.subscribe

/** Pure read - never writes, so getSnapshot stays referentially stable. */
export function readApiKeys(): ApiKeyRecord[] {
  return apiKeysStore.read()
}

function persist(records: ApiKeyRecord[]) {
  apiKeysStore.write(records)
}

export const getApiKeysSnapshot = apiKeysStore.getSnapshot
export const getServerApiKeysSnapshot = apiKeysStore.getServerSnapshot

export function createApiKey(input: {
  name: string
  expiry: ApiKeyExpiry
}): ApiKeyRecord {
  const now = new Date()
  const days =
    input.expiry === "30d"
      ? 30
      : input.expiry === "90d"
        ? 90
        : input.expiry === "180d"
          ? 180
          : 0
  const record: ApiKeyRecord = {
    id: randomId(),
    name: input.name.trim(),
    secret: randomSecret(),
    createdAt: now.toISOString(),
    lastUsedAt: null,
    expiresAt:
      days > 0
        ? new Date(now.getTime() + days * 24 * 3600_000).toISOString()
        : null,
  }
  persist([record, ...readApiKeys()])
  return record
}

export function rotateApiKey(id: string): ApiKeyRecord | null {
  let rotated: ApiKeyRecord | null = null
  persist(
    readApiKeys().map((r) => {
      if (r.id !== id) return r
      rotated = {
        ...r,
        secret: randomSecret(),
        createdAt: new Date().toISOString(),
      }
      return rotated
    })
  )
  return rotated
}

export function revokeApiKey(id: string) {
  persist(readApiKeys().filter((r) => r.id !== id))
}

const faDate = new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Tehran" })

export function formatApiKeyDate(iso: string): string {
  try {
    return faDate.format(new Date(iso))
  } catch {
    return iso
  }
}

/** Relative Persian timestamp: «2 دقیقه پیش»، «هرگز». */
export function formatLastUsed(iso: string | null): string {
  if (!iso) return "هرگز"
  const diff = Date.now() - new Date(iso).getTime()
  if (diff < 60_000) return "همین حالا"
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 60) return `${toFa(minutes)} دقیقه پیش`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${toFa(hours)} ساعت پیش`
  return `${toFa(Math.floor(hours / 24))} روز پیش`
}
