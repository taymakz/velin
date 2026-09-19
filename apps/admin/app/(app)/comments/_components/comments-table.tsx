"use client"

import * as React from "react"

import { TableShell } from "@/components/table-shell"
import Link from "next/link"
import {
  parseAsArrayOf,
  parseAsBoolean,
  parseAsInteger,
  parseAsIsoDate,
  parseAsString,
  parseAsStringEnum,
  useQueryStates,
} from "nuqs"
import { useSuspenseQuery } from "@tanstack/react-query"
import {
  ArrowUpDownIcon,
  EyeIcon,
  MessageCircleQuestionIcon,
  MessageSquareIcon,
  MinusIcon,
  PlusIcon,
  SearchXIcon,
  StarIcon,
} from "lucide-react"
import {
  columnVisibilityFeature,
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_datetime,
  tableFeatures,
  useTable,
  type ColumnVisibilityState,
  type PaginationState,
} from "@tanstack/react-table"
import {
  Ban,
  Calendar,
  Check,
  MessageSquare,
  SearchNormal,
  Status,
  Xmark,
} from "reicon-react"

import { useScrollToTopOnPageChange } from "@workspace/ui/hooks/use-scroll-to-top-on-page-change"
import { useIsMobile } from "@workspace/ui/hooks/use-mobile"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@workspace/ui/components/hover-card"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  ResponsiveDialog,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { toastManager } from "@workspace/ui/components/toast"
import { Tip, TooltipProvider } from "@workspace/ui/components/tooltip"
import { formatDate, type DateRange } from "@workspace/ui/lib/persian-date"
import { toEnDigits, toFaNumber } from "@workspace/ui/lib/format"
import { Filters } from "@workspace/ui/components/filters/filters"
import { JalaliRangeEditor } from "@workspace/ui/components/filters/jalali-range-editor"
import {
  createFilterQuery,
  createFilterRule,
  flattenFilterConditions,
  flattenFilterRules,
} from "@workspace/ui/components/filters/filters-query"
import type {
  FilterField,
  FilterNode,
  FilterQuery,
} from "@workspace/ui/components/filters/filters-types"
import {
  FA_FILTER_LABELS,
  FA_FILTER_OPERATOR_LABELS,
} from "@workspace/ui/components/filters/filters-fa"

import {
  COMMENT_KINDS,
  COMMENT_STATUSES,
  COMMENT_TARGETS,
  commentKindLabels,
  commentStatusDotClass,
  commentStatusLabels,
  commentTargetLabels,
  getCommentAuthor,
  getCommentTarget,
  type CommentKind,
  type CommentStatus,
  type CommentTarget,
  type ContentComment,
} from "../_data/comments"
import { TablePaginationFooter } from "../../_components/table-pagination-footer"
import { UserCell } from "../../users/_components/user-cell"
import { queryStaleTimes } from "@/lib/query-config"
import { commentsService } from "@/services/comments.service"

const features = tableFeatures({
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSortingFeature,
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  sortFns: { datetime: sortFn_datetime },
})

type CommentsTableFeatures = typeof features

// Highlights the matched substring - used for body/author search hits.
function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim()
  if (!q) return <>{text}</>
  const lower = text.toLowerCase()
  const needle = q.toLowerCase()
  const parts: React.ReactNode[] = []
  let i = 0
  let key = 0
  for (;;) {
    const found = lower.indexOf(needle, i)
    if (found === -1) {
      parts.push(<React.Fragment key={key++}>{text.slice(i)}</React.Fragment>)
      break
    }
    if (found > i)
      parts.push(
        <React.Fragment key={key++}>{text.slice(i, found)}</React.Fragment>
      )
    parts.push(
      <mark
        key={key++}
        className="rounded-sm bg-amber-700 px-0.5 font-medium text-white"
      >
        {text.slice(found, found + needle.length)}
      </mark>
    )
    i = found + needle.length
  }
  return <>{parts}</>
}

const columnHelper = createColumnHelper<CommentsTableFeatures, ContentComment>()

const columnLabels: Record<string, string> = {
  comment: "نظر",
  target: "محتوا",
  kind: "نوع",
  rating: "امتیاز",
  status: "وضعیت",
}

const HIDEABLE_COLUMNS = Object.keys(columnLabels)

