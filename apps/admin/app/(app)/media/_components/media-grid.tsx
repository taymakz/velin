"use client"

import * as React from "react"
import { FileTextIcon, ImageIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { InfiniteMasonry } from "@workspace/ui/components/infinite-masonry"
import { toFaNumber } from "@workspace/ui/lib/format"

import type { MediaItem } from "../_data/media"
import { MediaCard } from "./media-card"
import { MASONRY, useAppScrollParent, useMasonryLayout } from "./use-masonry-layout"

/** The virtualized masonry itself: measures the container, wires the
    infinite-load sentinel, and renders the end/empty states. Pure presentation
    over the passed data - the query lives in MediaGallery. */
export function MediaGrid({
  items,
  total,
  loading,
  hasMore,
  onLoadMore,
  remeasureKey,
  hasActiveFilters,
  onClearFilters,
  onOpen,
  onFullscreen,
}: {
  items: MediaItem[]
  total: number
  loading: boolean
  hasMore: boolean
  onLoadMore: () => void
  /** Changes when the Filters bar above grows/shrinks (chips wrap) - the
      masonry's scrollMargin must re-measure with it. */
  remeasureKey: string
  hasActiveFilters: boolean
  onClearFilters: () => void
  onOpen: (item: MediaItem) => void
  onFullscreen: (item: MediaItem) => void
}) {
  const scrollParent = useAppScrollParent()
  const { containerRef, estimateSize, scrollMargin } = useMasonryLayout({
    scrollParent,
    measureKey: remeasureKey,
  })

  // Loading tail: media-shaped placeholders (varied heights so the masonry
  // tail reads like real cards while the next page streams in).
  const renderLoadingItem = React.useCallback((index: number) => {
    const aspects = ["aspect-4/3", "aspect-square", "aspect-video"]
    return (
      <div
        aria-hidden="true"
        className={`min-w-0 animate-pulse overflow-hidden rounded-lg bg-muted/40 ${aspects[index % aspects.length]}`}
      />
    )
  }, [])

  return (
    // Reserved min-height keeps the filters→content distance stable - the
    // block below never collapses to zero height.
    <div ref={containerRef} className="min-h-[50vh] min-w-0">
      <InfiniteMasonry
        items={items}
        getItemKey={(item) => item.id}
        renderItem={(item, index) => (
          <MediaCard
            item={item}
            priority={index < 8}
            onOpen={onOpen}
            onFullscreen={onFullscreen}
          />
        )}
        onLoadMore={onLoadMore}
        hasMore={hasMore}
        loading={loading}
        renderLoadingItem={renderLoadingItem}
        scrollElement={scrollParent}
        scrollMargin={scrollMargin}
        estimateSize={estimateSize}
        minColumnWidth={MASONRY.minColumnWidth}
        maxColumns={MASONRY.maxColumns}
        gap={MASONRY.gap}
        overscan={4}
        animateItems={false}
        ariaLabel="کتابخانه رسانه"
        // p-0 removes the section's default inner padding so the
        // virtualizer's content box is exactly this container's width -
        // estimateSize must use the same width the columns are laid out
        // in, otherwise the total height drifts and the last row can
        // spill over the end state below.
        className="rounded-xl border-0 bg-transparent p-0"
        endState={
          <span className="inline-flex items-center gap-2 pt-10">
            <FileTextIcon className="size-4" />
            {toFaNumber(total)} رسانه - پایان کتابخانه
          </span>
        }
        emptyState={
          <Empty className="min-h-64 border-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ImageIcon />
              </EmptyMedia>
              <EmptyTitle>رسانه‌ای یافت نشد</EmptyTitle>
              <EmptyDescription>
                {hasActiveFilters
                  ? "هیچ رسانه‌ای با این فیلترها مطابقت ندارد."
                  : "هنوز رسانه‌ای در کتابخانه وجود ندارد."}
              </EmptyDescription>
            </EmptyHeader>
            {hasActiveFilters ? (
              <EmptyContent>
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={onClearFilters}
                >
                  پاک کردن فیلترها
                </Button>
              </EmptyContent>
            ) : null}
          </Empty>
        }
      />
    </div>
  )
}
