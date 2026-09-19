import { apiClient } from "@/lib/api"

import type { ContentComment } from "@/app/(app)/comments/_data/comments"

// In-process mock - `Date` fields never cross a wire, so no reviving.
class CommentsService {
  async list() {
    const res = await apiClient.get<{ items: ContentComment[] }>(
      "/admin/comments"
    )
    return res.data.items
  }
}

export const commentsService = new CommentsService()
