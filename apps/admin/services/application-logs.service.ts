import { apiClient } from "@/lib/api"

export type ApplicationLogSeverity = "DEBUG" | "INFO" | "WARN" | "ERROR"
export type ApplicationLogKind =
  "HTTP" | "WS" | "JOB" | "CRON" | "SYSTEM" | "INTERNAL" | "CLI"

export interface ApplicationLog {
  id: string
  severity: ApplicationLogSeverity
  kind: ApplicationLogKind
  service: string
  environment: string
  requestId: string
  correlationId: string | null
  actorUserId: string | null
  actorType: string | null
  method: string | null
  path: string | null
  route: string | null
  ipAddress: string | null
  userAgent: string | null
  statusCode: number | null
  durationMs: number | null
  message: string
  context: string | null
  occurredAt: string
}

export interface ApplicationLogPage {
  items: ApplicationLog[]
  total: number
  page: number
  pageSize: number
}

class ApplicationLogsService {
  async list(params: {
    page?: number
    pageSize?: number
    severity?: string
    kind?: string
  }) {
    const search = new URLSearchParams()
    search.set("page", String(params.page ?? 1))
    search.set("pageSize", String(params.pageSize ?? 50))
    if (params.severity) search.set("severity", params.severity)
    if (params.kind) search.set("kind", params.kind)

    const res = await apiClient.get<ApplicationLogPage>(
      `/admin/application-logs?${search.toString()}`
    )
    return res.data
  }
}

export const applicationLogsService = new ApplicationLogsService()
