import { describe, expect, test } from "bun:test"

import {
  formatCardNumber,
  formatShaba,
  getIranianBankByCardNumber,
  getIranianBankByShaba,
  normalizeCardNumber,
  normalizeShaba,
  validateIranianCard,
  validateIranianShaba,
} from "./iranian-bank"

/**
 * ISO 13616 (IBAN) mod-97 cheque, implemented independently of the module so
 * the Sheba fixtures below are proven valid by the standard algorithm rather
 * than only by the code under test.
 */
function ibanCheckRemainder(sheba: string): number {
  const normalized = sheba.toUpperCase().replace(/\s/g, "")
  const rearranged = normalized.slice(4) + normalized.slice(0, 4)
  let remainder = 0
  for (const char of rearranged) {
    const digits = /\d/.test(char) ? char : String(char.charCodeAt(0) - 55)
    remainder = Number(`${remainder}${digits}`) % 97
  }
  return remainder
}

/** A Sheba is `IR` + 2 check digits + 22 body digits. */
const SHEBA_BODY = `015${"0".repeat(19)}`

/** The check digits that make `SHEBA_BODY` a valid Sheba, found by search. */
const VALID_CHECK_DIGITS = validCheckDigitsFor(SHEBA_BODY)

/** Exactly one pair of check digits can make a given body valid. */
function validShebaCandidates(body: string): string[] {
  const candidates: string[] = []
  for (let index = 0; index < 100; index += 1) {
    const candidate = `${String(index).padStart(2, "0")}${body}`
    if (validateIranianShaba(candidate)) candidates.push(candidate)
  }
  return candidates
}

function validCheckDigitsFor(body: string): string {
  const candidates = validShebaCandidates(body)
  const [first] = candidates
  if (candidates.length !== 1 || !first) {
    throw new Error(
      `expected exactly one valid check-digit pair for ${body}, got ${candidates.length}`
    )
  }
  return first
}

describe("normalizeCardNumber", () => {
  test("strips spaces and dashes", () => {
    expect(normalizeCardNumber("6037 9911 2233 4455")).toBe("6037991122334455")
    expect(normalizeCardNumber("6037-9911-2233-4455")).toBe("6037991122334455")
  })

  test("normalizes Persian digits", () => {
    expect(normalizeCardNumber("۶۰۳۷ ۹۹۱۱ ۲۲۳۳ ۴۴۵۵")).toBe("6037991122334455")
  })

  test("accepts a number input", () => {
    expect(normalizeCardNumber(6037991122334455)).toBe("6037991122334455")
  })

  test("truncates anything longer than 16 digits", () => {
    expect(normalizeCardNumber("603799112233445599")).toBe("6037991122334455")
  })

  test("returns an empty string for null/undefined/empty", () => {
    expect(normalizeCardNumber(null)).toBe("")
    expect(normalizeCardNumber(undefined)).toBe("")
    expect(normalizeCardNumber("")).toBe("")
  })
})

describe("formatCardNumber", () => {
  test("groups into fours with a space", () => {
    expect(formatCardNumber("6037991122334455")).toBe("6037 9911 2233 4455")
  })

  test("supports a custom separator", () => {
    expect(formatCardNumber("6037991122334455", "-")).toBe(
      "6037-9911-2233-4455"
    )
  })

  test("round-trips with normalizeCardNumber", () => {
    const formatted = formatCardNumber("۶۰۳۷۹۹۱۱۲۲۳۳۴۴۵۵")
    expect(normalizeCardNumber(formatted)).toBe("6037991122334455")
  })

  test("returns an empty string when there is nothing to format", () => {
    expect(formatCardNumber(null)).toBe("")
  })
})

describe("normalizeShaba", () => {
  test("strips the IR prefix case-insensitively and removes separators", () => {
    expect(normalizeShaba("IR060150000000000000000000")).toBe(
      "060150000000000000000000"
    )
    expect(normalizeShaba("ir06 0150 0000 0000 0000 0000 00")).toBe(
      "060150000000000000000000"
    )
  })

  test("normalizes Persian digits", () => {
    expect(normalizeShaba("۰۶۰۱۵۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰۰")).toBe(
      "060150000000000000000000"
    )
  })

  test("truncates anything longer than 24 digits", () => {
    expect(normalizeShaba("06015000000000000000000099")).toBe(
      "060150000000000000000000"
    )
  })

  test("returns an empty string for null/undefined", () => {
    expect(normalizeShaba(null)).toBe("")
    expect(normalizeShaba(undefined)).toBe("")
  })
})

