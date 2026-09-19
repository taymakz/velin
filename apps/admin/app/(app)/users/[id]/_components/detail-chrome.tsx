"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, usePathname } from "next/navigation"
import { ChevronLeft } from "lucide-react"

import { useSidebar } from "@workspace/ui/components/sidebar"
import { PageHeader } from "@/components/layout/page-header"
import { Button, type ButtonIcon } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { findStoredUserById, useUser } from "../../_data/user-store"

function BackIcon({ className, ...props }: React.ComponentProps<ButtonIcon>) {
  return (
    <ChevronLeft
      {...props}
      className={cn("size-4 rtl:rotate-180", className)}
    />
  )
}

/** User detail pins the sidebar open on desktop (lg+) - same treatment as
    the profile section, so the per-user tabs stay visible. */
export function UserSidebarLock() {
  const { isMobile, open, setOpen } = useSidebar()

  React.useEffect(() => {
    if (!isMobile && !open) setOpen(true)
  }, [isMobile, open, setOpen])

  React.useEffect(() => {
    document.documentElement.classList.add("sidebar-locked")
    return () => document.documentElement.classList.remove("sidebar-locked")
  }, [])

  return null
}

/** Mobile (<lg) header for the user detail area - the sidebar is a sheet
    there, so the title + back action live in the page header instead. */
export function DetailMobileHeader() {
  const params = useParams<{ id: string }>()
  const pathname = usePathname()
  const user = useUser(params.id, findStoredUserById(params.id))

  // The redirect shim (/users/[id]) never paints content - skip the header.
  if (pathname === `/users/${params.id}`) return null

  return (
    <PageHeader
      title={user ? `کاربر - ${user.name}` : "کاربر"}
      className="lg:hidden"
    >
      <Button
        variant="ghost"
        size="sm"
        nativeButton={false}
        leadingIcon={BackIcon}
        render={<Link href="/users" />}
      >
        کاربران
      </Button>
    </PageHeader>
  )
}
