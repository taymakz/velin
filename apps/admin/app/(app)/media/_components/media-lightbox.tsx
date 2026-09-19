"use client"

import * as React from "react"
import Image from "next/image"
import { XIcon } from "lucide-react"
import { m as motion, useReducedMotion } from "motion/react"

import { Button } from "@workspace/ui/components/button"

import type { MediaItem } from "../_data/media"

/** Content-only fullscreen modal: a dimmed backdrop tinted with the item's own
    tiny blur placeholder (a data URL - no extra download, no full-viewport
    `blur-2xl` paint cost), the media in a fixed aspect-ratio stage so the
    frame never shifts when metadata arrives, and a close action in the top
    corner. Enter/exit is opacity-only (compositor work) and skipped entirely
    under `prefers-reduced-motion`. */
export function MediaLightbox({
  item,
  onClose,
}: {
  item: MediaItem | null
  onClose: () => void
}) {
  const reduceMotion = useReducedMotion()
  const closeRef = React.useRef<HTMLButtonElement>(null)
  // Latest-callback ref: the subscription below must not resubscribe (and
  // redo the scroll-lock bookkeeping) whenever the parent passes a new
  // onClose identity.
  const onCloseRef = React.useRef(onClose)
  React.useEffect(() => {
    onCloseRef.current = onClose
  })

  React.useEffect(() => {
    if (!item) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current()
    }
    window.addEventListener("keydown", onKey)
    // Lock the app scroller behind the lightbox - otherwise the page still
    // scrolls (and shows the scroll cursor) while the lightbox is open.
    const scroller = document.querySelector<HTMLElement>("main.content-scroll")
    const previousScroller = scroller?.style.overflow
    const previousBody = document.body.style.overflow
    if (scroller) scroller.style.overflow = "hidden"
    document.body.style.overflow = "hidden"
    // Move focus to the close action so keyboard users land inside the
    // dialog; the dialog unmounts on close and focus returns naturally.
    // preventScroll: focusing must never move the page behind the overlay.
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      window.removeEventListener("keydown", onKey)
      if (scroller) scroller.style.overflow = previousScroller ?? ""
      document.body.style.overflow = previousBody
    }
  }, [item])

  if (!item) return null
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={item.name}
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15, ease: "easeOut" }}
      className="fixed inset-0 z-100 flex items-center justify-center overflow-hidden bg-black/70 p-4 sm:p-10"
      onClick={onClose}
    >
      {/* Backdrop tint: the item's own tiny blur placeholder stretched as a
          CSS background - zero network cost, one static paint, opacity-only
          overlay above it. Never a full-viewport filtered next/image. */}
      <div
        aria-hidden
        className="absolute inset-0 overflow-hidden"
        style={{
          backgroundImage: `url(${item.blurDataURL})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0.35,
        }}
      />

      <div
        className="relative max-h-full"
        style={{
          aspectRatio: `${item.width} / ${item.height}`,
          width: `min(100%, calc(85vh * ${item.width / item.height}))`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {item.type === "video" ? (
          <video
            src={item.url}
            poster={item.thumb}
            controls
            playsInline
            preload="metadata"
            className="absolute inset-0 h-full w-full rounded-lg object-contain shadow-2xl"
          />
        ) : (
          <Image
            src={item.url}
            alt={item.name}
            width={item.width}
            height={item.height}
            placeholder="blur"
            blurDataURL={item.blurDataURL}
            sizes="90vw"
            fetchPriority="high"
            className="absolute inset-0 h-full w-full rounded-lg object-contain shadow-2xl"
          />
        )}
      </div>

      <Button
        ref={closeRef}
        variant="ghost"
        size="icon"
        type="button"
        aria-label="بستن"
        className="absolute inset-e-4 top-4 bg-black/40 text-white hover:bg-black/60 hover:text-white"
        onClick={onClose}
      >
        <XIcon className="size-5" />
      </Button>
    </motion.div>
  )
}
