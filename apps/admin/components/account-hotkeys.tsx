"use client"

import { useRouter } from "next/navigation"

import { performLogout } from "@/components/auth/auth-bootstrap"

import { useHotkeys } from "@workspace/ui/hooks/use-hotkey"

/** Linear-style account shortcuts, active app-wide:
    - `G` then `S` → profile general (settings)
    - `Alt+Shift+Q` → log out
    Both are inert while typing or when modifiers (except the logout chord)
    are held. */
export function AccountHotkeys() {
  const router = useRouter()

  useHotkeys([
    {
      keys: ["alt", "shift", "q"],
      handler: () => {
        void performLogout().finally(() => {
          router.replace("/auth")
        })
      },
    },
    {
      keys: ["g", "s"],
      handler: () => router.push("/profile/general"),
    },
  ])

  return null
}
