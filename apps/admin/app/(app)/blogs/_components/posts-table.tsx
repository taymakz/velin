"use client"

import * as React from "react"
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
  LayoutGridIcon,
  MessageSquareIcon,
  MoreHorizontalIcon,
  EyeIcon,
  Table as TableIcon,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { ColumnVisibilityMenu } from "@/components/column-visibility-menu"
import { FilteredEmptyState } from "@/components/filtered-empty-state"
import { TableShell } from "@/components/table-shell"
import {
  columnVisibilityFeature,
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_datetime,
  tableFeatures,
  useTable,
  type ColumnVisibilityState,
  type PaginationState,
} from "@tanstack/react-table"
import { Ban, Calendar, Copy, SearchNormal, Status, Trash } from "reicon-react"

import { useScrollToTopOnPageChange } from "@workspace/ui/hooks/use-scroll-to-top-on-page-change"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import {
  ResponsiveAlertDialog,
  ResponsiveAlertDialogAction,
  ResponsiveAlertDialogCancel,
  ResponsiveAlertDialogContent,
  ResponsiveAlertDialogDescription,
  ResponsiveAlertDialogFooter,
  ResponsiveAlertDialogHeader,
  ResponsiveAlertDialogMedia,
  ResponsiveAlertDialogTitle,
} from "@workspace/ui/components/responsive-alert-dialog"
import {
  ResponsiveMenu,
  ResponsiveMenuContent,
  ResponsiveMenuItem,
  ResponsiveMenuSeparator,
  ResponsiveMenuTrigger,
} from "@workspace/ui/components/responsive-menu"
import { Tip, TooltipProvider } from "@workspace/ui/components/tooltip"
import { toastManager } from "@workspace/ui/components/toast"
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
  getPostAuthor,
  POST_CATEGORIES,
  POST_STATUSES,
  postStatusDotClass,
  postStatusLabels,
  statusRank,
  type Post,
  type PostStatus,
} from "../_data/posts"
import { deletePost, useEditablePostList } from "../_data/post-store"
import { TablePaginationFooter } from "../../_components/table-pagination-footer"
import { UserCell } from "../../users/_components/user-cell"
import { queryStaleTimes } from "@/lib/query-config"
import { postsService } from "@/services/posts.service"

const features = tableFeatures({
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSortingFeature,
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, datetime: sortFn_datetime },
})

type PostsTableFeatures = typeof features

// Remembers the last picked view (table/grid) across visits; the URL param
// still wins for a specific shared view. Backed by localStorage via a tiny
// external store so the read is SSR-safe (no setState-in-effect).
const VIEW_STORAGE_KEY = "blog.postsView"

type ViewPrefSnapshot = ViewMode | null | undefined
let viewPrefSnapshot: ViewPrefSnapshot = undefined
const viewPrefListeners = new Set<() => void>()

function readViewPref(): ViewMode | null {
  try {
    const stored = localStorage.getItem(VIEW_STORAGE_KEY)
    return stored === "table" || stored === "grid" ? stored : null
  } catch {
    // Storage unavailable (private mode etc.) - just use the default.
    return null
  }
}

function subscribeViewPref(onChange: () => void) {
  viewPrefListeners.add(onChange)
  return () => {
    viewPrefListeners.delete(onChange)
  }
}

function getClientViewPref(): ViewMode | null {
  if (viewPrefSnapshot === undefined) viewPrefSnapshot = readViewPref()
  return viewPrefSnapshot
}

function writeViewPref(next: ViewMode) {
  try {
    localStorage.setItem(VIEW_STORAGE_KEY, next)
  } catch {
    // Storage unavailable - the URL param still carries the choice.
  }
  viewPrefSnapshot = next
  for (const listener of viewPrefListeners) listener()
}

// Highlights the matched substring - used for title search hits.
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

const columnHelper = createColumnHelper<PostsTableFeatures, Post>()

const columnLabels: Record<string, string> = {
  post: "نوشته",
  author: "نویسنده",
  category: "دسته‌بندی",
  status: "وضعیت",
  views: "بازدید",
  date: "تاریخ ثبت",
}

const HIDEABLE_COLUMNS = Object.keys(columnLabels)