const SORT_IDS = ["createdAt"] as const
type SortId = (typeof SORT_IDS)[number]

const KIND_DOT_CLASS: Record<CommentKind, string> = {
  comment: "bg-sky-500",
  question: "bg-amber-500",
}

const postsFilters = {
  q: parseAsString,
  qneg: parseAsBoolean,
  status: parseAsArrayOf(
    parseAsStringEnum<CommentStatus>([...COMMENT_STATUSES])
  ),
  kind: parseAsArrayOf(parseAsStringEnum<CommentKind>([...COMMENT_KINDS])),
  target: parseAsArrayOf(
    parseAsStringEnum<CommentTarget>([...COMMENT_TARGETS])
  ),
  from: parseAsIsoDate,
  to: parseAsIsoDate,
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(20),
  cols: parseAsArrayOf(parseAsString),
  sort: parseAsStringEnum<SortId>([...SORT_IDS]).withDefault("createdAt"),
  order: parseAsStringEnum(["asc", "desc"]).withDefault("desc"),
}

type CommentListParams = {
  q: string | null
  qneg: boolean
  status: CommentStatus[] | null
  kind: CommentKind[] | null
  target: CommentTarget[] | null
  from: Date | null
  to: Date | null
}

const SINGLE_RULE_FIELDS = ["q", "status", "kind", "target", "joined"]

function toDateValue(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value
  if (typeof value === "string") {
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }
  return null
}

const COMMENT_FILTER_FIELDS: FilterField[] = [
  {
    id: "q",
    label: "جستجو",
    type: "text",
    operators: [{ value: "contains", label: "شامل" }],
    defaultOperator: "contains",
    placeholder: "متن، نویسنده یا شناسه…",
    icon: <SearchNormal size={16} />,
  },
  {
    id: "status",
    label: "وضعیت",
    type: "select",
    options: COMMENT_STATUSES.map((value) => ({
      value,
      label: commentStatusLabels[value],
      icon: (
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${commentStatusDotClass[value]}`}
        />
      ),
    })),
    searchable: false,
    icon: <Status size={16} />,
  },
  {
    id: "kind",
    label: "نوع",
    type: "select",
    options: COMMENT_KINDS.map((value) => ({
      value,
      label: commentKindLabels[value],
      icon: (
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${KIND_DOT_CLASS[value]}`}
        />
      ),
    })),
    searchable: false,
    icon: <MessageSquare size={16} />,
  },
  {
    id: "target",
    label: "محتوا",
    type: "select",
    options: COMMENT_TARGETS.map((value) => ({
      value,
      label: commentTargetLabels[value],
    })),
    searchable: false,
    icon: <Calendar size={16} />,
  },
  {
    id: "joined",
    label: "بازه ثبت",
    type: "text",
    operators: [{ value: "between", label: "بین", arity: "range" }],
    defaultOperator: "between",
    editor: JalaliRangeEditor,
    renderValue: ({ values }) => {
      const from = toDateValue(values[0])
      const to = toDateValue(values[1])
      if (!from) return <>…</>
      return (
        <span className="whitespace-nowrap tabular-nums">
          {formatDate(from, "yyyy/MM/dd")}
          {to ? ` تا ${formatDate(to, "yyyy/MM/dd")}` : " تا …"}
        </span>
      )
    },
    icon: <Calendar size={16} />,
  },
]

