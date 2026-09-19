"use client"

import * as React from "react"

import { pressedKey } from "@workspace/ui/lib/keyboard"

const MODIFIER_KEYS = new Set([
  "ctrl",
  "meta",
  "cmd",
  "alt",
  "option",
  "shift",
  "mod",
])

/** True when the event target can receive text input - hotkeys that make
    sense app-wide (navigation, logout) must stay inert while typing. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  )
}

/** True while a floating layer (dialog, dropdown, command palette, …) is
    open - keys like Escape should dismiss those layers first. */
export function isOverlayOpen(): boolean {
  return Boolean(
    document.querySelector(
      [
        '[role="dialog"]',
        '[role="menu"]',
        '[data-slot="dialog"]',
        '[data-slot="alert-dialog"]',
        '[data-slot="drawer-popup"]',
        '[data-slot="popover-content"]',
        '[data-slot="dropdown-menu-content"]',
        '[data-slot="command-dialog"]',
      ].join(",")
    )
  )
}

type HotkeyMatcher = {
  /** Modifier names (`ctrl`, `meta`/`cmd`, `alt`, `shift`, `mod` for
      platform-aware Cmd/Ctrl) followed by the key: ["ctrl", "k"],
      ["alt", "shift", "q"]. Multiple non-modifier keys form a Linear-style
      ordered sequence pressed within 800ms of each other: ["g", "s"].
      Keys are matched layout-independently, so they keep working while the
      user types in another script (e.g. a Persian layout's "ی"). */
  keys: string[]
  handler: (event: KeyboardEvent) => void
  /** Fire even while an input is focused. @default false */
  allowInInput?: boolean
  /** Fire only while no dialog/popover is open. @default false */
  skipWhenOverlayOpen?: boolean
  /** @default true */
  preventDefault?: boolean
  /** Final veto before the handler runs - return false to swallow the press. */
  shouldFire?: (event: KeyboardEvent) => boolean
}

type ParsedHotkey = {
  mainKey: string
  ctrl: boolean
  meta: boolean
  alt: boolean
  shift: boolean
  /** Plain-key sequence (no modifiers), null for single chords. */
  sequence: string[] | null
}

const isApple = () =>
  typeof navigator !== "undefined" &&
  /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent)

function parseKeys(keys: string[]): ParsedHotkey {
  let ctrl = false
  let meta = false
  let alt = false
  let shift = false
  const plain: string[] = []

  for (const raw of keys) {
    const key = raw.toLowerCase()
    if (MODIFIER_KEYS.has(key)) {
      if (key === "ctrl") ctrl = true
      else if (key === "meta" || key === "cmd") meta = true
      else if (key === "alt" || key === "option") alt = true
      else if (key === "shift") shift = true
      else if (key === "mod") {
        if (isApple()) meta = true
        else ctrl = true
      }
    } else {
      plain.push(key)
    }
  }

  return {
    mainKey: plain[plain.length - 1] ?? "",
    ctrl,
    meta,
    alt,
    shift,
    sequence: plain.length > 1 ? plain : null,
  }
}

/**
 * Registers global keyboard shortcuts, Linear-style. Two shapes:
 *
 * - Chord - modifiers + one key, matched exactly: ["ctrl", "k"].
 * - Sequence - plain keys in order within 800ms: ["g", "s"].
 *
 * Chords are inert while an input is focused unless `allowInInput`; a
 * sequence resets instead, so finishing a chord never leaves a half-typed
 * sequence armed. Handlers stay live across renders - matcher objects are
 * read from a ref, so the listener attaches once.
 *
 * Keys are matched against the physical position when the active keyboard
 * layout produces a non-Latin character (see `pressedKey`), so shortcuts are
 * not lost while the user is typing in another language.
 */
export function useHotkeys(matchers: HotkeyMatcher[]) {
  const matchersRef = React.useRef(matchers)
  // Parsed once the listener is live - matcher key combos are treated as
  // static for the lifetime of the hook. (Previously a mis-destructured
  // useState exposed the array as `.current`, crashing every keydown.)
  const parsedRef = React.useRef<ParsedHotkey[]>([])
  const progressRef = React.useRef<number[]>([])

  // Sync handlers in an effect instead of mutating the ref during render.
  React.useEffect(() => {
    matchersRef.current = matchers
  })

  React.useEffect(() => {
    // Read via matchersRef so this setup effect stays dependency-free.
    parsedRef.current = matchersRef.current.map((matcher) =>
      parseKeys(matcher.keys)
    )
    function onKeyDown(event: KeyboardEvent) {
      // Layout-independent key ("ی" on a Persian layout resolves to "d"),
      // resilient to synthetic events (IME composition, autofill,
      // extensions) that arrive without a `key`.
      const key = pressedKey(event)
      const typing = isTypingTarget(event.target)

      matchersRef.current.forEach((matcher, index) => {
        const parsed = parsedRef.current[index]
        if (!parsed) return

        if (parsed.sequence) {
          // Sequences are plain keys only: any modifier or focus in an
          // editable element disarms the pending progress.
          if (typing || event.ctrlKey || event.metaKey || event.altKey) {
            progressRef.current[index] = 0
            return
          }
          const expected = parsed.sequence[progressRef.current[index] ?? 0]
          if (key === expected) {
            const next = (progressRef.current[index] ?? 0) + 1
            if (next === parsed.sequence.length) {
              progressRef.current[index] = 0
              if (matcher.preventDefault !== false) event.preventDefault()
              if (!matcher.shouldFire || matcher.shouldFire(event)) {
                matcher.handler(event)
              }
            } else {
              progressRef.current[index] = next
            }
          } else {
            progressRef.current[index] = key === parsed.sequence[0] ? 1 : 0
          }
          return
        }

        if (key !== parsed.mainKey) return
        if (
          event.ctrlKey !== parsed.ctrl ||
          event.metaKey !== parsed.meta ||
          event.altKey !== parsed.alt ||
          event.shiftKey !== parsed.shift
        ) {
          return
        }
        if (typing && !matcher.allowInInput) return
        if (matcher.skipWhenOverlayOpen && isOverlayOpen()) return
        if (matcher.preventDefault !== false) event.preventDefault()
        if (!matcher.shouldFire || matcher.shouldFire(event)) {
          matcher.handler(event)
        }
      })
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])
}
