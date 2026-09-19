import { apiClient } from "@/lib/api"

import type { User } from "@/app/(app)/users/_data/users"

/** Transport shape - `Date` cannot cross JSON, so the mock sends ISO strings. */
type WireUser = Omit<User, "createdAt"> & { createdAt: string }

function reviveUser(row: WireUser): User {
  return { ...row, createdAt: new Date(row.createdAt) }
}

class UsersService {
  async list() {
    const res = await apiClient.get<{ items: WireUser[] }>("/admin/users")
    return res.data.items.map(reviveUser)
  }
}

export const usersService = new UsersService()
