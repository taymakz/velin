import { describe, expect, test } from "bun:test"

import {
  clearStoredValues,
  installBrowserStorage,
  seedStoredValue,
} from "../../../../test/setup"

import {
  DEFAULT_ORDER_RULES,
  DEFAULT_SHIPPING,
  DEFAULT_STOCK_POLICY,
  products,
} from "./products"

/** The key `product-store.ts` owns (module-private there, asserted here). */
const STORAGE_KEY = "velin.products.v1"

/** A row big enough for the store's helpers, as a seed row would be. */
const SEED_ID = "prd-1"

type StoreModule = typeof import("./product-store")

let caseId = 0

/**
 * Boots a fresh instance of the store against one stored payload.
 *
 * The store parses localStorage once and keeps the result in module scope, and
 * `bun test` shares the module registry between files and tests, so a second
 * payload is only observable through a distinct module instance - hence the
 * query string in the specifier.
 */
async function storeWithRaw(payload: string | null): Promise<StoreModule> {
  installBrowserStorage()
  clearStoredValues()
  if (payload !== null) seedStoredValue(STORAGE_KEY, payload)

  caseId += 1
  const specifier = `./product-store?case=${caseId}`
  return (await import(specifier)) as StoreModule
}

const seedRow = products.find((product) => product.id === SEED_ID)

describe("product store - stored payload contract", () => {
  test("fills in defaults for a snapshot written before those fields existed", async () => {
    const legacySnapshot = {
      id: SEED_ID,
      name: "Legacy snapshot",
      slug: "legacy-snapshot",
      price: 1000,
      stock: 3,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
      publishAt: null,
    }
    const store = await storeWithRaw(
      JSON.stringify({
        created: [],
        patches: { [SEED_ID]: legacySnapshot },
        deleted: [],
        seq: 0,
      })
    )

    const product = store.getEditableProduct(SEED_ID)

    // The patch really was read - this is not a silent fallback to the seed row.
    expect(product?.name).toBe("Legacy snapshot")
    expect(seedRow?.name).not.toBe("Legacy snapshot")

    // Everything added after that snapshot gets its documented default.
    expect(product?.classId).toBe("consumable")
    expect(product?.barcode).toBeNull()
    expect(product?.cost).toBe(0)
    expect(product?.shipping).toEqual(DEFAULT_SHIPPING)
    expect(product?.orderRules).toEqual(DEFAULT_ORDER_RULES)
    expect(product?.stockPolicy).toEqual(DEFAULT_STOCK_POLICY)
    expect(product?.taxClass).toBe("standard")
    expect(product?.taxInclusive).toBe(true)
    expect(product?.tags).toEqual([])
    expect(product?.collections).toEqual([])
    expect(product?.badges).toEqual([])
    expect(product?.channels).toEqual([])
    expect(product?.publishAt).toBeNull()
  })

  test("patch then read round-trips and records a diffed history event", async () => {
    const store = await storeWithRaw(null)

    const before = store.getEditableProduct(SEED_ID)
    const historyBefore = before?.history.length ?? 0

    store.patchProduct(SEED_ID, { name: "نام تازه" })

    const after = store.getEditableProduct(SEED_ID)
    expect(after?.name).toBe("نام تازه")
    expect(after?.history.length).toBe(historyBefore + 1)

    const event = after?.history.at(-1)
    const nameChange = event?.changes?.find((change) => change.path === "name")
    expect(nameChange).toBeDefined()
    expect(nameChange?.after).toContain("نام تازه")
    expect(nameChange?.before).not.toBe(nameChange?.after)
    expect(event?.action).toBeTruthy()
  })

  test("a nested field edit is diffed with its dotted path", async () => {
    const store = await storeWithRaw(null)

    store.patchProduct(SEED_ID, {
      shipping: { ...DEFAULT_SHIPPING, weightGrams: 750 },
    })

    const product = store.getEditableProduct(SEED_ID)
    expect(product?.shipping.weightGrams).toBe(750)

    const event = product?.history.at(-1)
    expect(
      event?.changes?.some((change) => change.path === "shipping.weightGrams")
    ).toBe(true)
  })

  test("an unparseable payload does not throw and falls back to the seeds", async () => {
    const store = await storeWithRaw("not json")

    expect(store.listEditableProducts()).toHaveLength(products.length)
    expect(store.getEditableProduct(SEED_ID)?.name).toBe(seedRow?.name)
  })

  test("an array where an object is expected falls back to the seeds", async () => {
    const store = await storeWithRaw('["not-a-state-object"]')

    expect(store.listEditableProducts()).toHaveLength(products.length)
    expect(store.getEditableProduct(SEED_ID)?.name).toBe(seedRow?.name)
  })

  test("unknown types inside the state are normalised away", async () => {
    const store = await storeWithRaw(
      JSON.stringify({
        created: "not-an-array",
        patches: "not-an-object",
        deleted: 42,
        seq: "not-a-number",
      })
    )

    // A garbage `deleted` must not delete anything, and garbage `created` must
    // not add anything.
    expect(store.listEditableProducts()).toHaveLength(products.length)
    expect(store.getEditableProduct(SEED_ID)?.name).toBe(seedRow?.name)
  })
})
