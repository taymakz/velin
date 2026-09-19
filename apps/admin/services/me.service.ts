import { apiClient } from "@/lib/api"

// ── Types ────────────────────────────────────────────────────────────────

interface AdminProfile {
  id: string
  phone: string
  firstName: string | null
  lastName: string | null
  title?: string | null
  avatarUrl: string | null
  hasPassword?: boolean
}

interface AdminRoleRow {
  id: string
  name: string
  code: string
  level: number
  assignedAt: string
}

export interface SessionRow {
  id: string
  authMethod: "OTP" | "PASSWORD" | "PASSWORD_MFA"
  audience: "admin" | "app" | "website"
  ipAddress: string | null
  userAgent: string | null
  lastAccessAt: string
  expiresAt: string
  createdAt: string
  isCurrent: boolean
}

export type NotificationType =
  | "SYSTEM"
  | "USER"
  | "ORDER"
  | "PAYMENT"
  | "PROMOTION"
  | "TICKET"
  | "MODERATION"

export interface NotificationRow {
  id: string
  type: NotificationType
  title: string
  body: string | null
  linkUrl: string | null
  isRead: boolean
  readAt: string | null
  createdAt: string
  metadata: Record<string, unknown> | null
}

class MeService {
  // ── Profile ──

  async getMe() {
    const res = await apiClient.get<{
      user: AdminProfile & {
        securityVersion?: number
        status?: string
      }
      roles: AdminRoleRow[]
      permissions: string[]
    }>("/admin/me")
    return res.data
  }

  async updateProfile(patch: {
    firstName?: string | null
    lastName?: string | null
  }) {
    const res = await apiClient.patch<{ user: AdminProfile }>(
      "/admin/me/profile",
      patch
    )
    return res.data.user
  }

  async uploadAvatar(file: File) {
    const form = new FormData()
    form.append("file", file)
    const res = await apiClient.put<{ avatarUrl: string; storageKey: string }>(
      "/admin/me/avatar",
      form
    )
    return res.data
  }

  async deleteAvatar() {
    const res = await apiClient.delete<{ deleted: boolean }>("/admin/me/avatar")
    return res.data
  }

  // ── Phone change ──

  async requestPhoneChange(input: { phone: string }) {
    await apiClient.post("/admin/me/phone", input)
  }

  async verifyPhoneChange(input: { code: string }) {
    const res = await apiClient.post<{ user: { id: string; phone: string } }>(
      "/admin/me/phone/verify",
      input
    )
    return res.data
  }

  // ── Password ──

  async changePassword(currentPassword: string, newPassword: string) {
    await apiClient.put("/admin/me/password", {
      currentPassword,
      newPassword,
      confirmNewPassword: newPassword,
    })
  }

  async setPassword(newPassword: string) {
    await apiClient.put("/admin/me/password", {
      newPassword,
      confirmNewPassword: newPassword,
    })
  }

  async updatePassword(input: {
    currentPassword?: string
    newPassword: string
    confirmNewPassword: string
  }) {
    await apiClient.put("/admin/me/password", input)
  }

  async requestPasswordReset() {
    await apiClient.post("/admin/me/password/reset-request", {})
  }

  async verifyPasswordReset(code: string) {
    await apiClient.post("/admin/me/password/reset-verify", { code })
  }

  // ── Account deletion (confirm → OTP → delete) ──

  async requestAccountDeletion() {
    await apiClient.post("/admin/me/deletion/request", {})
  }

  async verifyAccountDeletion(input: { code: string }) {
    await apiClient.post("/admin/me/deletion/verify", input)
  }

  // ── Sessions ──

  async listSessions() {
    const res = await apiClient.get<{
      currentSessionId: string | null
      sessions: SessionRow[]
    }>("/admin/me/sessions")
    return res.data
  }

  async terminateSession(sessionId: string) {
    await apiClient.post("/admin/me/sessions/terminate", { sessionId })
  }

  async terminateAllSessions() {
    await apiClient.post("/admin/me/sessions/terminate-all")
  }

  // ── Notifications ──

  async listNotifications(params: {
    page?: number
    pageSize?: number
    unreadOnly?: boolean
  }) {
    const query = new URLSearchParams({
      page: String(params.page ?? 1),
      pageSize: String(params.pageSize ?? 20),
      unreadOnly: String(params.unreadOnly ?? false),
    })
    const res = await apiClient.get<{
      items: NotificationRow[]
      total: number
      unreadCount: number
      page: number
      pageSize: number
    }>(`/admin/me/notifications?${query.toString()}`)
    return res.data
  }

  async markNotificationRead(id: string) {
    await apiClient.post(`/admin/me/notifications/${id}/read`, {})
  }

  async markAllNotificationsRead() {
    const res = await apiClient.post<{ marked: number }>(
      "/admin/me/notifications/read-all",
      {}
    )
    return res.data.marked
  }

  // ── Telegram ──

  async telegramStatus() {
    const res = await apiClient.get<
      | {
          linked: true
          chatId: string
          username: string | null
          linkedAt: string
        }
      | { linked: false }
    >("/admin/me/telegram/status")
    return res.data
  }

  async startTelegramLink() {
    const res = await apiClient.get<{
      code: string
      botUsername: string
      deepLink: string
      expiresIn: number
    }>("/admin/me/telegram/start-link")
    return res.data
  }

  async unlinkTelegram() {
    await apiClient.delete("/admin/me/telegram")
  }

  // ── MFA (TOTP) ──

  async getMfaStatus() {
    const res = await apiClient.get<{ enabled: boolean }>("/admin/me/mfa")
    return res.data
  }

  async setupMfa() {
    const res = await apiClient.post<{ secret: string; otpAuthUrl: string }>(
      "/admin/me/mfa/setup",
      null
    )
    return res.data
  }

  async enableMfa(code: string) {
    const res = await apiClient.post<{ backupCodes: string[] }>(
      "/admin/me/mfa/enable",
      { code }
    )
    return res.data.backupCodes
  }

  async disableMfa(code: string) {
    await apiClient.post("/admin/me/mfa/disable", { code })
  }
}

export const meService = new MeService()
