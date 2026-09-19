"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { EyeIcon, SearchIcon } from "lucide-react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  ResponsiveDialog,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { useScrollToTopOnPageChange } from "@workspace/ui/hooks/use-scroll-to-top-on-page-change"

import { ScrollFadeBox } from "@/components/scroll-fade-box"
import { TablePaginationFooter } from "../../_components/table-pagination-footer"
import { UserCell } from "../../users/_components/user-cell"

import {
  feedbackCategoryBadgeClass,
  feedbackCategoryLabels,
  feedbackStatusBadgeClass,
  feedbackStatusLabels,
  type Feedback,
  type FeedbackCategory,
  type FeedbackStatus,
} from "../_data/feedbacks"
import { queryStaleTimes } from "@/lib/query-config"
import { feedbacksService } from "@/services/feedbacks.service"

type StatusFilter = FeedbackStatus | "all"

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "همه" },
  { value: "new", label: "جدید" },
  { value: "read", label: "خوانده‌شده" },
  { value: "replied", label: "پاسخ داده شد" },
  { value: "archived", label: "بایگانی" },
]

/** Opening a feedback marks it read; category/status are admin-editable
    through selects and reflect back into the table. */
function FeedbackViewDialog({
  feedback,
  category,
  status,
  onCategoryChange,
  onStatusChange,
  onOpenChange,
}: {
  feedback: Feedback | null
  category: FeedbackCategory
  status: FeedbackStatus
  onCategoryChange: (category: FeedbackCategory) => void
  onStatusChange: (status: FeedbackStatus) => void
  onOpenChange: (open: boolean) => void
}) {
  return (
    <ResponsiveDialog open={feedback !== null} onOpenChange={onOpenChange}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-lg">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>مشاهده بازخورد</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {feedback ? formatDate(feedback.createdAt, "yyyy/MM/dd HH:mm") : ""}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        {feedback ? (
          <ResponsiveDialogPanel className="space-y-4 overflow-x-clip px-4 pb-2">
            {/* فرستنده - user details together in one block */}
            {/* Stacked on small screens so the long email never squeezes
                the sender block or pans sideways. */}
            <div className="flex min-w-0 flex-col gap-2 rounded-lg bg-muted/40 p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <UserCell
                userId={feedback.id}
                name={feedback.name}
                status="active"
                link={false}
                phone={feedback.phone}
              />
              <span
                dir="ltr"
                className="min-w-0 max-w-full truncate text-right text-xs text-muted-foreground sm:max-w-[50%]"
              >
                {feedback.email}
              </span>
            </div>

            {/* موضوع و پیام - subject + message together */}
            <div className="space-y-2">
              <span className="text-xs text-muted-foreground">موضوع</span>
              <p className="text-sm font-medium break-words">
                {feedback.subject}
              </p>
            </div>
            <div className="space-y-2">
              <span className="text-xs text-muted-foreground">پیام</span>
              <ScrollArea className="max-h-48 rounded-lg bg-muted/40 p-3 text-sm leading-6 break-words">
                {feedback.message}
              </ScrollArea>
            </div>
          </ResponsiveDialogPanel>
        ) : null}

        <ResponsiveDialogFooter className="grid grid-cols-1 gap-2 px-4 sm:flex sm:flex-row sm:items-center">
          <Select
            value={status}
            onValueChange={(value) => onStatusChange(value as FeedbackStatus)}
          >
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue>{feedbackStatusLabels[status]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(feedbackStatusLabels) as FeedbackStatus[]).map(
                (s) => (
                  <SelectItem key={s} value={s}>
                    {feedbackStatusLabels[s]}
                  </SelectItem>
                )
              )}
            </SelectContent>
          </Select>
          <Select
            value={category}
            onValueChange={(value) =>
              onCategoryChange(value as FeedbackCategory)
            }
          >
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue>{feedbackCategoryLabels[category]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(feedbackCategoryLabels) as FeedbackCategory[]).map(
                (c) => (
                  <SelectItem key={c} value={c}>
                    {feedbackCategoryLabels[c]}
                  </SelectItem>
                )
              )}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            className="w-full sm:ms-auto sm:w-auto"
            onClick={() => onOpenChange(false)}
          >
            بستن
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/** Contact-us submissions: KPI strip, search + status tabs, and a list
    that opens the full message in a dialog (marking it read). */