function queryToParams(query: FilterQuery): CommentListParams {
  const params: CommentListParams = {
    q: null,
    qneg: false,
    status: null,
    kind: null,
    target: null,
    from: null,
    to: null,
  }
  const statusSet = new Set<CommentStatus>()
  const kindSet = new Set<CommentKind>()
  const targetSet = new Set<CommentTarget>()
  for (const condition of flattenFilterConditions(query)) {
    const inSet = <T extends string>(
      allowed: readonly T[],
      values: unknown[]
    ) => {
      const allowedSet = new Set<string>(allowed)
      return values.filter((v): v is T =>
        typeof v === "string" ? allowedSet.has(v) : false
      )
    }
    if (condition.field === "q") {
      const value = condition.values.find(
        (v) => typeof v === "string" && v.trim() !== ""
      )
      if (typeof value === "string") {
        params.q = value
        params.qneg =
          condition.operator === "not_contains" || condition.negated === true
      }
    } else if (condition.field === "status") {
      const picked = inSet(COMMENT_STATUSES, condition.values)
      const pickedSet = new Set(picked)
      const list =
        condition.operator === "is_none_of" ||
        condition.operator === "is_not" ||
        condition.negated
          ? COMMENT_STATUSES.filter((s) => !pickedSet.has(s))
          : picked
      for (const s of list) statusSet.add(s)
    } else if (condition.field === "kind") {
      const picked = inSet(COMMENT_KINDS, condition.values)
      const pickedSet = new Set(picked)
      const list =
        condition.operator === "is_none_of" ||
        condition.operator === "is_not" ||
        condition.negated
          ? COMMENT_KINDS.filter((k) => !pickedSet.has(k))
          : picked
      for (const k of list) kindSet.add(k)
    } else if (condition.field === "target") {
      const picked = inSet(COMMENT_TARGETS, condition.values)
      const pickedSet = new Set(picked)
      const list =
        condition.operator === "is_none_of" ||
        condition.operator === "is_not" ||
        condition.negated
          ? COMMENT_TARGETS.filter((t) => !pickedSet.has(t))
          : picked
      for (const t of list) targetSet.add(t)
    } else if (condition.field === "joined") {
      params.from = toDateValue(condition.values[0])
      params.to = toDateValue(condition.values[1])
    }
  }
  if (statusSet.size > 0) params.status = [...statusSet]
  if (kindSet.size > 0) params.kind = [...kindSet]
  if (targetSet.size > 0) params.target = [...targetSet]
  return params
}

function paramsToQuery(params: CommentListParams): FilterQuery {
  const rules: FilterNode[] = []
  if (params.q) {
    rules.push(
      createFilterRule({
        id: "rule-q",
        path: ["q"],
        operator: params.qneg ? "not_contains" : "contains",
        value: params.q,
      })
    )
  }
  if (params.status && params.status.length > 0) {
    rules.push(
      createFilterRule({
        id: "rule-status",
        path: ["status"],
        operator: "is_any_of",
        value: [...params.status],
      })
    )
  }
  if (params.kind && params.kind.length > 0) {
    rules.push(
      createFilterRule({
        id: "rule-kind",
        path: ["kind"],
        operator: "is_any_of",
        value: [...params.kind],
      })
    )
  }
  if (params.target && params.target.length > 0) {
    rules.push(
      createFilterRule({
        id: "rule-target",
        path: ["target"],
        operator: "is_any_of",
        value: [...params.target],
      })
    )
  }
  if (params.from || params.to) {
    rules.push(
      createFilterRule({
        id: "rule-joined",
        path: ["joined"],
        operator: "between",
        value: [params.from, params.to],
      })
    )
  }
  return createFilterQuery(rules)
}

function paramsKey(params: CommentListParams): string {
  return JSON.stringify({
    ...params,
    from: params.from?.toISOString() ?? null,
    to: params.to?.toISOString() ?? null,
  })
}

// Combined search haystack - matched against the URL `q` param.
const searchable = (c: ContentComment) =>
  `${c.id} ${c.body} ${getCommentAuthor(c).name}`.toLowerCase()

function StatusBadge({ status }: { status: CommentStatus }) {
  return (
    <Badge variant="outline" className="gap-1.5">
      <span
        aria-hidden="true"
        className={`size-2 rounded-full ${commentStatusDotClass[status]}`}
      />
      {commentStatusLabels[status]}
    </Badge>
  )
}

/** نظر reads as a quiet neutral pill; پرسش gets the standout amber pill with
    a question glyph so questions pop out of the list at a glance. */
function KindBadge({ kind }: { kind: CommentKind }) {
  if (kind === "question") {
    return (
      <span className="inline-flex w-fit items-center gap-1 rounded-full border border-amber-200 bg-amber-500/15 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-amber-800 dark:border-amber-500/30 dark:text-amber-300">
        <MessageCircleQuestionIcon className="size-3.5" />
        {commentKindLabels[kind]}
      </span>
    )
  }
  return (
    <span className="inline-flex w-fit items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs whitespace-nowrap text-muted-foreground">
      <MessageSquareIcon className="size-3.5" />
      {commentKindLabels[kind]}
    </span>
  )
}

