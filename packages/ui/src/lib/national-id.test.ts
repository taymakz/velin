import { describe, expect, test } from "bun:test"

import { isValidNationalId } from "./national-id"

/**
 * The standard کد ملی check digit, reimplemented here so the fixtures below
 * are generated from the published algorithm rather than copied from the
 * module under test: weights 10..2 over the first nine digits, mod 11, and
 * `check === remainder` (not `11 - remainder`) when the remainder is 0 or 1.
 */
function nationalIdCheckDigit(firstNine: string): number {
  const sum = firstNine
    .split("")
    .reduce((total, digit, index) => total + Number(digit) * (10 - index), 0)
  const remainder = sum % 11
  return remainder < 2 ? remainder : 11 - remainder
}

describe("isValidNationalId", () => {
  test("accepts the documented valid example", () => {
    expect(isValidNationalId("0499370899")).toBe(true)
  })

  test("zero-pads inputs shorter than 10 digits", () => {
    expect(isValidNationalId("499370899")).toBe(true)
  })

  test("normalizes Persian digits before validating", () => {
    expect(isValidNationalId("۰۴۹۹۳۷۰۸۹۹")).toBe(true)
  })

  test("strips separators and non-digit characters", () => {
    expect(isValidNationalId("049-937-0899")).toBe(true)
    expect(isValidNationalId("049 937 0899")).toBe(true)
  })

  test("accepts an ID generated from the published check-digit algorithm", () => {
    const firstNine = "049123456"
    const generated = `${firstNine}${nationalIdCheckDigit(firstNine)}`

    expect(isValidNationalId(generated)).toBe(true)
    // and the check digit actually discriminates: any other last digit fails
    for (const wrong of ["0", "1", "5", "9"]) {
      if (wrong !== generated[9]) {
        expect(isValidNationalId(`${firstNine}${wrong}`)).toBe(false)
      }
    }
  })

  test("rejects a wrong check digit", () => {
    expect(isValidNationalId("0499370898")).toBe(false)
  })

  test("rejects an all-zero value", () => {
    expect(isValidNationalId("0000000000")).toBe(false)
    expect(isValidNationalId("0")).toBe(false)
  })

  test("rejects a repeated-digit sequence", () => {
    expect(isValidNationalId("1111111111")).toBe(false)
    expect(isValidNationalId("2222222222")).toBe(false)
    expect(isValidNationalId("9999999999")).toBe(false)
  })

  test("rejects a value whose middle six digits are all zero", () => {
    // Checksum-valid shape, but positions 4-9 are 000000.
    expect(isValidNationalId("0490000009")).toBe(false)
  })

  test("rejects inputs outside the 8-10 digit window", () => {
    expect(isValidNationalId("")).toBe(false)
    expect(isValidNationalId("1234567")).toBe(false)
    expect(isValidNationalId("12345678901")).toBe(false)
  })

  test("handles null and undefined", () => {
    expect(isValidNationalId(null)).toBe(false)
    expect(isValidNationalId(undefined)).toBe(false)
  })

  test("rejects a checksum-valid value with an unknown issuance prefix by default", () => {
    // "9993708992": valid checksum (remainder 9 → check 2), prefix "999" is not
    // in the issuance-office list.
    expect(isValidNationalId("9993708992")).toBe(false)
  })

  test("accepts the same value when checkPrefix is false", () => {
    expect(isValidNationalId("9993708992", { checkPrefix: false })).toBe(true)
  })

  test("checkPrefix: false still enforces the checksum", () => {
    expect(isValidNationalId("9993708991", { checkPrefix: false })).toBe(false)
  })
})
