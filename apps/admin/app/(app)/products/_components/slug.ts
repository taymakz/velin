"use client"

import * as React from "react"

import { useDebouncedCallback } from "@workspace/ui/hooks/use-debounced-callback"
import { toLatinSlug } from "@workspace/ui/lib/persian-slug"

/**
 * Slug validation is debounced (the uniqueness lookup walks the registry), so
 * the field has to say what it is currently doing: `typing` while a check is
 * queued, `ok` once the slug is confirmed free, `error` with the reason.
 */
export type SlugState =
  | { kind: "idle" }
  | { kind: "typing" }
  | { kind: "ok" }
  | { kind: "error"; message: string }

/**
 * Latin kebab-case slug for a title: lowercased, apostrophes dropped (so
 * «Levi's» becomes `levis`, not `levi-s`) and any other non-alphanumeric run
 * collapsed into a single dash by `toLatinSlug`.
 */
export function slugify(value: string, maxLength: number): string {
  return toLatinSlug(value.replace(/['’]/g, "")).slice(0, maxLength)
}

type UseSlugFieldOptions = {
  /** The dialog's open state - hydration runs on each false→true transition. */
  open: boolean
  /** The stored slug of the row being edited ("" for a new row). */
  initialSlug?: string
  /** Format plus uniqueness for one registry. Pure, so hydration reuses it. */
  validate: (slug: string, exceptId?: string) => SlugState
  /** The row being edited, so its own slug is not reported as taken. */
  exceptId?: string
  maxLength: number
}

/**
 * The slug state machine the brand and the category form both run: the field
 * follows the English title until it is typed by hand, every change queues a
 * debounced uniqueness check, and the settled state drives both the helper line
 * and the submit button.
 *
 * Hydration happens here rather than in the dialog because it runs during
 * render - an effect would cascade an extra pass, and doing it from a callback
 * passed in as a prop would re-run whenever React replays render work.
 */
export function useSlugField({
  open,
  initialSlug = "",
  validate,
  exceptId,
  maxLength,
}: UseSlugFieldOptions) {
  const [slug, setSlug] = React.useState("")
  /** False once the slug has been typed by hand - it stops tracking the title. */
  const [slugAuto, setSlugAuto] = React.useState(true)
  const [slugState, setSlugState] = React.useState<SlugState>({ kind: "idle" })

  // Adjust state during render on every false→true transition of `open`. The
  // stored slug is already unique, so its state settles synchronously instead
  // of leaving the submit button disabled behind a queued check.
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setSlug(initialSlug)
      setSlugAuto(true)
      setSlugState(validate(initialSlug, exceptId))
    }
  }

  const runCheck = React.useCallback(
    (value: string) => setSlugState(validate(value, exceptId)),
    [exceptId, validate]
  )
  const { call: queueCheck, cancel: cancelCheck } = useDebouncedCallback(
    runCheck,
    { delay: 400 }
  )

  /** Sets the slug and queues the debounced check behind it. */
  const applySlug = React.useCallback(
    (next: string) => {
      setSlug(next)
      if (!next.trim()) {
        cancelCheck()
        setSlugState({ kind: "idle" })
        return
      }
      setSlugState({ kind: "typing" })
      queueCheck(next)
    },
    [cancelCheck, queueCheck]
  )

  /**
   * Typed into the slug field directly: the slug stops tracking the English
   * title from here on, so a later title edit cannot overwrite the choice.
   */
  const editSlug = React.useCallback(
    (next: string) => {
      setSlugAuto(false)
      applySlug(next)
    },
    [applySlug]
  )

  /** Called from the English title's change handler while the slug is auto. */
  const followTitle = React.useCallback(
    (value: string) => {
      if (slugAuto) applySlug(slugify(value, maxLength))
    },
    [applySlug, maxLength, slugAuto]
  )

  /** «از نام انگلیسی» - back to tracking the title from its current value. */
  const adoptEnglishTitle = React.useCallback(
    (nameEn: string) => {
      setSlugAuto(true)
      applySlug(slugify(nameEn, maxLength))
    },
    [applySlug, maxLength]
  )

  return {
    slug,
    slugAuto,
    slugState,
    slugError: slugState.kind === "error" ? slugState.message : null,
    slugPending: slugState.kind === "typing",
    slugReady: slugState.kind === "ok",
    applySlug,
    editSlug,
    followTitle,
    adoptEnglishTitle,
    /** Drops a queued check so it cannot land after the dialog closes. */
    cancelSlugCheck: cancelCheck,
  }
}
