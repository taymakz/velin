import { apiClient } from "@/lib/api"

import type {
  MediaItem,
  MediaType,
  WireMedia,
} from "@/app/(app)/media/_data/media"

/** Revive the transport shape: the mock sends ISO date strings over JSON. */
function reviveMedia(row: WireMedia): MediaItem {
  return { ...row, createdAt: new Date(row.createdAt) }
}

export type MediaListParams = {
  q?: string | null
  qneg?: boolean
  type?: MediaType[] | null
  smin?: number | null
  smax?: number | null
}

export type MediaPage = {
  items: MediaItem[]
  total: number
  /** The library is fetched 60 at a time for the infinite scroll. */
  page: number
  hasMore: boolean
}

class MediaService {
  /** One server-filtered, server-sliced page of the library. */
  async list(
    params: MediaListParams & { page: number; pageSize: number }
  ): Promise<MediaPage> {
    const search = new URLSearchParams()
    search.set("page", String(params.page))
    search.set("pageSize", String(params.pageSize))
    if (params.q) search.set("q", params.q)
    if (params.qneg) search.set("qneg", "1")
    if (params.type?.length) search.set("type", params.type.join(","))
    if (params.smin !== null && params.smin !== undefined)
      search.set("smin", String(params.smin))
    if (params.smax !== null && params.smax !== undefined)
      search.set("smax", String(params.smax))

    const res = await apiClient.get<{
      items: WireMedia[]
      total: number
      page: number
      hasMore: boolean
    }>(`/admin/media?${search.toString()}`)
    return {
      items: res.data.items.map(reviveMedia),
      total: res.data.total,
      page: res.data.page,
      hasMore: res.data.hasMore,
    }
  }
}

export const mediaService = new MediaService()
