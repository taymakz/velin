/**
 * Layout-independent key matching for global shortcuts.
 *
 * `KeyboardEvent.key` reports the character the *active layout* produces, so
 * on a Persian (Farsi) layout the physical `D` key yields `"ی"` (Russian
 * yields `"в"`, Greek `"δ"`, …) and a shortcut bound to `"d"` silently stops
 * firing until the user switches their input language back to Latin.
 * `KeyboardEvent.code` names the physical key (`"KeyD"`) and never changes
 * with the layout - but it is QWERTY-specific, so on AZERTY a `"1"` shortcut
 * would need the physical `Digit1` key even where that key types `&`.
 *
 * So `pressedKey` prefers the produced character whenever a Latin layout
 * could have produced it (AZERTY `é`, Dvorak letters, `Escape`, `ArrowUp`
 * all keep working exactly as before) and falls back to the physical QWERTY
 * position only for characters from another script - i.e. precisely the case
 * that used to break.
 */

/** Minimal structural slice of a keyboard event, so the matcher can be
    exercised (in tests or on synthetic events) without a DOM. */
export type KeyEventLike = Pick<KeyboardEvent, "key" | "code">

/** Physical keys whose `code` isn't derivable from a name pattern. */
const CODE_TO_KEY: Record<string, string> = {
  Backquote: "`",
  Minus: "-",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Comma: ",",
  Period: ".",
  Slash: "/",
  Space: " ",
  NumpadAdd: "+",
  NumpadSubtract: "-",
  NumpadMultiply: "*",
  NumpadDivide: "/",
  NumpadDecimal: ".",
  NumpadComma: ",",
}

/**
 * True when the layout produced a character from a script that isn't Latin:
 * `ی`, `в`, `δ`, `ג`, `۱`. Latin letters carrying diacritics (`é`, `ü`, `ñ`)
 * are decomposed first, so AZERTY/QWERTZ-style layouts stay layout-aware.
 */
function isNonLatinChar(char: string): boolean {
  return char.normalize("NFKD").charCodeAt(0) >= 0x80
}

/** `"KeyD"` → `"d"`, `"Digit1"` → `"1"`, `"Numpad3"` → `"3"`, … */
function keyFromCode(code: string): string | null {
  if (/^Key[A-Z]$/.test(code)) return code[3]!.toLowerCase()
  if (/^Digit[0-9]$/.test(code)) return code[5]!
  if (/^Numpad[0-9]$/.test(code)) return code[6]!
  return CODE_TO_KEY[code] ?? null
}

/**
 * The key a shortcut should be matched against: lowercase, and resolved from
 * the physical QWERTY position when the active layout produced a character
 * from another script (`ی`, `в`, `۱`) that no Latin shortcut can name.
 */
export function pressedKey(event: KeyEventLike): string {
  const raw = event.key ?? ""

  // Named keys ("Escape", "ArrowUp", "F5", …) and characters a Latin
  // layout could have produced are already layout-neutral or intentionally
  // layout-aware.
  if (raw.length === 1) {
    if (!isNonLatinChar(raw)) return raw.toLowerCase()
  } else if (raw !== "" && raw !== "Unidentified") {
    return raw.toLowerCase()
  }

  // Non-Latin layout (`"ی"`, `"в"`, `"۱"`) - or a key the browser couldn't
  // name at all: fall back to where the key physically sits.
  return keyFromCode(event.code) ?? raw.toLowerCase()
}

/**
 * True when the event is `expected` (a single key name, case-insensitive) on
 * a layout-independent basis. Drop-in replacement for
 * `event.key.toLowerCase() === expected.toLowerCase()`, plus non-Latin
 * layout support.
 */
export function matchesKey(event: KeyEventLike, expected: string): boolean {
  return pressedKey(event) === expected.toLowerCase()
}
