import { describe, expect, test } from "bun:test"

import { matchesKey, pressedKey } from "./keyboard"

/** Builds just the slice of a KeyboardEvent the matcher reads. */
const press = (key: string, code: string) => ({ key, code })

describe("pressedKey", () => {
  test("lowercases ASCII characters produced on a Latin layout", () => {
    expect(pressedKey(press("d", "KeyD"))).toBe("d")
    expect(pressedKey(press("D", "KeyD"))).toBe("d")
    expect(pressedKey(press("k", "KeyK"))).toBe("k")
  })

  test("resolves a Persian layout character to the physical key", () => {
    // فیزیکی D روی چیدمان فارسی «ی» تولید می‌کند - میان‌بر باید کار کند.
    expect(pressedKey(press("ی", "KeyD"))).toBe("d")
    expect(pressedKey(press("ق", "KeyQ"))).toBe("q")
  })

  test("resolves other non-Latin scripts the same way", () => {
    expect(pressedKey(press("в", "KeyD"))).toBe("d") // Russian
    expect(pressedKey(press("δ", "KeyD"))).toBe("d") // Greek
    expect(pressedKey(press("ג", "KeyG"))).toBe("g") // Hebrew
  })

  test("resolves Persian/Arabic-Indic digits to their physical digit key", () => {
    expect(pressedKey(press("۱", "Digit1"))).toBe("1")
    expect(pressedKey(press("۳", "Numpad3"))).toBe("3")
    expect(pressedKey(press("٥", "Digit5"))).toBe("5")
  })

  test("resolves non-ASCII punctuation via its physical key", () => {
    expect(pressedKey(press("؟", "Slash"))).toBe("/")
    expect(pressedKey(press("،", "Comma"))).toBe(",")
  })

  test("leaves Latin layouts alone, even when they differ from QWERTY", () => {
    // AZERTY: physical Digit1 types `&` unshifted - it must stay `&`, not
    // be rerouted to `1` (that would break the intended layout).
    expect(pressedKey(press("&", "Digit1"))).toBe("&")
    expect(pressedKey(press("é", "Digit2"))).toBe("é")
    expect(pressedKey(press("ü", "BracketLeft"))).toBe("ü")
    // Dvorak: the physical D key types `e` - the user's own layout wins.
    expect(pressedKey(press("e", "KeyD"))).toBe("e")
  })

  test("keeps named keys untouched", () => {
    expect(pressedKey(press("Escape", "Escape"))).toBe("escape")
    expect(pressedKey(press("ArrowUp", "ArrowUp"))).toBe("arrowup")
    expect(pressedKey(press(" ", "Space"))).toBe(" ")
    expect(pressedKey(press("/", "Slash"))).toBe("/")
  })

  test("falls back to the physical key when the browser names none", () => {
    // IME composition / autofill / extension-generated events.
    expect(pressedKey(press("Unidentified", "KeyD"))).toBe("d")
    expect(pressedKey(press("", "KeyD"))).toBe("d")
  })

  test("degrades to the raw key when there is nothing to fall back to", () => {
    expect(pressedKey(press("ی", ""))).toBe("ی")
    expect(pressedKey(press("", ""))).toBe("")
  })
})

describe("matchesKey", () => {
  test("matches the letter whatever script the layout produces", () => {
    expect(matchesKey(press("d", "KeyD"), "d")).toBe(true)
    expect(matchesKey(press("ی", "KeyD"), "d")).toBe(true)
    expect(matchesKey(press("D", "KeyD"), "D")).toBe(true)
  })

  test("does not match a neighbouring key", () => {
    expect(matchesKey(press("ی", "KeyD"), "k")).toBe(false)
    expect(matchesKey(press("s", "KeyS"), "d")).toBe(false)
  })

  test("matches named keys case-insensitively", () => {
    expect(matchesKey(press("Escape", "Escape"), "escape")).toBe(true)
    expect(matchesKey(press("Escape", "Escape"), "Escape")).toBe(true)
    expect(matchesKey(press("ArrowDown", "ArrowDown"), "ArrowUp")).toBe(false)
  })

  test("does not invent matches for layout-specific characters", () => {
    expect(matchesKey(press("&", "Digit1"), "1")).toBe(false)
    expect(matchesKey(press("é", "Digit2"), "2")).toBe(false)
    expect(matchesKey(press("e", "KeyD"), "d")).toBe(false)
  })
})
