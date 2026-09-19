"use client"

import { useQueryClient } from "@tanstack/react-query"

import { PageHeader } from "@/components/layout/page-header"
import { CreateRoleModal } from "./role-modals"
import { PermissionsMatrix } from "./rbac-matrix"

/** Sticky bar (with the create action at its end) + the matrix. Both read the
    shared react-query cache, so a role created here appears in the list
    without prop plumbing. */
export function PermissionsPageClient() {
  const queryClient = useQueryClient()

  const handleRoleCreated = (role: { id: string }) => {
    void queryClient.invalidateQueries({ queryKey: ["rbac", "roles"] })
    return role
  }

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="نقش‌ها و دسترسی‌ها">
        <CreateRoleModal onCreated={handleRoleCreated} />
      </PageHeader>
      <div className="p-4 lg:p-6">
        <PermissionsMatrix />
      </div>
    </div>
  )
}
