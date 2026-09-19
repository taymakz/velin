import { apiClient } from "@/lib/api"

interface LoginCheckResult {
  section: "otp" | "password"
  otpChannel?: "SMS" | "TELEGRAM"
}

interface LoginRequestResult {
  channel: "SMS" | "TELEGRAM"
  expiresAt: string
  resent: boolean
}

interface AdminMe {
  user: {
    id: string
    phone: string
    firstName: string | null
    lastName: string | null
    avatarUrl: string | null
    hasPassword: boolean
    securityVersion?: number
    status?: string
  }
  roles: {
    id: string
    name: string
    code: string
    level: number
    assignedAt: string
  }[]
  permissions: string[]
}

class AuthService {
  /**
   * First step of the login form. Tells the UI which path to render; for
   * passwordless accounts the OTP is sent inline by this call.
   */
  async loginCheck(phone: string) {
    const res = await apiClient.post<LoginCheckResult>(
      "/admin/auth/login/check",
      { phone },
      { skipAuthRefresh: true }
    )
    return res.data
  }

  /** Re-send / force-SMS an OTP for an existing challenge. */
  async loginRequest(phone: string, forceChannel?: "SMS" | "TELEGRAM") {
    const res = await apiClient.post<LoginRequestResult>(
      "/admin/auth/login/request",
      { phone, forceChannel },
      { skipAuthRefresh: true }
    )
    return res.data
  }

  /** Verify password; MFA-enabled accounts get `{ section: "mfa" }`. */
  async loginPassword(phone: string, password: string) {
    const res = await apiClient.post<{
      section: "done" | "mfa"
      permissions?: string[]
    }>(
      "/admin/auth/login/password",
      { phone, password },
      { skipAuthRefresh: true }
    )
    return res.data
  }

  async loginOtpVerify(phone: string, code: string) {
    const res = await apiClient.post<{
      section: "done"
      permissions: string[]
    }>(
      "/admin/auth/login/otp-verify",
      { phone, code },
      { skipAuthRefresh: true }
    )
    return res.data
  }

  async loginMfa(code: string) {
    const res = await apiClient.post<{
      section: "done"
      permissions: string[]
    }>("/admin/auth/login/mfa", { code }, { skipAuthRefresh: true })
    return res.data
  }

  async loginMfaBackup(code: string) {
    const res = await apiClient.post<{
      section: "done"
      permissions: string[]
    }>("/admin/auth/login/mfa-backup", { code }, { skipAuthRefresh: true })
    return res.data
  }

  async getAdminMe() {
    const res = await apiClient.get<AdminMe>("/admin/auth/me")
    return res.data
  }

  /**
   * Silent refresh-token renewal (template simulator): rotates both demo
   * tokens and reports the access lifetime in seconds. The client loop in
   * `lib/silent-refresh.ts` schedules the next renewal just before expiry.
   */
  async refreshSession() {
    const res = await apiClient.post<{
      accessToken: string
      refreshToken: string
      expiresIn: number
    }>("/admin/auth/refresh", null, { skipAuthRefresh: true })
    return res.data
  }

  async logout() {
    await apiClient.post("/admin/auth/logout", null, { skipAuthRefresh: true })
  }
}

export const authService = new AuthService()
