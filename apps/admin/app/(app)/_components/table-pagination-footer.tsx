"use client"

import { Button } from "@workspace/ui/components/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { toFa, toFaNumber } from "@workspace/ui/lib/format"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from "lucide-react"
import type { PaginationState } from "@tanstack/react-table"

import { JumpToPageInput } from "./jump-to-page-input"

const PAGE_SIZES = [20, 50, 100] as const

export function TablePaginationFooter({
  filteredCount,
  totalCount,
  pagination,
  pageCount,
  canPreviousPage,
  canNextPage,
  onFirstPage,
  onPreviousPage,
  onNextPage,
  onLastPage,
  onGoToPage,
  onLimitChange,
  countLabel = "سفارش",
}: {
  filteredCount: number
  totalCount: number
  pagination: PaginationState
  pageCount: number
  canPreviousPage: boolean
  canNextPage: boolean
  onFirstPage: () => void
  onPreviousPage: () => void
  onNextPage: () => void
  onLastPage: () => void
  onGoToPage: (page: number) => void
  onLimitChange: (limit: number) => void
  /** Noun after the result count - e.g. "سفارش", "نوشته". */
  countLabel?: string
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="text-sm text-muted-foreground">
        {toFaNumber(filteredCount)} {countLabel}
        {filteredCount !== totalCount && ` (از ${toFaNumber(totalCount)})`}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={String(pagination.pageSize)}
          onValueChange={(value) => onLimitChange(Number(value))}
        >
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger>
            {PAGE_SIZES.map((size) => (
              <SelectItem key={size} value={String(size)}>
                {toFa(size)} در صفحه
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {/* In RTL the first page sits on the right. */}
        <nav className="flex items-center gap-1" aria-label="صفحه‌بندی">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={onFirstPage}
            disabled={!canPreviousPage}
            aria-label="صفحه اول"
          >
            <ChevronsRightIcon className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={onPreviousPage}
            disabled={!canPreviousPage}
            aria-label="صفحه قبلی"
          >
            <ChevronRightIcon className="size-4" />
          </Button>
          <span className="px-1 text-sm whitespace-nowrap">
            صفحه {toFa(pagination.pageIndex + 1)} از{" "}
            {toFa(Math.max(1, pageCount))}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={onNextPage}
            disabled={!canNextPage}
            aria-label="صفحه بعدی"
          >
            <ChevronLeftIcon className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={onLastPage}
            disabled={!canNextPage}
            aria-label="صفحه آخر"
          >
            <ChevronsLeftIcon className="size-4" />
          </Button>
        </nav>
        {pageCount > 1 && (
          <JumpToPageInput
            page={pagination.pageIndex + 1}
            pageCount={pageCount}
            onGoToPage={onGoToPage}
          />
        )}
      </div>
    </div>
  )
}