const SORT_IDS = ["createdAt", "views"] as const
type SortId = (typeof SORT_IDS)[number]

type ViewMode = "table" | "grid"

const postsFilters = {
  q: parseAsString,
  qneg: parseAsBoolean,
  status: parseAsArrayOf(parseAsStringEnum<PostStatus>([...POST_STATUSES])),
  category: parseAsArrayOf(parseAsString),
  from: parseAsIsoDate,
  to: parseAsIsoDate,
  vmin: parseAsInteger,
  vmax: parseAsInteger,
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(20),
  cols: parseAsArrayOf(parseAsString),
  sort: parseAsStringEnum<SortId>([...SORT_IDS]).withDefault("createdAt"),
  order: parseAsStringEnum(["asc", "desc"]).withDefault("desc"),
  view: parseAsStringEnum<ViewMode>(["table", "grid"]).withDefault("table"),
}

type PostListParams = {
  q: string | null
  qneg: boolean
  status: PostStatus[] | null
  category: string[] | null
  from: Date | null
  to: Date | null
  vmin: number | null
  vmax: number | null
}

const SINGLE_RULE_FIELDS = ["q", "status", "category", "joined", "views"]

function toDateValue(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value
  if (typeof value === "string") {
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }
  return null
}

function numOrNull(value: unknown): number | null {
  return typeof value === "number" && !Number.isNaN(value) ? value : null
}

const STATUS_DOT_CLASS: Record<PostStatus, string> = postStatusDotClass

