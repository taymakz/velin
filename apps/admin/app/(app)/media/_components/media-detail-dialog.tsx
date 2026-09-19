"use client"

import * as React from "react"
import Image from "next/image"
import { DownloadIcon, ExpandIcon } from "lucide-react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  ResponsiveDialog,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { Spinner } from "@workspace/ui/components/spinner"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"

import { downloadMedia, formatBytes, type MediaItem } from "../_data/media"

function DetailRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/30 px-3 py-2.5 last:border-b-0">
      <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
      <span className="min-w-0 text-left text-sm font-medium">{children}</span>
    </div>
  )
}

export function MediaDetailDialog({
  item,
  onOpenChange,
  onFullscreen,
}: {
  item: MediaItem | null
  onOpenChange: (open: boolean) => void
  onFullscreen: (item: MediaItem) => void
}) {
  const [downloading, setDownloading] = React.useState(false)

  const download = async () => {
    if (!item) return
    setDownloading(true)
    try {
      await downloadMedia(item)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <ResponsiveDialog open={item !== null} onOpenChange={onOpenChange}>
      {item ? (
        <ResponsiveDialogPopup dir="rtl" className="max-w-lg p-0">
          {/* Fixed aspect-ratio stage capped at 40vh - the whole dialog stays
              short enough to never scroll, and tall media letterboxes on the
              black stage. Quick fullscreen/download live in the title row;
              there is no footer. */}
          <div className="flex w-full justify-center overflow-hidden bg-black">
            <div
              className="relative"
              style={{
                aspectRatio: `${item.width} / ${item.height}`,
                width: `min(100%, calc(40vh * ${item.width / item.height}))`,
              }}
            >
              {item.type === "video" ? (
                <video
                  src={item.url}
                  poster={item.thumb}
                  controls
                  playsInline
                  preload="metadata"
                  className="absolute inset-0 h-full w-full"
                />
              ) : (
                <Image
                  src={item.url}
                  alt={item.name}
                  fill
                  placeholder="blur"
                  blurDataURL={item.blurDataURL}
                  sizes="(max-width: 768px) 100vw, 512px"
                  className="object-contain"
                />
              )}
            </div>
          </div>

          <ResponsiveDialogHeader className="flex-row items-start justify-between gap-2 text-right">
            <div className="min-w-0">
              <ResponsiveDialogTitle>{item.name}</ResponsiveDialogTitle>
              <ResponsiveDialogDescription>
                {item.type === "video"
                  ? "ویدیوی رسانه‌ای از کتابخانه"
                  : "تصویر از کتابخانه رسانه"}
              </ResponsiveDialogDescription>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                type="button"
                aria-label={`حالت تمام‌صفحه ${item.name}`}
                onClick={() => onFullscreen(item)}
              >
                <ExpandIcon className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                type="button"
                aria-label={`دانلود ${item.name}`}
                disabled={downloading}
                onClick={() => void download()}
              >
                {downloading ? (
                  <Spinner className="size-3.5" />
                ) : (
                  <DownloadIcon className="size-3.5" />
                )}
              </Button>
            </div>
          </ResponsiveDialogHeader>

          <ResponsiveDialogPanel>
            <dl className="overflow-hidden rounded-[8px] border border-border/60">
              <DetailRow label="نوع">
                <Badge variant="outline">
                  {item.type === "video" ? "ویدیو" : "تصویر"}
                </Badge>
              </DetailRow>
              <DetailRow label="ابعاد">
                <span dir="ltr" className="font-mono tabular-nums">
                  {toFaNumber(item.width)} × {toFaNumber(item.height)}
                </span>
              </DetailRow>
              <DetailRow label="حجم فایل">{formatBytes(item.bytes)}</DetailRow>
              <DetailRow label="نویسنده">{item.author}</DetailRow>
              <DetailRow label="تاریخ">
                {formatDate(item.createdAt, "yyyy/MM/dd")}
              </DetailRow>
              <DetailRow label="شناسه">
                <span dir="ltr" className="font-mono text-xs">
                  {item.id}
                </span>
              </DetailRow>
            </dl>
          </ResponsiveDialogPanel>
        </ResponsiveDialogPopup>
      ) : null}
    </ResponsiveDialog>
  )
}
