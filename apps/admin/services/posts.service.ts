import { apiClient } from "@/lib/api"

import type { Post } from "@/app/(app)/blogs/_data/posts"

// In-process mock - `Date` fields never cross a wire, so no reviving.
class PostsService {
  async list() {
    const res = await apiClient.get<{ items: Post[] }>("/admin/posts")
    return res.data.items
  }
}

export const postsService = new PostsService()
