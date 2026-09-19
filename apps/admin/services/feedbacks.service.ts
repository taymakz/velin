import { apiClient } from "@/lib/api"

import type { Feedback } from "@/app/(app)/feedbacks/_data/feedbacks"

class FeedbacksService {
  async list() {
    // In-process mock - `Date` values pass through intact, so no wire/revive
    // mapping is needed here.
    const res = await apiClient.get<{ items: Feedback[] }>("/admin/feedbacks")
    return res.data.items
  }
}

export const feedbacksService = new FeedbacksService()
