// Local user store - the new-order flow creates a customer on the fly when
// the entered phone number has no match in the seeded users. Like the other
// local stores, snapshots live in localStorage and merge is done on read;
// when the real backend lands, this becomes a plain "create user" call.
//
// No "use client" directive: lookups are import-safe on the server (they
// return undefined there), only the mutation runs in client components.

import * as React from "react"

import { createLocalStore } from "@/lib/local-store"
import { users, type User } from "./users"

export type { User }

const STORAGE_KEY = "velin.users.v1"
const PATCH_KEY = "velin.user-patches.v1"

type StoredUser = Omit<User, "createdAt"> & { createdAt: string }

const createdStore = createLocalStore<StoredUser[]>({
  storageKey: STORAGE_KEY,
  fallback: [],
  parse: (raw) => (Array.isArray(raw) ? (raw as StoredUser[]) : null),
})

/** Whole-user overrides for seeded rows, keyed by id. */
const patchStore = createLocalStore<Record<string, StoredUser>>({
  storageKey: PATCH_KEY,
  fallback: {},
  parse: (raw) =>
    raw && typeof raw === "object" ? (raw as Record<string, StoredUser>) : null,
})

function getCreated(): StoredUser[] {
  return createdStore.read()
}

function getPatches(): Record<string, StoredUser> {
  return patchStore.read()
}

/** Persistence + notify for both keys, after in-place mutation. */
function emit() {
  createdStore.write(createdStore.read())
  patchStore.write(patchStore.read())
}

/** The revision identity of both keys combined - per-revision caches key
    on this string instead of a local counter. */
function revisionKey(): string {
  return createdStore.getSnapshot() + patchStore.getSnapshot()
}

function revive(stored: StoredUser): User {
  return { ...stored, createdAt: new Date(stored.createdAt) }
}

function dehydrate(user: User): StoredUser {
  return { ...user, createdAt: user.createdAt.toISOString() }
}

/** Seed or locally created user by id, merged with local patches.
    Server-safe (seeds only there). */
export function findStoredUserById(id: string): User | undefined {
  if (typeof window !== "undefined") {
    const patch = getPatches()[id]
    if (patch) return revive(patch)
    const local = getCreated().find((u) => u.id === id)
    if (local) return revive(local)
  }
  return users.find((u) => u.id === id)
}

/** Applies a partial update (status, role, contact, flags, …). Works for
    seeded rows (stored as overrides) and locally created users alike.
    Writes immutable copies: the revision cache only invalidates on
    `write()`, so mutating the live object and then emitting would let a
    subscriber read a stale snapshot between the two. */
export function patchUser(id: string, patch: Partial<Omit<User, "id">>) {
  const current = findStoredUserById(id)
  if (!current) return
  const next = dehydrate({ ...current, ...patch })
  const state = getCreated()
  const createdIndex = state.findIndex((u) => u.id === id)
  if (createdIndex >= 0) {
    const created = [...state]
    created[createdIndex] = next
    createdStore.write(created)
  } else {
    patchStore.write({ ...getPatches(), [id]: next })
  }
  emit()
}

/** Users created in the admin, newest first (for list views that opt in). */
export function listCreatedUsers(): User[] {
  return getCreated().map(revive).reverse()
}

/** Finds the customer by phone or registers a fresh (empty) one. */
export function findOrCreateUserByPhone(phone: string): User {
  const normalized = phone.trim()
  const existing = users.find((u) => u.phone === normalized)
  if (existing) return existing
  const local = getCreated().find((u) => u.phone === normalized)
  if (local) return revive(local)

  const state = getCreated()
  const seq = state.length + 1
  const now = new Date()
  const user: User = {
    id: `usr-new-${String(seq).padStart(4, "0")}`,
    name: "مشتری جدید",
    phone: normalized,
    email: "",
    status: "active",
    role: "viewer",
    orders: 0,
    totalSpent: 0,
    createdAt: now,
    hasPassword: false,
    twoFactorEnabled: false,
    telegramLinked: false,
    openTickets: 0,
  }
  state.push(dehydrate(user))
  emit()
  return user
}

// getSnapshot must stay referentially stable between mutations, so the list
// is cached per revision (keyed on the core's snapshot string).
const listCache: { key: string; result: User[] } = { key: "", result: [] }

function getCachedList(): User[] {
  const key = revisionKey()
  if (listCache.key !== key) {
    listCache.key = key
    listCache.result = listCreatedUsers()
  }
  return listCache.result
}

export function useCreatedUsers() {
  return React.useSyncExternalStore(
    createdStore.subscribe,
    getCachedList,
    () => []
  )
}

const userCache = new Map<string, { key: string; result: User | undefined }>()

function getCachedUser(id: string): User | undefined {
  const key = revisionKey()
  const hit = userCache.get(id)
  if (hit && hit.key === key) return hit.result
  const result = findStoredUserById(id)
  userCache.set(id, { key, result })
  // Only live ids stay cached - navigation never grows this without bound.
  if (userCache.size > 8) {
    const oldest = userCache.keys().next()
    if (!oldest.done) userCache.delete(oldest.value)
  }
  return result
}

/**
 * Store-backed user lookup. `getServerSnapshot` (and the hydration pass)
 * read `initial` - the seed resolved on the server - so detail tabs paint
 * without flicker and locally patched edits stay reactive.
 */
export function useUser(id: string, initial?: User) {
  return React.useSyncExternalStore(
    subscribeUserStores,
    () => getCachedUser(id),
    () => initial
  )
}

/** Both keys feed one user: a patch lands in either, so both must wake
    the reader (cross-tab refreshes included). Module-level, so the
    subscription identity stays stable across renders. */
function subscribeUserStores(notify: () => void) {
  const stopCreated = createdStore.subscribe(notify)
  const stopPatches = patchStore.subscribe(notify)
  return () => {
    stopCreated()
    stopPatches()
  }
}
