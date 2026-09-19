"use client"

import { SearchXIcon } from "lucide-react"
import { Xmark } from "reicon-react"

import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"

/**
 * The "nothing matches the current filters" state shared by the posts and the
 * products table: same illustration, copy and clear-filters button - only the
 * noun changes.
 */
export function FilteredEmptyState({
  title,
  onClear,
}: {
  title: string
  onClear: () => void
}) {
  return (
    <Empty className="border-0 py-10">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchXIcon size={16} />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>
          فیلترهای فعلی نتیجه‌ای ندارند - عبارت جستجو را تغییر دهید یا فیلترها
          را پاک کنید.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          leadingIcon={Xmark}
          variant="outline"
          size="sm"
          onClick={onClear}
        >
          پاک کردن فیلترها
        </Button>
      </EmptyContent>
    </Empty>
  )
}
