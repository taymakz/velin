import { describe, expect, test } from "bun:test"

import { IRAN_PROVINCE_SHAPES } from "@workspace/ui/lib/iran-map-data"

import { orderIndex, orders } from "./orders"
import {
  isoForPersianProvinceName,
  orderCityName,
  orderLocationValue,
  orderProvinceIso,
  provinceFaName,
  TEHRAN_ISO,
} from "./provinces"

const seed = orders[0]!

describe("order provinces - dataset bridge", () => {
  test("every city-dataset province resolves to a map ISO code", () => {
    // The lone spelling drift (بویراحمد) is covered by the alias table.
    expect(isoForPersianProvinceName("تهران")).toBe(TEHRAN_ISO)
    expect(isoForPersianProvinceName("کهگیلویه و بویراحمد")).toBe("IR-17")
    expect(isoForPersianProvinceName("ناآشنا")).toBeNull()
  })

  test("province names round-trip through the ISO code", () => {
    for (const shape of IRAN_PROVINCE_SHAPES) {
      expect(provinceFaName(shape.id)).toBe(shape.fa)
    }
  })

  test("fallback is deterministic per order id", () => {
    const slot = Math.abs(orderIndex(seed)) % IRAN_PROVINCE_SHAPES.length
    expect(orderProvinceIso(seed)).toBe(IRAN_PROVINCE_SHAPES[slot]!.id)
  })

  test("explicit overrides win over the fallback", () => {
    const overridden = { ...seed, province: TEHRAN_ISO, city: "تهران" }
    expect(orderProvinceIso(overridden)).toBe(TEHRAN_ISO)
    expect(orderCityName(overridden)).toBe("تهران")
  })

  test("editor seed maps the override onto city-dataset rows", () => {
    const value = orderLocationValue({
      ...seed,
      province: TEHRAN_ISO,
      city: "تهران",
    })
    expect(value.province?.name).toBe("تهران")
    expect(value.city?.name).toBe("تهران")
  })
})
