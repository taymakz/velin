import { create } from "zustand"

interface UserMe {
  id: string
  phone: string
  firstName: string | null
  lastName: string | null
  title?: string | null
  avatarUrl?: string | null
  hasPassword?: boolean
}

interface AuthState {
  user: UserMe | null
  /** Live permission list from the last /me fetch. */
  permissions: string[]
  bootstrapping: boolean
  authActionLoading: boolean
  sessionState: "unknown" | "authenticated" | "anonymous"

  setUser: (user: UserMe, permissions?: string[]) => void
  /** Merges a partial user (profile edits, hasPassword flag, …) without
      touching the permission list like a full `setUser` would. */
  patchUser: (patch: Partial<UserMe>) => void
  setBootstrapping: (bootstrapping: boolean) => void
  setAuthActionLoading: (loading: boolean) => void
  clearUser: () => void
  markAnonymous: () => void
  markAuthenticated: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  permissions: [],
  bootstrapping: true,
  authActionLoading: false,
  sessionState: "unknown",

  setUser: (user, permissions = []) =>
    set({ user, permissions, sessionState: "authenticated" }),
  patchUser: (patch) =>
    set((state) => ({
      user: state.user ? { ...state.user, ...patch } : state.user,
    })),
  setBootstrapping: (bootstrapping) => set({ bootstrapping }),
  setAuthActionLoading: (authActionLoading) => set({ authActionLoading }),
  clearUser: () => set({ user: null, permissions: [] }),
  markAnonymous: () =>
    set({ user: null, permissions: [], sessionState: "anonymous" }),
  markAuthenticated: () => set({ sessionState: "authenticated" }),
}))
