/* Interface preferences beyond the theme (which next-themes owns):
   pointer cursors, underlined links and the root font scale.
   Persisted in localStorage and applied to <html> as classes/attributes so
   plain CSS rules (see globals.css) can style off them. The root layout
   runs the same apply logic as a blocking pre-paint script. */

import { createLocalStore } from "./local-store"

export const FONT_SIZES = [
  "smaller",
  "small",
  "default",
  "large",
  "larger",
] as const
export type FontSize = (typeof FONT_SIZES)[number]

export interface Preferences {
  pointerCursor: boolean
  underlineLinks: boolean
  fontSize: FontSize
}

export const defaultPreferences: Preferences = {
  pointerCursor: false,
  underlineLinks: false,
  fontSize: "default",
}

const STORAGE_KEY = "interface-preferences"

const preferencesStore = createLocalStore<Preferences>({
  storageKey: STORAGE_KEY,
  fallback: defaultPreferences,
  parse: (raw) => {
    if (typeof raw !== "object" || raw === null) return null
    const parsed = raw as Partial<Preferences>
    return {
      pointerCursor: parsed.pointerCursor ?? defaultPreferences.pointerCursor,
      underlineLinks:
        parsed.underlineLinks ?? defaultPreferences.underlineLinks,
      fontSize:
        parsed.fontSize && FONT_SIZES.includes(parsed.fontSize)
          ? parsed.fontSize
          : defaultPreferences.fontSize,
    }
  },
})

export const subscribePreferences = preferencesStore.subscribe
export const getPreferencesSnapshot = preferencesStore.getSnapshot
export const getServerPreferencesSnapshot = preferencesStore.getServerSnapshot
export const readPreferences = preferencesStore.read

export function savePreferences(preferences: Preferences) {
  preferencesStore.write(preferences)
  applyPreferences(preferences)
}

const FONT_SIZE_PX: Record<FontSize, string> = {
  smaller: "14px",
  small: "15px",
  default: "",
  large: "17px",
  larger: "18px",
}

/** Mirrors the values onto <html> as classes/attributes for the CSS rules. */
export function applyPreferences(preferences: Preferences) {
  const root = document.documentElement
  root.classList.toggle("pointer-cursor", preferences.pointerCursor)
  root.classList.toggle("underline-links", preferences.underlineLinks)
  if (preferences.fontSize === "default") {
    delete root.dataset.fontSize
  } else {
    root.dataset.fontSize = preferences.fontSize
  }
}

export function fontSizeToPx(size: FontSize): string {
  return FONT_SIZE_PX[size]
}

/** Blocking script for the root layout: applies stored preferences to <html>
    before first paint so the font scale never flashes at its default. */
export const preferencesScript = `try{var p=JSON.parse(localStorage.getItem("interface-preferences")||"{}");var r=document.documentElement;if(p.pointerCursor)r.classList.add("pointer-cursor");if(p.underlineLinks)r.classList.add("underline-links");if(p.fontSize&&p.fontSize!=="default")r.dataset.fontSize=p.fontSize}catch(e){}`