function ActionsCell({
  comment,
  onPreview,
  onAccept,
  onReject,
}: {
  comment: ContentComment
  onPreview: (comment: ContentComment) => void
  onAccept: (comment: ContentComment) => void
  onReject: (comment: ContentComment) => void
}) {
  return (
    <TooltipProvider delay={300}>
      <div className="flex items-center gap-0.5">
        <Tip label="مشاهده" side="bottom">
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:text-foreground"
            aria-label="مشاهده"
            onClick={() => onPreview(comment)}
          >
            <EyeIcon className="size-4" />
          </Button>
        </Tip>
        {/* Fast one-click moderation - no dropdown. Admins answer on the
            public page, so there is deliberately no reply action. */}
        <Tip label="تأیید" side="bottom">
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-emerald-600 hover:text-emerald-700"
            aria-label="تأیید"
            disabled={comment.status === "accepted"}
            onClick={() => onAccept(comment)}
          >
            <Check size={16} />
          </Button>
        </Tip>
        <Tip label="رد" side="bottom">
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-destructive hover:text-destructive"
            aria-label="رد"
            disabled={comment.status === "rejected"}
            onClick={() => onReject(comment)}
          >
            <Ban size={16} />
          </Button>
        </Tip>
      </div>
    </TooltipProvider>
  )
}

/** Attached content: blog post (cover + title, links to the admin post page)
    or product (image + name + price). */
function TargetCell({ comment }: { comment: ContentComment }) {
  const info = getCommentTarget(comment)
  if (!info) {
    return (
      <span className="text-xs text-muted-foreground">محتوا حذف شده است</span>
    )
  }
  if (info.target === "blog") {
    const { post } = info
    return (
      <div className="flex items-center gap-2.5">
        {post.cover ? (
          <img
            src={post.cover}
            alt=""
            loading="lazy"
            className="h-12 w-20 shrink-0 rounded-lg border border-border object-cover"
          />
        ) : null}
        <div className="flex min-w-0 flex-col">
          <Link
            href={`/blogs/${post.id}`}
            className="line-clamp-1 w-fit max-w-48 text-sm font-medium underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {post.title}
          </Link>
          <span className="text-xs text-muted-foreground">بلاگ</span>
        </div>
      </div>
    )
  }
  const { product } = info
  return (
    <div className="flex items-center gap-2.5">
      <img
        src={product.image}
        alt=""
        loading="lazy"
        className="size-10 shrink-0 rounded-lg border border-border object-cover"
      />
      <div className="flex min-w-0 flex-col">
        <Link
          href="#"
          className="line-clamp-1 w-fit max-w-48 text-sm font-medium underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {product.name}
        </Link>
        <span className="text-xs text-muted-foreground">محصول</span>
      </div>
    </div>
  )
}

/** The clamped comment text plus نقاط قوت/ضعف chips. Hovering (tapping on
    touch) opens a popover with the full text - useful when the body is
    truncated - along with the complete pros/cons lists. */