describe("formatShaba", () => {
  test("groups into fours with a space", () => {
    expect(formatShaba("IR060150000000000000000000")).toBe(
      "0601 5000 0000 0000 0000 0000"
    )
  })

  test("returns an empty string when there is nothing to format", () => {
    expect(formatShaba(null)).toBe("")
  })
})

describe("getIranianBankByCardNumber", () => {
  test("identifies a bank from its card prefix", () => {
    expect(getIranianBankByCardNumber("6037991122334455")?.id).toBe("melli")
    expect(getIranianBankByCardNumber("6273810000000000")?.id).toBe("sepah")
    expect(getIranianBankByCardNumber("5892100000000000")?.id).toBe("sepah")
  })

  test("works through Persian digits and separators", () => {
    expect(getIranianBankByCardNumber("۶۰۳۷ ۹۹۱۱ ۲۲۳۳ ۴۴۵۵")?.id).toBe("melli")
  })

  test("returns undefined for an unknown prefix", () => {
    expect(getIranianBankByCardNumber("9999999999999999")).toBeUndefined()
    expect(getIranianBankByCardNumber(null)).toBeUndefined()
  })
})

describe("getIranianBankByShaba", () => {
  test("identifies a bank from its 3-digit IBAN bank code", () => {
    expect(getIranianBankByShaba("IR060150000000000000000000")?.id).toBe(
      "sepah"
    )
    expect(getIranianBankByShaba("IR170170000000000000000000")?.id).toBe(
      "melli"
    )
  })

  test("returns the first bank that claims a shared bank code", () => {
    // 056 is shared by Saman and Blu; blubank is declared earlier in the table,
    // so it wins. Documented, not accidental - see the comment in iranian-bank.ts.
    expect(getIranianBankByShaba("IR060560000000000000000000")?.id).toBe(
      "blubank"
    )
  })

  test("returns undefined for an unknown bank code", () => {
    expect(getIranianBankByShaba("IR069990000000000000000000")).toBeUndefined()
    expect(getIranianBankByShaba(null)).toBeUndefined()
  })
})

describe("validateIranianCard", () => {
  test("accepts a Luhn-valid 16-digit card", () => {
    expect(validateIranianCard("6037991122334455")).toBe(true)
  })

  test("rejects a single-digit change to that card", () => {
    expect(validateIranianCard("6037991122334456")).toBe(false)
  })

  test("rejects the wrong length", () => {
    expect(validateIranianCard("603799112233445")).toBe(false)
    expect(validateIranianCard("")).toBe(false)
    expect(validateIranianCard(null)).toBe(false)
  })

  test("rejects an all-zero card even though its Luhn sum is 0", () => {
    expect(validateIranianCard("0000000000000000")).toBe(false)
  })
})

describe("validateIranianShaba", () => {
  test("accepts the single check-digit pair that makes a body valid", () => {
    expect(validShebaCandidates(SHEBA_BODY)).toHaveLength(1)
    // and that pair is valid by the independent ISO 13616 mod-97 rule too
    expect(ibanCheckRemainder(`IR${VALID_CHECK_DIGITS}`)).toBe(1)
    expect(validateIranianShaba(`IR${VALID_CHECK_DIGITS}`)).toBe(true)
  })

  test("rejects every other check-digit pair for the same body", () => {
    const otherPair = VALID_CHECK_DIGITS === `00${SHEBA_BODY}` ? "01" : "00"

    expect(validShebaCandidates(SHEBA_BODY)).not.toContain(
      `${otherPair}${SHEBA_BODY}`
    )
    expect(validateIranianShaba(`IR${otherPair}${SHEBA_BODY}`)).toBe(false)
  })

  test("rejects a body digit change", () => {
    const tampered = `${VALID_CHECK_DIGITS.slice(0, 3)}9${VALID_CHECK_DIGITS.slice(4)}`

    expect(validateIranianShaba(`IR${tampered}`)).toBe(false)
  })

  test("rejects shapes that are not IR + 24 digits", () => {
    expect(validateIranianShaba("")).toBe(false)
    expect(validateIranianShaba(null)).toBe(false)
    expect(validateIranianShaba("IR123")).toBe(false)
    expect(validateIranianShaba("06015000000000000000000")).toBe(false)
  })
})
