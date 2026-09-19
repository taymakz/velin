import { apiClient } from "@/lib/api"

export interface RoleSummary {
  id: string
  name: string
  code: string
  description: string | null
  level: number
  isSystem: boolean
  isActive: boolean
  createdAt: string
  permissions: string[]
  memberCount: number
}

interface CreateRoleInput {
  name: string
  code: string
  description?: string | null
  level: number
}

interface UpdateRoleInput {
  name?: string
  description?: string
  level?: number
  isActive?: boolean
}

class RbacService {
  /** All roles, each carrying its full permission list + member count. */
  async listRoles() {
    const res = await apiClient.get<{ items: RoleSummary[] }>(
      "/admin/rbac/roles"
    )
    return res.data
  }

  async getRole(id: string) {
    const res = await apiClient.get<RoleSummary>(`/admin/rbac/roles/${id}`)
    return res.data
  }

  async createRole(input: CreateRoleInput) {
    const res = await apiClient.post<{
      id: string
      name: string
      code: string
      level: number
    }>("/admin/rbac/roles", input)
    return res.data
  }

  async updateRole(id: string, patch: UpdateRoleInput) {
    const res = await apiClient.patch<RoleSummary>(
      `/admin/rbac/roles/${id}`,
      patch
    )
    return res.data
  }

  async deleteRole(id: string) {
    await apiClient.delete(`/admin/rbac/roles/${id}`)
  }

  /** Atomically replaces the role's full permission set. */
  async setPermissions(id: string, permissions: string[]) {
    await apiClient.put(`/admin/rbac/roles/${id}/permissions`, { permissions })
  }

  /** The platform permission catalog (every enum value). */
  async listPermissions() {
    const res = await apiClient.get<{ items: string[] }>(
      "/admin/rbac/permissions"
    )
    return res.data
  }
}

export const rbacService = new RbacService()