function CommentBodyCell({
  comment,
  query,
}: {
  comment: ContentComment
  query: string
}) {
  const isMobile = useIsMobile()
  const hasPoints = comment.pros.length > 0 || comment.cons.length > 0

  const trigger = (
    <span className="line-clamp-2 cursor-default text-start text-sm leading-6 text-foreground/90 transition-colors outline-none hover:text-foreground focus-visible:text-foreground">
      <Highlight text={comment.body} query={query} />
    </span>
  )

  const content = (
    <div className="flex w-80 flex-col gap-3 p-3">
      <p className="text-sm leading-7">{comment.body}</p>
      {hasPoints ? (
        <div className="flex flex-col gap-2 border-t pt-2.5">
          {comment.pros.length > 0 ? (
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                نقاط قوت
              </span>
              {comment.pros.map((pro) => (
                <span
                  key={pro}
                  className="flex items-center gap-1.5 text-sm text-muted-foreground"
                >
                  <PlusIcon className="size-3.5 text-emerald-600" />
                  {pro}
                </span>
              ))}
            </div>
          ) : null}
          {comment.cons.length > 0 ? (
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-rose-700 dark:text-rose-400">
                نقاط ضعف
              </span>
              {comment.cons.map((con) => (
                <span
                  key={con}
                  className="flex items-center gap-1.5 text-sm text-muted-foreground"
                >
                  <MinusIcon className="size-3.5 text-rose-600" />
                  {con}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {isMobile ? (
        <Popover>
          <PopoverTrigger render={trigger} nativeButton={false} />
          <PopoverContent align="start" className="w-80 p-0">
            {content}
          </PopoverContent>
        </Popover>
      ) : (
        <HoverCard>
          <HoverCardTrigger render={trigger} />
          <HoverCardContent align="start" className="w-80 p-0">
            {content}
          </HoverCardContent>
        </HoverCard>
      )}
      {hasPoints ? (
        <span className="flex flex-wrap gap-1">
          {comment.pros.map((pro) => (
            <Badge
              key={pro}
              className="gap-0.5 border-transparent bg-emerald-500/10 px-1.5 py-0 text-xss text-emerald-700 dark:text-emerald-400"
            >
              <PlusIcon className="size-3" />
              {pro}
            </Badge>
          ))}
          {comment.cons.map((con) => (
            <Badge
              key={con}
              className="gap-0.5 border-transparent bg-rose-500/10 px-1.5 py-0 text-xss text-rose-700 dark:text-rose-400"
            >
              <MinusIcon className="size-3" />
              {con}
            </Badge>
          ))}
        </span>
      ) : null}
    </div>
  )
}

// Full comment detail in a responsive dialog (bottom sheet on mobile).
function CommentDetailDialog({
  comment,
  onOpenChange,
}: {
  comment: ContentComment | null
  onOpenChange: (open: boolean) => void
}) {
  const author = comment ? getCommentAuthor(comment) : null
  const info = comment ? getCommentTarget(comment) : null
  return (
    <ResponsiveDialog
      open={comment !== null}
      onOpenChange={onOpenChange}
    >
      <ResponsiveDialogPopup dir="rtl" className="max-w-lg">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>مشاهده نظر</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {comment ? formatDate(comment.createdAt, "yyyy/MM/dd HH:mm") : ""}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        {comment ? (
          <ResponsiveDialogPanel className="space-y-4 px-4 pb-2">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 p-3">
              {author ? (
                <UserCell
                  userId={author.id}
                  name={author.name}
                  status={author.status}
                  link={false}
                />
              ) : null}
              <span className="flex items-center gap-1.5">
                <KindBadge kind={comment.kind} />
                <StatusBadge status={comment.status} />
              </span>
            </div>
            <div className="space-y-2">
              <span className="text-xs text-muted-foreground">متن نظر</span>
              <p className="text-sm leading-7">{comment.body}</p>
            </div>
            {info ? (
              <div className="space-y-2">
                <span className="text-xs text-muted-foreground">محتوا</span>
                <TargetCell comment={comment} />
              </div>
            ) : null}
            {comment.rating !== null ? (
              <span className="inline-flex items-center gap-1 text-sm tabular-nums">
                <StarIcon className="size-3.5 fill-amber-400 text-amber-400" />
                {toFaNumber(comment.rating)}
              </span>
            ) : null}
            {comment.pros.length > 0 || comment.cons.length > 0 ? (
              <span className="flex flex-wrap gap-1">
                {comment.pros.map((pro) => (
                  <Badge
                    key={pro}
                    className="gap-0.5 border-transparent bg-emerald-500/10 px-1.5 py-0 text-xss text-emerald-700 dark:text-emerald-400"
                  >
                    <PlusIcon className="size-3" />
                    {pro}
                  </Badge>
                ))}
                {comment.cons.map((con) => (
                  <Badge
                    key={con}
                    className="gap-0.5 border-transparent bg-rose-500/10 px-1.5 py-0 text-xss text-rose-700 dark:text-rose-400"
                  >
                    <MinusIcon className="size-3" />
                    {con}
                  </Badge>
                ))}
              </span>
            ) : null}
          </ResponsiveDialogPanel>
        ) : null}
        <ResponsiveDialogFooter className="px-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            بستن
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

function makeColumns(deps: {
  query: string
  onPreview: (comment: ContentComment) => void
  onAccept: (comment: ContentComment) => void
  onReject: (comment: ContentComment) => void
}) {
  const { query } = deps
  return columnHelper.columns([
    columnHelper.accessor("createdAt", {
      id: "comment",
      header: ({ column }) => (
        <Button
          trailingIcon={ArrowUpDownIcon}
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          نظر
        </Button>
      ),
      cell: ({ row }) => {
        const c = row.original
        const author = getCommentAuthor(c)
        return (
          <div className="flex max-w-md min-w-64 flex-col gap-1">
            <UserCell
              userId={author.id}
              name={author.name}
              status={author.status}
              highlight={query}
              nameNode={<Highlight text={author.name} query={query} />}
            />
            <CommentBodyCell comment={c} query={query} />
            <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
              {formatDate(c.createdAt, "yyyy/MM/dd")}
            </span>
          </div>
        )
      },
    }),
    columnHelper.display({
      id: "target",
      header: "محتوا",
      enableSorting: false,
      cell: ({ row }) => <TargetCell comment={row.original} />,
    }),
    columnHelper.display({
      id: "kind",
      header: "نوع",
      enableSorting: false,
      cell: ({ row }) => <KindBadge kind={row.original.kind} />,
    }),
    columnHelper.display({
      id: "rating",
      header: "امتیاز",
      enableSorting: false,
      cell: ({ row }) => {
        const rating = row.original.rating
        if (rating === null) {
          return <span className="text-xs text-muted-foreground">-</span>
        }
        return (
          <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
            <StarIcon className="size-3.5 fill-amber-400 text-amber-400" />
            {toFaNumber(rating)}
          </span>
        )
      },
    }),
    columnHelper.display({
      id: "status",
      header: "وضعیت",
      enableSorting: false,
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    }),
    columnHelper.display({
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const comment = row.original
        return (
          <ActionsCell
            comment={comment}
            onPreview={deps.onPreview}
            onAccept={deps.onAccept}
            onReject={deps.onReject}
          />
        )
      },
    }),
  ])
}

/** Filter/accept/reject wiring for CommentsTable, in a custom hook: keeps
    the component itself down to composition + JSX. */
function useCommentsTableCore() {
  // The moderation queue loads through the mock API; with useSuspenseQuery the
  // (app) layout boundary holds the previous page until the data lands, and
  // the filter/sort/paginate pipeline below runs on data that always exists.
  const commentsQuery = useSuspenseQuery({
    queryKey: ["comments", "list"],
    queryFn: () => commentsService.list(),
    staleTime: queryStaleTimes.frequent,
  })
  const allComments = commentsQuery.data

  const [filters, setFilters] = useQueryStates(postsFilters)

  // Local-only UI state: mock moderation until real endpoints exist.
  const [overrides, setOverrides] = React.useState<
    Record<string, Partial<ContentComment>>
  >({})

  const searchValue = filters.q ?? ""
  const dateRange: DateRange | undefined = React.useMemo(
    () =>
      filters.from
        ? { from: filters.from, to: filters.to ?? undefined }
        : undefined,
    [filters.from, filters.to]
  )

  const [query, setQuery] = React.useState<FilterQuery>(() =>
    paramsToQuery({
      q: filters.q,
      qneg: filters.qneg ?? false,
      status: filters.status,
      kind: filters.kind,
      target: filters.target,
      from: filters.from,
      to: filters.to,
    })
  )
  const handleQueryChange = React.useCallback(
    (next: FilterQuery) => {
      setQuery(next)
      const params = queryToParams(next)
      setFilters({ ...params, page: null })
    },
    [setFilters]
  )
  const handleBeforeQueryChange = React.useCallback((next: FilterQuery) => {
    const seen = new Set<string>()
    for (const rule of flattenFilterRules(next)) {
      const field = rule.path[0] ?? ""
      if (SINGLE_RULE_FIELDS.includes(field) && seen.has(field)) {
        return false
      }
      seen.add(field)
    }
    return true
  }, [])
  if (
    paramsKey(queryToParams(query)) !==
    paramsKey({
      q: filters.q,
      qneg: filters.qneg ?? false,
      status: filters.status,
      kind: filters.kind,
      target: filters.target,
      from: filters.from,
      to: filters.to,
    })
  ) {
    setQuery(
      paramsToQuery({
        q: filters.q,
        qneg: filters.qneg ?? false,
        status: filters.status,
        kind: filters.kind,
        target: filters.target,
        from: filters.from,
        to: filters.to,
      })
    )
  }

  const sorting = React.useMemo(
    () => [{ id: filters.sort, desc: filters.order === "desc" }],
    [filters.sort, filters.order]
  )

  const setStatus = React.useCallback(
    (comment: ContentComment, status: CommentStatus, title: string) => {
      setOverrides((prev) => ({
        ...prev,
        [comment.id]: { ...prev[comment.id], status },
      }))
      toastManager.add({ title, type: "success" })
    },
    []
  )

  const handleAccept = React.useCallback(
    (comment: ContentComment) => setStatus(comment, "accepted", "نظر تأیید شد"),
    [setStatus]
  )
  const handleReject = React.useCallback(
    (comment: ContentComment) => setStatus(comment, "rejected", "نظر رد شد"),
    [setStatus]
  )

  // Preview dialog state - eye button opens the detail dialog.
  const [preview, setPreview] = React.useState<ContentComment | null>(null)
  const handlePreview = React.useCallback((comment: ContentComment) => {
    setPreview(comment)
  }, [])

  const columns = React.useMemo(
    () =>
      makeColumns({
        query: searchValue,
        onPreview: handlePreview,
        onAccept: handleAccept,
        onReject: handleReject,
      }),
    [searchValue, handlePreview, handleAccept, handleReject]
  )

  // All pre-filtering happens in a single pass before the table sees the
  // data - the table only handles sort/paginate/visibility. Local moderation
  // (overrides) merges here so every view stays consistent.
  const data = React.useMemo(() => {
    const q = toEnDigits(searchValue.trim().toLowerCase())
    const exclude = filters.qneg ?? false
    const from = dateRange?.from ? new Date(dateRange.from) : null
    if (from) from.setHours(0, 0, 0, 0)
    const to = dateRange?.from ? new Date(dateRange.to ?? dateRange.from) : null
    if (to) to.setHours(23, 59, 59, 999)
    const statusSet = new Set(filters.status ?? [])
    const kindSet = new Set(filters.kind ?? [])
    const targetSet = new Set(filters.target ?? [])

    const rows: ContentComment[] = []
    for (const base of allComments) {
      const c = { ...base, ...overrides[base.id] }
      if (q) {
        const hit = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(
          searchable(c)
        )
        if (exclude ? hit : !hit) continue
      }
      if (statusSet.size > 0 && !statusSet.has(c.status)) continue
      if (kindSet.size > 0 && !kindSet.has(c.kind)) continue
      if (targetSet.size > 0 && !targetSet.has(c.target)) continue
      if (from && c.createdAt.getTime() < from.getTime()) continue
      if (to && c.createdAt > to) continue
      rows.push(c)
    }
    return rows
  }, [
    searchValue,
    filters.qneg,
    filters.status,
    filters.kind,
    filters.target,
    dateRange,
    overrides,
    allComments,
  ])

  // Column visibility is derived from the URL `cols` param; absent = all shown.
  const visibleCols = React.useMemo(() => new Set(filters.cols), [filters.cols])
  const columnVisibility = React.useMemo(() => {
    const map: ColumnVisibilityState = {}
    for (const id of HIDEABLE_COLUMNS) {
      map[id] = !filters.cols || visibleCols.has(id)
    }
    return map
  }, [filters.cols, visibleCols])

  const pagination: PaginationState = {
    pageIndex: Math.max(0, filters.page - 1),
    pageSize: filters.limit,
  }

  const table = useTable({
    features,
    data,
    columns,
    onSortingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sorting) : updater
      const first = next[0]
      if (!first || !(SORT_IDS as readonly string[]).includes(first.id)) return
      setFilters({
        sort: first.id as SortId,
        order: first.desc ? "desc" : "asc",
      })
    },
    onColumnVisibilityChange: (updater) => {
      const next =
        typeof updater === "function" ? updater(columnVisibility) : updater
      const visible = HIDEABLE_COLUMNS.filter((id) => next[id] !== false)
      setFilters({
        cols: visible.length === HIDEABLE_COLUMNS.length ? null : visible,
      })
    },
    onPaginationChange: (updater) => {
      const next = typeof updater === "function" ? updater(pagination) : updater
      setFilters({ page: next.pageIndex + 1, limit: next.pageSize })
    },
    state: {
      sorting,
      columnVisibility,
      pagination,
    },
  })

  const pageCount = table.getPageCount()

  React.useEffect(() => {
    if (pageCount > 0 && filters.page > pageCount) {
      void setFilters({ page: pageCount })
    }
  }, [pageCount, filters.page, setFilters])

  const tableWrapRef = React.useRef<HTMLDivElement>(null)
  useScrollToTopOnPageChange(
    tableWrapRef,
    table.state.pagination.pageIndex,
    table.state.pagination.pageSize
  )

  return {
    query,
    setQuery,
    handleQueryChange,
    handleBeforeQueryChange,
    columns,
    data,
    table,
    filters,
    setFilters,
    pageCount,
    tableWrapRef,
    totalCount: allComments.length,
    preview,
    setPreview,
  }
}

export function CommentsTable() {
  const {
    query,
    setQuery,
    handleQueryChange,
    handleBeforeQueryChange,
    columns,
    table,
    setFilters,
    pageCount,
    tableWrapRef,
    totalCount,
    preview,
    setPreview,
  } = useCommentsTableCore()

  const filteredCount = table.getFilteredRowModel().rows.length

  const emptyState = (
    <Empty className="border-0 py-10">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchXIcon size={16} />
        </EmptyMedia>
        <EmptyTitle>نظر یا پرسشی یافت نشد.</EmptyTitle>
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
          onClick={() => {
            setQuery(createFilterQuery([]))
            setFilters({
              q: null,
              qneg: null,
              status: null,
              kind: null,
              target: null,
              from: null,
              to: null,
              page: null,
            })
          }}
        >
          پاک کردن فیلترها
        </Button>
      </EmptyContent>
    </Empty>
  )

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-start gap-2">
        <Filters
          fields={COMMENT_FILTER_FIELDS}
          query={query}
          onQueryChange={handleQueryChange}
          onBeforeQueryChange={handleBeforeQueryChange}
          labels={FA_FILTER_LABELS}
          operatorLabels={FA_FILTER_OPERATOR_LABELS}
          showClear
          className="min-w-0 flex-1"
        />
        <TooltipProvider delay={300}>
          {/* Below sm the columns control takes its own full row. */}
          <ButtonGroup className="max-sm:basis-full">
            <DropdownMenu>
              <Tip label="نمایش و پنهان‌سازی ستون‌ها" side="bottom">
                <DropdownMenuTrigger
                  render={<Button variant="outline" className="rounded-lg!" />}
                >
                  ستون‌ها
                </DropdownMenuTrigger>
              </Tip>
              <DropdownMenuContent align="end">
                {table.getAllColumns().flatMap((column) =>
                  column.getCanHide()
                    ? [
                        <DropdownMenuCheckboxItem
                          key={column.id}
                          checked={column.getIsVisible()}
                          onCheckedChange={(value) =>
                            column.toggleVisibility(!!value)
                          }
                        >
                          {columnLabels[column.id] ?? column.id}
                        </DropdownMenuCheckboxItem>,
                      ]
                    : []
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </ButtonGroup>
        </TooltipProvider>
      </div>

      <div ref={tableWrapRef} className="scroll-mt-16 overflow-x-auto">
        <TableShell
          table={table}
          emptyState={emptyState}
          emptyColSpan={columns.length}
        />
      </div>

      <TablePaginationFooter
        filteredCount={filteredCount}
        totalCount={totalCount}
        pagination={table.state.pagination}
        pageCount={pageCount}
        canPreviousPage={table.getCanPreviousPage()}
        canNextPage={table.getCanNextPage()}
        onFirstPage={() => table.firstPage()}
        onPreviousPage={() => table.previousPage()}
        onNextPage={() => table.nextPage()}
        onLastPage={() => table.lastPage()}
        onGoToPage={(page) => table.setPageIndex(page - 1)}
        onLimitChange={(limit) => setFilters({ limit, page: null })}
        countLabel="مورد"
      />

      <CommentDetailDialog
        comment={preview}
        onOpenChange={(open) => {
          if (!open) setPreview(null)
        }}
      />
    </div>
  )
}
