"use client"

import * as React from "react"
import Image from "next/image"
import { DownloadIcon, ExpandIcon, PlayIcon } from "lucide-react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"
import { toFaNumber } from "@workspace/ui/lib/format"

import { downloadMedia, formatBytes, type MediaItem } from "../_data/media"

/** One masonry card: blur-placeholder loading state, ویدیو badge on videos,
    hover overlay with quick fullscreen/download actions. Memoized - the
    masonry re-renders on every virtualizer scroll pass, and cards far from
    the changes must skip re-rendering. */
export const MediaCard = React.memo(function MediaCard({
  item,
  onOpen,
  onFullscreen,
  priority = false,
}: {
  item: MediaItem
  onOpen: (item: MediaItem) => void
  onFullscreen: (item: MediaItem) => void
  /** First-row cards: eager load + high fetch priority (likely LCP). */
  priority?: boolean
}) {
  const [downloading, setDownloading] = React.useState(false)

  const download = async () => {
    setDownloading(true)
    try {
      await downloadMedia(item)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${item.type === "video" ? "ویدیو" : "تصویر"} ${item.name}`}
      // content-visibility lets the browser skip layout/paint for cards far
      // below the fold - this is what keeps long masonry scrolling smooth.
      // Press feedback is transform-only (compositor work); every transition
      // below is opacity/transform-only and disabled under reduced motion.
      className="group relative min-w-0 cursor-pointer overflow-hidden rounded-lg bg-muted/40 shadow-xs transition-transform duration-150 ease-out outline-none [contain-intrinsic-size:auto_260px] [content-visibility:auto] focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-[0.98] motion-reduce:transition-none"
      onClick={() => onOpen(item)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onOpen(item)
        }
      }}
    >
      {/* Fixed aspect-ratio stage reserves the card's exact space before the
          thumbnail arrives - no layout shift on image load. `relative` makes
          it the positioned ancestor next/image's `fill` requires. */}
      <div
        className="relative w-full"
        style={{ aspectRatio: `${item.width} / ${item.height}` }}
      >
        {/* The blur placeholder is the loading state - no skeleton, no fade
            animation, zero per-card React state. Served through next/image
            (AVIF/WebP + correct widths via `sizes`); above-fold cards load
            eager with high priority. */}
        <Image
          src={item.thumb}
          alt={item.name}
          fill
          placeholder="blur"
          blurDataURL={item.blurDataURL}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "low"}
          decoding="async"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          className="object-cover"
        />
      </div>

      {item.type === "video" ? (
        <Badge
          variant="outline"
          className="absolute inset-s-2 top-2 bg-card shadow-xs"
        >
          <PlayIcon className="size-3" />
          ویدیو
        </Badge>
      ) : null}

      {/* Desktop hover overlay: name + size + quick actions. Opacity-only
          transition (compositor work), disabled under reduced motion. */}
      <div className="pointer-events-none absolute inset-0 hidden flex-col justify-end bg-linear-to-t from-black/70 via-black/20 to-transparent p-3 opacity-0 transition-opacity duration-200 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none md:flex">
        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0 text-white">
            <div className="truncate text-sm font-medium">{item.name}</div>
            <div className="mt-0.5 text-xss text-white/70 tabular-nums">
              {formatBytes(item.bytes)} · {toFaNumber(item.width)}×
              {toFaNumber(item.height)}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              type="button"
              aria-label={`حالت تمام‌صفحه ${item.name}`}
              className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              onClick={(e) => {
                e.stopPropagation()
                onFullscreen(item)
              }}
            >
              <ExpandIcon className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              type="button"
              aria-label={`دانلود ${item.name}`}
              disabled={downloading}
              className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              onClick={(e) => {
                e.stopPropagation()
                void download()
              }}
            >
              {downloading ? (
                <Spinner className="size-3.5" />
              ) : (
                <DownloadIcon className="size-3.5" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
})
