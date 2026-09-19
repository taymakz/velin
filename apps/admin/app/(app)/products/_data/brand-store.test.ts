import { beforeAll, describe, expect, test } from "bun:test"

import {
  clearStoredValues,
  emitStorageEvent,
  installBrowserStorage,
  readStoredValue,
  seedStoredValue,
} from "../../../../test/setup"

beforeAll(() => {
  installBrowserStorage()
})

type StoreModule = typeof import("./brand-store")

async function freshStore(caseId: number): Promise<StoreModule> {
  const specifier = `./brand-store?case=${caseId}`
  return (await import(specifier)) as StoreModule
}

describe("brand store", () => {
  test("the stored-payload contract keeps the seeds immutable", async () => {
    clearStoredValues()
    const store = await freshStore(1)
    // Registry order: seeds first, created rows unshifted on top.
    expect(store.listBrands()[0]!.slug).toBe("apple")
    expect(readStoredValue("velin.brands.v1")).toBe(null)
  })

  test("a foreign write to the registry key refreshes the list", async () => {
    clearStoredValues()
    const store = await freshStore(2)
    const before = store.listBrands().length

    // Another tab writes a registry state with one created brand.
    seedStoredValue(
      "velin.brands.v1",
      JSON.stringify({
        created: [
          {
            id: "brand-local-1",
            name: "برند دیگر",
            nameEn: "Other Brand",
            slug: "other-brand",
            logo: null,
            custom: true,
          },
        ],
        patches: {},
        deleted: ["brand-apple"],
        seq: 1,
      })
    )
    emitStorageEvent("velin.brands.v1")

    // Seeds are immutable - a foreign delete of a seed cannot remove it,
    // so the list only grows by the one created row.
    const after = store.listBrands()
    expect(after).toHaveLength(before + 1)
    expect(after.some((brand) => brand.slug === "other-brand")).toBe(true)
    expect(after.some((brand) => brand.slug === "apple")).toBe(true)
  })
})
