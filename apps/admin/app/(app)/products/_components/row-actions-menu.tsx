"use client"

import {
  MoreHorizontal as MoreHorizontalIcon,
  Pencil as PencilIcon,
  Trash2 as TrashIcon,
} from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  ResponsiveMenu,
  ResponsiveMenuContent,
  ResponsiveMenuItem,
  ResponsiveMenuSeparator,
  ResponsiveMenuTrigger,
} from "@workspace/ui/components/responsive-menu"

/**
 * Shared three-dot row menu for the product registries (brands, classes,
 * variants): edit always, delete gated by the caller's `deleteDisabled`
 * (seeded rows are immutable). One menu instead of three copies.
 */
export function RegistryRowMenu({
  label,
  onEdit,
  onDelete,
  deleteDisabled = false,
}: {
  /** Screen-reader label, e.g. «اقدام‌های برند». */
  label: string
  onEdit: () => void
  onDelete: () => void
  deleteDisabled?: boolean
}) {
  return (
    <ResponsiveMenu>
      <ResponsiveMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
        <span className="sr-only">{label}</span>
        <MoreHorizontalIcon className="size-4" />
      </ResponsiveMenuTrigger>
      <ResponsiveMenuContent align="end">
        <ResponsiveMenuItem onClick={onEdit}>
          <PencilIcon size={16} />
          ویرایش
        </ResponsiveMenuItem>
        <ResponsiveMenuSeparator />
        <ResponsiveMenuItem
          variant="destructive"
          disabled={deleteDisabled}
          onClick={onDelete}
        >
          <TrashIcon size={16} />
          حذف
        </ResponsiveMenuItem>
      </ResponsiveMenuContent>
    </ResponsiveMenu>
  )
}