const POST_FILTER_FIELDS: FilterField[] = [
  {
    id: "q",
    label: "جستجو",
    type: "text",
    operators: [{ value: "contains", label: "شامل" }],
    defaultOperator: "contains",
    placeholder: "عنوان، شناسه یا نامک…",
    icon: <SearchNormal size={16} />,
  },
  {
    id: "status",
    label: "وضعیت",
    type: "select",
    options: POST_STATUSES.map((value) => ({
      value,
      label: postStatusLabels[value],
      icon: (
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${STATUS_DOT_CLASS[value]}`}
        />
      ),
    })),
    searchable: false,
    icon: <Status size={16} />,
  },
  {
    id: "category",
    label: "دسته‌بندی",
    type: "select",
    options: POST_CATEGORIES.map((value) => ({ value, label: value })),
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
  {
    id: "views",
    label: "بازدید",
    type: "number",
    operators: [{ value: "between", label: "بین", arity: "range" }],
    defaultOperator: "between",
    renderValue: ({ values }) => {
      const min = typeof values[0] === "number" ? toFaNumber(values[0]) : "۰"
      const max = typeof values[1] === "number" ? toFaNumber(values[1]) : "∞"
      return (
        <span className="whitespace-nowrap tabular-nums">
          {min} تا {max} بازدید
        </span>
      )
    },
    icon: <EyeIcon size={16} />,
  },
]

function queryToParams(query: FilterQuery): PostListParams {
  const params: PostListParams = {
    q: null,
    qneg: false,
    status: null,
    category: null,
    from: null,
    to: null,
    vmin: null,
    vmax: null,
  }
  const statusSet = new Set<PostStatus>()
  const categorySet = new Set<string>()
  for (const condition of flattenFilterConditions(query)) {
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
      const picked = condition.values.filter(
        (v): v is PostStatus =>
          typeof v === "string" && POST_STATUSES.includes(v as PostStatus)
      )
      const pickedSet = new Set(picked)
      const list =
        condition.operator === "is_none_of" ||
        condition.operator === "is_not" ||
        condition.negated
          ? POST_STATUSES.filter((s) => !pickedSet.has(s))
          : picked
      for (const s of list) statusSet.add(s)
    } else if (condition.field === "category") {
      const picked = condition.values.filter(
        (v): v is string => typeof v === "string" && v.trim() !== ""
      )
      const pickedSet = new Set(picked)
      const list =
        condition.operator === "is_none_of" ||
        condition.operator === "is_not" ||
        condition.negated
          ? [...POST_CATEGORIES].filter((c) => !pickedSet.has(c))
          : picked
      for (const c of list) categorySet.add(c)
    } else if (condition.field === "joined") {
      params.from = toDateValue(condition.values[0])
      params.to = toDateValue(condition.values[1])
    } else if (condition.field === "views") {
      params.vmin = numOrNull(condition.values[0])
      params.vmax = numOrNull(condition.values[1])
    }
  }
  if (statusSet.size > 0) params.status = [...statusSet]
  if (categorySet.size > 0) params.category = [...categorySet]
  return params
}

function paramsToQuery(params: PostListParams): FilterQuery {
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
  if (params.category && params.category.length > 0) {
    rules.push(
      createFilterRule({
        id: "rule-category",
        path: ["category"],
        operator: "is_any_of",
        value: [...params.category],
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
  if (params.vmin !== null || params.vmax !== null) {
    rules.push(
      createFilterRule({
        id: "rule-views",
        path: ["views"],
        operator: "between",
        value: [params.vmin, params.vmax],
      })
    )
  }
  return createFilterQuery(rules)
}

function paramsKey(params: PostListParams): string {
  return JSON.stringify({
    ...params,
    from: params.from?.toISOString() ?? null,
    to: params.to?.toISOString() ?? null,
  })
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

// Combined search haystack - matched against the URL `q` param.
const searchable = (p: Post) => `${p.id} ${p.title} ${p.slug}`.toLowerCase()

export function StatusBadge({
  status,
  className,
}: {
  status: PostStatus
  className?: string
}) {
  return (
    <Badge variant="outline" className={`gap-1.5 ${className ?? ""}`}>
      <span
        aria-hidden="true"
        className={`size-2 rounded-full ${STATUS_DOT_CLASS[status]}`}
      />
      {postStatusLabels[status]}
    </Badge>
  )
}

function ActionsCell({
  post,
  onCopy,
  onDelete,
}: {
  post: Post
  onCopy: (post: Post) => void
  onDelete: (post: Post) => void
}) {
  const [confirmOpen, setConfirmOpen] = React.useState(false)

  return (
    <>
      <ResponsiveMenu>
        <ResponsiveMenuTrigger
          render={<Button variant="ghost" className="size-8 p-0" />}
        >
          <span className="sr-only">باز کردن منو</span>
          <MoreHorizontalIcon className="size-4" />
        </ResponsiveMenuTrigger>
        <ResponsiveMenuContent align="end">
          <ResponsiveMenuItem onClick={() => onCopy(post)}>
            <Copy size={16} />
            کپی شناسه نوشته
          </ResponsiveMenuItem>
          <ResponsiveMenuSeparator />
          <ResponsiveMenuItem
            variant="destructive"
            onClick={() => setConfirmOpen(true)}
          >
            <Trash size={16} />
            حذف نوشته
          </ResponsiveMenuItem>
        </ResponsiveMenuContent>
      </ResponsiveMenu>
      <ResponsiveAlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <ResponsiveAlertDialogContent>
          <ResponsiveAlertDialogHeader>
            <ResponsiveAlertDialogMedia>
              <Ban size={24} className="text-destructive" />
            </ResponsiveAlertDialogMedia>
            <ResponsiveAlertDialogTitle>
              حذف «{post.title}»؟
            </ResponsiveAlertDialogTitle>
            <ResponsiveAlertDialogDescription>
              این نوشته به سطل زباله منتقل می‌شود و تا ۳۰ روز قابل بازیابی است.
            </ResponsiveAlertDialogDescription>
          </ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogFooter>
            <ResponsiveAlertDialogCancel>انصراف</ResponsiveAlertDialogCancel>
            <ResponsiveAlertDialogAction
              variant="destructive"
              onClick={() => {
                onDelete(post)
                setConfirmOpen(false)
              }}
            >
              حذف نوشته
            </ResponsiveAlertDialogAction>
          </ResponsiveAlertDialogFooter>
        </ResponsiveAlertDialogContent>
      </ResponsiveAlertDialog>
    </>
  )
}

function PostThumb({ post }: { post: Post }) {
  return (
    <img
      src={post.cover}
      alt=""
      loading="lazy"
      className="h-12 w-20 shrink-0 rounded-lg border border-border object-cover"
    />
  )
}

function makeColumns(deps: {
  query: string
  onCopy: (post: Post) => void
  onDelete: (post: Post) => void
}) {
  const { query } = deps
  return columnHelper.columns([
    columnHelper.display({
      id: "post",
      header: "نوشته",
      enableSorting: false,
      cell: ({ row }) => {
        const p = row.original
        return (
          <div className="flex items-center gap-2.5">
            <PostThumb post={p} />
            <div className="flex min-w-0 flex-col">
              <Link
                href={`/blogs/${p.id}`}
                className="line-clamp-1 w-fit max-w-64 text-sm font-medium underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Highlight text={p.title} query={query} />
              </Link>
              <span
                dir="ltr"
                className="text-right font-mono text-xs text-muted-foreground"
              >
                /{p.slug}
              </span>
            </div>
          </div>
        )
      },
    }),
    columnHelper.display({
      id: "author",
      header: "نویسنده",
      enableSorting: false,
      cell: ({ row }) => {
        const p = row.original
        const author = getPostAuthor(p)
        return (
          <UserCell
            userId={author.id}
            name={author.name}
            status={author.status}
            highlight={query}
            nameNode={<Highlight text={author.name} query={query} />}
          />
        )
      },
    }),
    columnHelper.display({
      id: "category",
      header: "دسته‌بندی",
      enableSorting: false,
      cell: ({ row }) => (
        <Badge variant="secondary">{row.original.category}</Badge>
      ),
    }),
    columnHelper.accessor((row) => statusRank(row.status), {
      id: "status",
      header: ({ column }) => (
        <Button
          trailingIcon={ArrowUpDownIcon}
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          وضعیت
        </Button>
      ),
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    }),
    columnHelper.accessor("views", {
      header: ({ column }) => (
        <Button
          trailingIcon={ArrowUpDownIcon}
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          بازدید
        </Button>
      ),
      cell: ({ row }) => (
        <span className="tabular-nums">{toFaNumber(row.original.views)}</span>
      ),
    }),
    columnHelper.accessor("createdAt", {
      id: "date",
      header: ({ column }) => (
        <Button
          trailingIcon={ArrowUpDownIcon}
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          تاریخ ثبت
        </Button>
      ),
      cell: ({ row }) => (
        <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
          {formatDate(row.original.createdAt, "yyyy/MM/dd")}
        </span>
      ),
    }),
    columnHelper.display({
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const post = row.original
        return (
          <ActionsCell
            post={post}
            onCopy={deps.onCopy}
            onDelete={deps.onDelete}
          />
        )
      },
    }),
  ])
}

// Grid card for the alternate view - cover, status badge, meta and counts.
function PostCard({ post }: { post: Post }) {
  const author = getPostAuthor(post)
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-sm">
      <div className="relative">
        <img
          src={post.cover}
          alt=""
          loading="lazy"
          className="aspect-video w-full object-cover"
        />
        <div className="absolute inset-s-2 top-2">
          <StatusBadge
            status={post.status}
            className="bg-card/95 backdrop-blur-sm"
          />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{post.category}</span>
          <span className="whitespace-nowrap tabular-nums">
            {formatDate(post.createdAt, "yyyy/MM/dd")}
          </span>
        </div>
        <Link
          href={`/blogs/${post.id}`}
          className="line-clamp-2 w-fit text-sm leading-6 font-medium underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Highlight text={post.title} query="" />
        </Link>
        <div className="mt-auto flex items-center justify-between gap-2 border-t pt-2.5">
          <span className="flex min-w-0 items-center gap-2">
            <Avatar className="size-6 after:hidden">
              <AvatarFallback className="text-xs">
                {author.name.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span className="truncate text-xs text-muted-foreground">
              {author.name}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground tabular-nums">
            <span className="inline-flex items-center gap-1">
              <EyeIcon className="size-3.5" />
              {toFaNumber(post.views)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageSquareIcon className="size-3.5" />
              {toFaNumber(post.comments)}
            </span>
          </span>
        </div>
      </div>
    </div>
  )
}

/** Filter/sort/view wiring for PostsTable, in a custom hook: keeps the
    component itself down to composition + JSX. */
function usePostsTableCore() {
  // The roster loads through the mock API; with useSuspenseQuery the (app)
  // layout boundary holds the previous page until it lands, and the filter/
  // sort/paginate pipeline below runs on data that always exists.
  useSuspenseQuery({
    queryKey: ["posts", "list"],
    queryFn: () => postsService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  // Every filter, sort, page size, current page and the view mode live in
  // the URL so views are shareable and survive reloads.
  const [filters, setFilters] = useQueryStates(postsFilters)

  // Live post list: seeded mock merged with locally created/edited/deleted
  // posts (localStorage-backed store, no endpoints in this template). The
  // store already resolves seeds + patches + drafts, so it rides on top of
  // the fetched list.
  const allPosts = useEditablePostList()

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
      category: filters.category,
      from: filters.from,
      to: filters.to,
      vmin: filters.vmin,
      vmax: filters.vmax,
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
      category: filters.category,
      from: filters.from,
      to: filters.to,
      vmin: filters.vmin,
      vmax: filters.vmax,
    })
  ) {
    setQuery(
      paramsToQuery({
        q: filters.q,
        qneg: filters.qneg ?? false,
        status: filters.status,
        category: filters.category,
        from: filters.from,
        to: filters.to,
        vmin: filters.vmin,
        vmax: filters.vmax,
      })
    )
  }

  const sorting = React.useMemo(
    () => [{ id: filters.sort, desc: filters.order === "desc" }],
    [filters.sort, filters.order]
  )

  const handleCopy = React.useCallback(async (post: Post) => {
    const ok = await copyText(post.id)
    if (ok) {
      toastManager.add({ title: "شناسه نوشته کپی شد", type: "success" })
    } else {
      toastManager.add({
        title: "کپی ناموفق بود",
        description: post.id,
        type: "error",
      })
    }
  }, [])

  const handleDelete = React.useCallback((post: Post) => {
    deletePost(post.id)
    toastManager.add({
      title: `نوشته «${post.title || "بدون عنوان"}» حذف شد`,
      type: "success",
    })
  }, [])

  const columns = React.useMemo(
    () =>
      makeColumns({
        query: searchValue,
        onCopy: handleCopy,
        onDelete: handleDelete,
      }),
    [searchValue, handleCopy, handleDelete]
  )

  // All pre-filtering happens in a single pass before the table sees the
  // data - the table only handles sort/paginate/visibility.
  const data = React.useMemo(() => {
    const q = toEnDigits(searchValue.trim().toLowerCase())
    const exclude = filters.qneg ?? false
    const from = dateRange?.from ? new Date(dateRange.from) : null
    if (from) from.setHours(0, 0, 0, 0)
    const to = dateRange?.from ? new Date(dateRange.to ?? dateRange.from) : null
    if (to) to.setHours(23, 59, 59, 999)
    const statusSet = new Set(filters.status ?? [])
    const categorySet = new Set(filters.category ?? [])

    const rows: Post[] = []
    for (const p of allPosts) {
      if (q) {
        const hit = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(
          searchable(p)
        )
        if (exclude ? hit : !hit) continue
      }
      if (statusSet.size > 0 && !statusSet.has(p.status)) continue
      if (categorySet.size > 0 && !categorySet.has(p.category)) continue
      if (from && p.createdAt.getTime() < from.getTime()) continue
      if (to && p.createdAt > to) continue
      if (filters.vmin !== null && p.views < filters.vmin) continue
      if (filters.vmax !== null && p.views > filters.vmax) continue
      rows.push(p)
    }
    return rows
  }, [
    searchValue,
    filters.qneg,
    filters.status,
    filters.category,
    filters.vmin,
    filters.vmax,
    dateRange,
    allPosts,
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

  const viewWrapRef = React.useRef<HTMLDivElement>(null)
  useScrollToTopOnPageChange(
    viewWrapRef,
    table.state.pagination.pageIndex,
    table.state.pagination.pageSize
  )

  return {
    query,
    setQuery,
    searchValue,
    handleQueryChange,
    handleBeforeQueryChange,
    columns,
    data,
    columnVisibility,
    table,
    filters,
    setFilters,
    pageCount,
    viewWrapRef,
    totalCount: allPosts.length,
  }
}

export function PostsTable() {
  const {
    query,
    setQuery,
    handleQueryChange,
    handleBeforeQueryChange,
    columns,
    table,
    filters,
    setFilters,
    pageCount,
    viewWrapRef,
    totalCount,
  } = usePostsTableCore()

  // View: URL param wins, then the localStorage preference, then table.
  const viewPref = React.useSyncExternalStore(
    subscribeViewPref,
    getClientViewPref,
    () => null
  )
  const view = filters.view ?? viewPref ?? "table"
  const changeView = React.useCallback(
    (next: ViewMode) => {
      // Keep the URL clean when the choice matches the default.
      setFilters({ view: next === "table" ? null : next, page: null })
      writeViewPref(next)
    },
    [setFilters]
  )

  const filteredCount = table.getFilteredRowModel().rows.length
  const pageRows = table.getRowModel().rows.map((r) => r.original)
  const clearFilters = () => {
    setQuery(createFilterQuery([]))
    setFilters({
      q: null,
      qneg: null,
      status: null,
      category: null,
      from: null,
      to: null,
      vmin: null,
      vmax: null,
      page: null,
    })
  }

  const emptyState = (
    <FilteredEmptyState title="نوشته‌ای یافت نشد." onClear={clearFilters} />
  )

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PostsToolbar
        table={table}
        view={view}
        onViewChange={changeView}
        query={query}
        onQueryChange={handleQueryChange}
        onBeforeQueryChange={handleBeforeQueryChange}
      />

      <div
        ref={viewWrapRef}
        className={cn("scroll-mt-16", view !== "grid" && "overflow-x-auto")}
      >
        {view === "grid" ? (
          pageRows.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {pageRows.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            emptyState
          )
        ) : (
          <TableShell
            table={table}
            emptyState={emptyState}
            emptyColSpan={columns.length}
          />
        )}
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
        countLabel="نوشته"
      />
    </div>
  )
}

function PostsToolbar({
  table,
  view,
  onViewChange,
  query,
  onQueryChange,
  onBeforeQueryChange,
}: {
  table: {
    getAllColumns: () => {
      id: string
      getCanHide: () => boolean
      getIsVisible: () => boolean
      toggleVisibility: (v: boolean) => void
    }[]
  }
  view: ViewMode
  onViewChange: (view: ViewMode) => void
  query: FilterQuery
  onQueryChange: (query: FilterQuery) => void
  onBeforeQueryChange: (query: FilterQuery) => boolean
}) {
  return (
    <div className="flex flex-wrap items-start gap-2">
      <Filters
        fields={POST_FILTER_FIELDS}
        query={query}
        onQueryChange={onQueryChange}
        onBeforeQueryChange={onBeforeQueryChange}
        labels={FA_FILTER_LABELS}
        operatorLabels={FA_FILTER_OPERATOR_LABELS}
        showClear
        className="min-w-0 flex-1"
      />
      <TooltipProvider delay={300}>
        {/* Below sm the view/columns group takes its own full row so the
            filters keep whatever width they need. */}
        <ButtonGroup shape="pill" className="max-sm:basis-full">
          <Tip label="نمایش شبکه‌ای" side="bottom">
            <Button
              variant={view === "grid" ? "secondary" : "outline"}
              size="icon"
              className="border-input-border"
              aria-label="نمایش شبکه‌ای"
              aria-pressed={view === "grid"}
              onClick={() => onViewChange("grid")}
            >
              <LayoutGridIcon className="size-4" />
            </Button>
          </Tip>
          <Tip label="نمایش جدولی" side="bottom">
            <Button
              variant={view === "table" ? "secondary" : "outline"}
              size="icon"
              className="rounded-s-none! border-s-0! border-input-border"
              aria-label="نمایش جدولی"
              aria-pressed={view === "table"}
              onClick={() => onViewChange("table")}
            >
              <TableIcon className="size-4" />
            </Button>
          </Tip>
          {/* Column visibility only applies to the table - hide in grid view. */}
          {view === "table" ? (
            <ColumnVisibilityMenu table={table} columnLabels={columnLabels} />
          ) : null}
        </ButtonGroup>
      </TooltipProvider>
    </div>
  )
}
