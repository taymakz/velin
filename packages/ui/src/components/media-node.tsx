"use client"

import * as React from "react"

import type { TImageElement, TMediaEmbedElement, TVideoElement } from "platejs"
import type { PlateElementProps } from "platejs/react"

import { useImage, useMediaState } from "@platejs/media/react"
import { PlateElement } from "platejs/react"

import { cn } from "@workspace/ui/lib/utils"

export function ImageElement(props: PlateElementProps<TImageElement>) {
  // Double-click opens Plate's full-screen image preview.
  const { props: imageProps } = useImage()

  return (
    <PlateElement {...props} className="flex justify-center py-2.5">
      <figure className="m-0 max-w-full">
        <img
          {...imageProps}
          alt={(props.element.alt as string | undefined) ?? ""}
          className={cn(
            "max-h-135 w-full max-w-full rounded-lg border border-border/40 object-cover"
          )}
        />
      </figure>
      {props.children}
    </PlateElement>
  )
}

export function VideoElement(props: PlateElementProps<TVideoElement>) {
  const { unsafeUrl } = useMediaState()

  return (
    <PlateElement {...props} className="flex justify-center py-2.5">
      <figure className="m-0 w-full">
        <video
          src={unsafeUrl}
          controls
          className="w-full rounded-lg border border-border/40"
        />
      </figure>
      {props.children}
    </PlateElement>
  )
}

export function MediaEmbedElement(
  props: PlateElementProps<TMediaEmbedElement>
) {
  const { embed, unsafeUrl } = useMediaState()
  const url = embed?.url ?? unsafeUrl

  return (
    <PlateElement {...props} className="flex justify-center py-2.5">
      <div className="w-full">
        <iframe
          className="aspect-video w-full rounded-lg border-0"
          src={url}
          title="رسانه جاسازی‌شده"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
          allowFullScreen
        />
      </div>
      {props.children}
    </PlateElement>
  )
}
