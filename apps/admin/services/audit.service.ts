import { apiClient } from "@/lib/api"

export interface AuditLog {
  id: string
  domain: string
  eventType: string
  actionLabel: string
  outcome: "SUCCESS" | "FAILURE" | "DENIED"
  reason: string | null
  actorType: string
  actorUserId: string | null
  actorLabel: string | null
  targetUserId: string | null
  sessionId: string | null
  resourceType: string | null
  resourceId: string | null
  ipAddress: string | null
  userAgent: string | null
  metadata: Record<string, unknown>
  occurredAt: string
  actorFirstName: string | null
  actorLastName: string | null
  actorPhone: string
  actorAvatarURL: string | null
}

export interface AuditLogPage {
  items: AuditLog[]
  total: number
  page: number
  pageSize: number
}

class AuditService {
  async list(params: {
    page?: number
    pageSize?: number
    eventType?: string
    outcome?: string
    actorUserId?: string
  }) {
    const search = new URLSearchParams()
    search.set("page", String(params.page ?? 1))
    search.set("pageSize", String(params.pageSize ?? 20))
    if (params.eventType) search.set("eventType", params.eventType)
    if (params.outcome) search.set("outcome", params.outcome)
    if (params.actorUserId) search.set("actorUserId", params.actorUserId)

    const res = await apiClient.get<AuditLogPage>(
      `/admin/audit-logs?${search.toString()}`
    )
    return res.data
  }
}

export const auditService = new AuditService()
