"use client"

// Image, video and embed (YouTube/Vimeo/…) support, wired to the node
// components in `@workspace/ui/components/media-node`.

import {
  ImagePlugin,
  MediaEmbedPlugin,
  VideoPlugin,
} from "@platejs/media/react"

import {
  ImageElement,
  MediaEmbedElement,
  VideoElement,
} from "@workspace/ui/components/media-node"

export const MediaKit = [
  ImagePlugin.withComponent(ImageElement),
  VideoPlugin.withComponent(VideoElement),
  MediaEmbedPlugin.withComponent(MediaEmbedElement),
]