export function FeedbacksTable() {
  const [query, setQuery] = React.useState("")
  const [status, setStatus] = React.useState<StatusFilter>("all")
  const [statuses, setStatuses] = React.useState<
    Record<string, FeedbackStatus>
  >({})
  const [categories, setCategories] = React.useState<
    Record<string, FeedbackCategory>
  >({})
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 20,
  })
  // Anchor for scroll-to-top on page change.
  const tableTopRef = React.useRef<HTMLDivElement>(null)

  // With useSuspenseQuery the (app) layout boundary holds the previous page
  // until the submissions land, so `feedbacks` is always defined below.
  const { data: feedbacks } = useSuspenseQuery({
    queryKey: ["feedbacks", "list"],
    queryFn: () => feedbacksService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  // Admin edits override the fetched status/category; unset ids fall back
  // to the row's own value, so an empty map reads as "pristine data".
  const statusOf = React.useCallback(
    (f: Feedback) => statuses[f.id] ?? f.status,
    [statuses]
  )
  const categoryOf = React.useCallback(
    (f: Feedback) => categories[f.id] ?? f.category,
    [categories]
  )

  const counts = React.useMemo(() => {
    const by = (s: FeedbackStatus) =>
      feedbacks.filter((f) => statusOf(f) === s).length
    return {
      all: feedbacks.length,
      new: by("new"),
      read: by("read"),
      replied: by("replied"),
      archived: by("archived"),
    }
  }, [feedbacks, statusOf])

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return feedbacks
      .filter((f) => (status === "all" ? true : statusOf(f) === status))
      .filter((f) =>
        q
          ? `${f.name} ${f.email} ${f.phone} ${f.subject} ${f.message}`
              .toLowerCase()
              .includes(q)
          : true
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
  }, [feedbacks, query, status, statusOf])

  const selected = selectedId
    ? (feedbacks.find((f) => f.id === selectedId) ?? null)
    : null
  const selectedStatus = selected ? (statuses[selected.id] ?? "new") : "new"
  const selectedCategory = selected
    ? (categories[selected.id] ?? selected.category)
    : "question"

  const pageCount = Math.max(
    1,
    Math.ceil(filtered.length / pagination.pageSize)
  )
  const safeIndex = Math.min(pagination.pageIndex, pageCount - 1)
  const pageRows = filtered.slice(
    safeIndex * pagination.pageSize,
    (safeIndex + 1) * pagination.pageSize
  )
  // Smooth-scroll to table top on page/limit change.
  useScrollToTopOnPageChange(tableTopRef, safeIndex, pagination.pageSize)

  const openFeedback = (feedback: Feedback) => {
    setSelectedId(feedback.id)
    if (statuses[feedback.id] === "new") {
      setStatuses((prev) => ({ ...prev, [feedback.id]: "read" }))
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative w-full max-w-64">
          <SearchIcon className="absolute inset-y-0 inset-s-2.5 my-auto size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPagination((p) => ({ ...p, pageIndex: 0 }))
            }}
            placeholder="جستجوی بازخورد…"
            className="ps-8"
          />
        </div>
        <Tabs
          value={status}
          onValueChange={(value) => {
            setStatus(value as StatusFilter)
            setPagination((p) => ({ ...p, pageIndex: 0 }))
          }}
          variant="line"
          className="max-w-full min-w-0"
        >
          <ScrollFadeBox>
            <TabsList aria-label="وضعیت بازخورد">
              {STATUS_TABS.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </ScrollFadeBox>
        </Tabs>
      </div>

      <div ref={tableTopRef} className="scroll-mt-16 overflow-x-auto">
      <Table variant="card" className="min-w-160">
        <TableHeader>
          <TableRow>
            <TableHead className="w-[22%]">فرستنده</TableHead>
            <TableHead className="w-[40%]">موضوع</TableHead>
            <TableHead className="w-[10%]">دسته</TableHead>
            <TableHead className="w-[12%]">وضعیت</TableHead>
            <TableHead className="w-[12%]">تاریخ</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {pageRows.length ? (
            pageRows.map((feedback) => (
              <TableRow
                key={feedback.id}
                className="cursor-pointer"
                onClick={() => openFeedback(feedback)}
              >
                <TableCell>
                  <UserCell
                    userId={feedback.id}
                    name={feedback.name}
                    status="active"
                    link={false}
                  />
                </TableCell>
                <TableCell>
                  <span className="flex max-w-md min-w-0 flex-col">
                    <span className="truncate text-sm">{feedback.subject}</span>
                    <span className="mt-0.5 truncate text-xs text-muted-foreground">
                      {feedback.message}
                    </span>
                  </span>
                </TableCell>
                <TableCell>
                  <Badge
                    className={`border-transparent text-xss ${feedbackCategoryBadgeClass[categories[feedback.id] ?? feedback.category]}`}
                  >
                    {
                      feedbackCategoryLabels[
                        categories[feedback.id] ?? feedback.category
                      ]
                    }
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge
                    className={`border-transparent text-xss ${feedbackStatusBadgeClass[statuses[feedback.id] ?? feedback.status]}`}
                  >
                    {
                      feedbackStatusLabels[
                        statuses[feedback.id] ?? feedback.status
                      ]
                    }
                  </Badge>
                </TableCell>
                <TableCell className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                  {formatDate(feedback.createdAt, "yyyy/MM/dd")}
                </TableCell>
                <TableCell>
                  <Button
                    leadingIcon={EyeIcon}
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground"
                    onClick={(e) => {
                      e.stopPropagation()
                      openFeedback(feedback)
                    }}
                  >
                    مشاهده
                  </Button>
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell
                colSpan={6}
                className="py-10 text-center text-sm text-muted-foreground"
              >
                بازخوردی یافت نشد - عبارت جستجو یا فیلتر وضعیت را تغییر دهید.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      </div>

      <TablePaginationFooter
        filteredCount={filtered.length}
        totalCount={feedbacks.length}
        pagination={{ ...pagination, pageIndex: safeIndex }}
        pageCount={pageCount}
        canPreviousPage={safeIndex > 0}
        canNextPage={safeIndex < pageCount - 1}
        onFirstPage={() => setPagination((p) => ({ ...p, pageIndex: 0 }))}
        onPreviousPage={() =>
          setPagination((p) => ({
            ...p,
            pageIndex: Math.max(0, p.pageIndex - 1),
          }))
        }
        onNextPage={() =>
          setPagination((p) => ({
            ...p,
            pageIndex: Math.min(pageCount - 1, p.pageIndex + 1),
          }))
        }
        onLastPage={() =>
          setPagination((p) => ({ ...p, pageIndex: pageCount - 1 }))
        }
        onGoToPage={(page) =>
          setPagination((p) => ({ ...p, pageIndex: page - 1 }))
        }
        onLimitChange={(limit) =>
          setPagination((p) => ({ ...p, pageSize: limit, pageIndex: 0 }))
        }
      />

      <FeedbackViewDialog
        feedback={selected}
        category={selectedCategory}
        status={selectedStatus}
        onCategoryChange={(category) =>
          selectedId &&
          setCategories((prev) => ({ ...prev, [selectedId]: category }))
        }
        onStatusChange={(st) =>
          selectedId && setStatuses((prev) => ({ ...prev, [selectedId]: st }))
        }
        onOpenChange={(open) => {
          if (!open) setSelectedId(null)
        }}
      />
    </div>
  )
}
