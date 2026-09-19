"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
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
import {
  ArrowUpDownIcon,
  BanIcon,
  CalendarIcon,
  CircleDotIcon,
  CopyIcon,
  EyeIcon,
  KeyRoundIcon,
  MoreHorizontalIcon,
  RotateCcwIcon,
  SearchIcon,
  SearchXIcon,
  ShieldCheckIcon,
  ShieldOffIcon,
  ShoppingBagIcon,
  TicketIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react"

import { LogosTelegram } from "@workspace/ui/components/icons/logos-telegram"
import { formatTimeAgo, useTimeAgo } from "@workspace/ui/hooks/use-time-ago"
import { useIsMobile } from "@workspace/ui/hooks/use-mobile"
import { useScrollToTopOnPageChange } from "@workspace/ui/hooks/use-scroll-to-top-on-page-change"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@workspace/ui/components/hover-card"

import { UserCell } from "./user-cell"
import { Badge } from "@workspace/ui/components/badge"
import { Button, type ButtonIcon } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@workspace/ui/components/button-group"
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
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  ResponsiveMenu,
  ResponsiveMenuContent,
  ResponsiveMenuItem,
  ResponsiveMenuSeparator,
  ResponsiveMenuTrigger,
} from "@workspace/ui/components/responsive-menu"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { toastManager } from "@workspace/ui/components/toast"
import { Tip } from "@workspace/ui/components/tooltip"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { formatDate, type DateRange } from "@workspace/ui/lib/persian-date"
import { toFaNumber, formatPhone, toEnDigits } from "@workspace/ui/lib/format"
import { Filters } from "@workspace/ui/components/filters/filters"
import { JalaliRangeEditor } from "@workspace/ui/components/filters/jalali-range-editor"
import { PriceRangeEditor } from "@workspace/ui/components/filters/price-range-editor"
import {
  createFilterQuery,
  createFilterRule,
  flattenFilterConditions,
  flattenFilterRules,
} from "@workspace/ui/components/filters/filters-query"
import type {
  FilterField,
  FilterNode,
  FilterOption,
  FilterQuery,
} from "@workspace/ui/components/filters/filters-types"
import {
  FA_FILTER_LABELS,
  FA_FILTER_OPERATOR_LABELS,
} from "@workspace/ui/components/filters/filters-fa"

import { ExportUsersButton } from "./export-users-button"
import {
  fetchUserTickets,
  roleDotClass,
  roleLabels,
  statusDotClass,
  statusLabels,
  type Ticket,
  type User,
  type UserRole,
  type UserStatus,
} from "../_data/users"
import { queryStaleTimes } from "@/lib/query-config"
import { usersService } from "@/services/users.service"
import { TablePaginationFooter } from "../../_components/table-pagination-footer"

function ClearFiltersIcon({
  className,
  ...props
}: React.ComponentProps<ButtonIcon>) {
  return <XIcon {...props} className={cn("size-4", className)} />
}

const features = tableFeatures({
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSortingFeature,
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  // Both registered fns are used: alphanumeric for names, datetime
  // (auto-detected) for the createdAt Date column.
  sortFns: { alphanumeric: sortFn_alphanumeric, datetime: sortFn_datetime },
})

type UsersTableFeatures = typeof features

const numberFormatter = new Intl.NumberFormat("fa-IR")

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Fallback for non-secure contexts / denied permissions.
    try {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.style.position = "fixed"
      ta.style.opacity = "0"
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand("copy")
      document.body.removeChild(ta)
      return ok
    } catch {
      return false
    }
  }
}

// Highlights the matched substring - used for name/phone/email search hits.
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

// Multi-pick chip face: one pick reads as its dot + word, several collapse
// to overlapping dots plus a count. Logical overlap margins so RTL stacks
// the correct way.
function StackedOptionDots({
  options,
  dotOf,
  empty,
}: {
  options: FilterOption[]
  dotOf: (value: string) => string
  empty: string
}) {
  if (options.length === 0) return <>{empty}</>
  if (options.length === 1) {
    const only = options[0]!
    return (
      <span className="flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${dotOf(only.value)}`}
        />
        {only.label}
      </span>
    )
  }
  return (
    <span className="flex items-center gap-1.5">
      <span className="flex items-center">
        {options.slice(0, 4).map((option) => (
          <span
            key={option.value}
            aria-hidden="true"
            className={`-ms-1 size-2.5 rounded-full first:ms-0 ${dotOf(option.value)}`}
          />
        ))}
      </span>
      <span className="text-xs text-muted-foreground tabular-nums">
        {toFaNumber(options.length)}
      </span>
    </span>
  )
}

// Relative-time cell - needs its own component so the hook can stay reactive.
function JoinedAt({ date }: { date: Date }) {
  // Past a month, fall back to the absolute Shamsi date instead of "2 ماه پیش".
  const ago = useTimeAgo(date, { max: "month", updateInterval: 60_000 })
  return (
    <span
      className="whitespace-nowrap text-muted-foreground"
      title={formatDate(date, "yyyy/MM/dd HH:mm")}
    >
      {ago}
    </span>
  )
}

// Icon with a hover tooltip - used for password/2FA/telegram status markers.
function IconTooltip({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <Tip label={label} delay={200}>
      <span className="flex cursor-default" aria-label={label}>
        {children}
      </span>
    </Tip>
  )
}

const TICKET_PAGE_SIZE = 5

// Cross-instance cache so re-hovering a row (or re-rendering the table)
// doesn't replay the simulated network request.
const ticketPageCache = new Map<string, { items: Ticket[]; hasMore: boolean }>()

// Open-ticket count + hover card listing the user's tickets with infinite scroll.
export function OpenTicketsCell({
  user,
  index,
}: {
  user: User
  index: number
}) {
  const isMobile = useIsMobile()
  const [tickets, setTickets] = React.useState<Ticket[]>([])
  const [hasMore, setHasMore] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState(false)
  const loadingRef = React.useRef(false)
  const viewportRef = React.useRef<HTMLDivElement>(null)

  const loadPage = React.useCallback(
    async (page: number) => {
      // Ref guard: rapid scroll events fire faster than state updates, so
      // `loading` alone can't stop two requests for the same page.
      if (loadingRef.current) return
      const cacheKey = `${index}-${user.openTickets}-${page}`
      const cached = ticketPageCache.get(cacheKey)
      if (cached) {
        setTickets((prev) => {
          const next = page === 0 ? cached.items : [...prev, ...cached.items]
          const seen = new Set<string>()
          return next.filter((t) =>
            seen.has(t.id) ? false : (seen.add(t.id), true)
          )
        })
        setHasMore(cached.hasMore)
        return
      }
      loadingRef.current = true
      setLoading(true)
      setError(false)
      try {
        const result = await fetchUserTickets(
          index,
          user.openTickets,
          page,
          TICKET_PAGE_SIZE
        )
        ticketPageCache.set(cacheKey, result)
        setTickets((prev) => {
          const next = page === 0 ? result.items : [...prev, ...result.items]
          // De-dupe by id so overlapping pages can't produce duplicate keys.
          const seen = new Set<string>()
          return next.filter((t) =>
            seen.has(t.id) ? false : (seen.add(t.id), true)
          )
        })
        setHasMore(result.hasMore)
      } catch {
        setError(true)
      } finally {
        setLoading(false)
        loadingRef.current = false
      }
    },
    [index, user.openTickets]
  )

  const onOpenChange = (open: boolean) => {
    if (open && tickets.length === 0 && !loading) void loadPage(0)
  }

  // Infinite scroll on the ScrollArea viewport - load the next page when the
  // user gets within 48px of the bottom.
  React.useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const onScroll = () => {
      if (
        hasMore &&
        !loading &&
        el.scrollHeight - el.scrollTop - el.clientHeight < 48
      ) {
        void loadPage(Math.ceil(tickets.length / TICKET_PAGE_SIZE))
      }
    }
    el.addEventListener("scroll", onScroll)
    return () => el.removeEventListener("scroll", onScroll)
  }, [hasMore, loading, tickets.length, loadPage])

  if (user.openTickets === 0) {
    return <span className="text-muted-foreground/60">-</span>
  }

  // Real <button> - Base UI triggers warn when rendered as a non-button.
  const trigger = (
    <Button
      variant="outline"
      className="h-6 cursor-default rounded-full px-2.5 text-xs font-medium tabular-nums"
      aria-label={`${toFaNumber(user.openTickets)} تیکت باز`}
    >
      {toFaNumber(user.openTickets)}
    </Button>
  )

  const content = (
    <>
      <div className="border-b px-3 py-2 text-xs font-medium text-muted-foreground">
        تیکت‌های باز - {toFaNumber(user.openTickets)}
      </div>
      <ScrollArea
        className="max-h-64 overflow-hidden rounded-b-[inherit] **:data-[slot=scroll-area-content]:w-full! **:data-[slot=scroll-area-content]:min-w-0!"
        viewportRef={viewportRef}
      >
        <div className="flex w-full min-w-0 flex-col pe-2">
          {tickets.map((ticket) => (
            <Link
              key={ticket.id}
              href={`/tickets/${ticket.id}`}
              className="flex flex-col gap-0.5 border-b px-3 py-2 transition-colors last:border-b-0 hover:bg-muted/60"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-sm">{ticket.title}</span>
                <Badge
                  variant={ticket.status === "open" ? "info" : "outline"}
                  className="shrink-0 text-xss"
                >
                  {ticket.status === "open" ? "باز" : "در انتظار پاسخ"}
                </Badge>
              </span>
              <span className="text-xs text-muted-foreground" dir="rtl">
                {formatTimeAgo(ticket.createdAt)}
              </span>
            </Link>
          ))}
          {loading &&
            // Placeholder rows for the incoming page - at most one page (5),
            // never more than the tickets the user still has unread.
            Array.from({
              length: Math.max(
                1,
                Math.min(TICKET_PAGE_SIZE, user.openTickets - tickets.length)
              ),
            }).map((_, i) => (
              <div
                key={`skeleton-${i}`}
                className="flex flex-col gap-1.5 border-b px-3 py-2 last:border-b-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-14 shrink-0 rounded-full" />
                </div>
                <Skeleton className="h-3 w-1/4" />
              </div>
            ))}
          {error && !loading && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <TriangleAlertIcon className="size-3.5 text-amber-500" />
                بارگذاری ناموفق بود
              </span>
              <Button
                variant="ghost"
                size="sm"
                leadingIcon={RotateCcwIcon}
                onClick={() =>
                  void loadPage(Math.ceil(tickets.length / TICKET_PAGE_SIZE))
                }
              >
                تلاش مجدد
              </Button>
            </div>
          )}
        </div>
      </ScrollArea>
    </>
  )

  // Touch devices don't hover - open the same panel on tap via a popover.
  if (isMobile) {
    return (
      <Popover onOpenChange={onOpenChange}>
        <PopoverTrigger render={trigger} />
        <PopoverContent align="start" className="w-72 p-0">
          {content}
        </PopoverContent>
      </Popover>
    )
  }

  return (
    <HoverCard onOpenChange={onOpenChange}>
      <HoverCardTrigger render={trigger} />
      <HoverCardContent align="start" className="w-72 p-0">
        {content}
      </HoverCardContent>
    </HoverCard>
  )
}

function ActionsCell({
  user,
  blocked,
  onCopy,
  onBlock,
  onUnblock,
}: {
  user: User
  blocked: boolean
  onCopy: (user: User) => void
  onBlock: (user: User) => void
  onUnblock: (user: User) => void
}) {
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const router = useRouter()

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
          <ResponsiveMenuItem onClick={() => onCopy(user)}>
            <CopyIcon className="size-4" />
            کپی شناسه کاربر
          </ResponsiveMenuItem>
          <ResponsiveMenuItem
            onClick={() => router.push(`/users/${user.id}/overview`)}
          >
            <EyeIcon className="size-4" />
            مشاهده پروفایل
          </ResponsiveMenuItem>
          <ResponsiveMenuSeparator />
          {blocked || user.status === "blocked" ? (
            <ResponsiveMenuItem onClick={() => onUnblock(user)}>
              <RotateCcwIcon className="size-4" />
              رفع مسدودیت
            </ResponsiveMenuItem>
          ) : (
            <ResponsiveMenuItem
              variant="destructive"
              onClick={() => setConfirmOpen(true)}
            >
              <BanIcon className="size-4" />
              مسدودسازی
            </ResponsiveMenuItem>
          )}
        </ResponsiveMenuContent>
      </ResponsiveMenu>
      <ResponsiveAlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <ResponsiveAlertDialogContent>
          <ResponsiveAlertDialogHeader>
            <ResponsiveAlertDialogMedia>
              <BanIcon className="size-6 text-destructive" />
            </ResponsiveAlertDialogMedia>
            <ResponsiveAlertDialogTitle>
              مسدودسازی {user.name}؟
            </ResponsiveAlertDialogTitle>
            <ResponsiveAlertDialogDescription>
              کاربر بلافاصله از حساب خود خارج می‌شود و دسترسی‌اش قطع خواهد شد.
              این عمل در گزارش‌ها ثبت می‌شود.
            </ResponsiveAlertDialogDescription>
          </ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogFooter>
            <ResponsiveAlertDialogCancel>انصراف</ResponsiveAlertDialogCancel>
            <ResponsiveAlertDialogAction
              variant="destructive"
              onClick={() => {
                onBlock(user)
                setConfirmOpen(false)
              }}
            >
              مسدودسازی
            </ResponsiveAlertDialogAction>
          </ResponsiveAlertDialogFooter>
        </ResponsiveAlertDialogContent>
      </ResponsiveAlertDialog>
    </>
  )
}

const columnHelper = createColumnHelper<UsersTableFeatures, User>()

// Combined search haystack - matched against the URL `q` param.
const searchable = (u: User) => `${u.name} ${u.phone}`.toLowerCase()

/** Full user identity cell - avatar + status dot, name + role badge,
    telegram/password/2FA markers, phone. Shared with the dashboard recent
    users panel so both render byte-identical cells. */
export function UserNameCell({
  user: u,
  query = "",
  blockedIds,
}: {
  user: User
  query?: string
  blockedIds?: Set<string>
}) {
  const blocked = (blockedIds?.has(u.id) ?? false) || u.status === "blocked"
  const status = blocked ? "blocked" : u.status
  return (
    <UserCell
      userId={u.id}
      name={u.name}
      status={status}
      role={u.role}
      highlight={query}
      nameNode={<Highlight text={u.name} query={query} />}
      afterName={
        <span
          dir="ltr"
          className="flex items-center gap-1.5 text-right text-xs text-muted-foreground"
        >
          <span className="flex items-center gap-1">
            <IconTooltip
              label={u.telegramLinked ? "تلگرام متصل" : "تلگرام متصل نیست"}
            >
              <LogosTelegram
                aria-hidden="true"
                className={
                  u.telegramLinked
                    ? "size-3.5"
                    : "size-3.5 opacity-40 grayscale"
                }
              />
            </IconTooltip>
            <IconTooltip
              label={u.hasPassword ? "رمز عبور فعال" : "بدون رمز عبور"}
            >
              <KeyRoundIcon
                aria-hidden="true"
                className={
                  u.hasPassword
                    ? "size-3.5 text-success"
                    : "size-3.5 text-muted-foreground/40"
                }
              />
            </IconTooltip>
            <IconTooltip
              label={
                u.twoFactorEnabled
                  ? "ورود دومرحله‌ای فعال"
                  : "بدون ورود دومرحله‌ای"
              }
            >
              {u.twoFactorEnabled ? (
                <ShieldCheckIcon
                  aria-hidden="true"
                  className="size-3.5 text-success"
                />
              ) : (
                <ShieldOffIcon
                  aria-hidden="true"
                  className="size-3.5 text-muted-foreground/40"
                />
              )}
            </IconTooltip>
          </span>
          <span dir="ltr" className="tabular-nums">
            {formatPhone(u.phone)}
          </span>
        </span>
      }
    />
  )
}

function makeColumns(deps: {
  query: string
  blockedIds: Set<string>
  onCopy: (user: User) => void
  onBlock: (user: User) => void
  onUnblock: (user: User) => void
}) {
  const { query, blockedIds, onCopy, onBlock, onUnblock } = deps
  return columnHelper.columns([
    columnHelper.accessor("name", {
      header: ({ column }) => (
        <Button
          trailingIcon={ArrowUpDownIcon}
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          کاربر
        </Button>
      ),
      cell: ({ row }) => {
        const u = row.original
        return <UserNameCell user={u} query={query} blockedIds={blockedIds} />
      },
    }),
    columnHelper.accessor("totalSpent", {
      header: ({ column }) => (
        <Button
          trailingIcon={ArrowUpDownIcon}
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          مجموع خرید (سفارش‌ها)
        </Button>
      ),
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          <span className="font-medium tabular-nums">
            {numberFormatter.format(row.original.totalSpent)}
          </span>
          <TomanIcon className="size-3.5 text-muted-foreground" />
          <span className="text-xs text-muted-foreground tabular-nums">
            ({toFaNumber(row.original.orders)} سفارش)
          </span>
        </span>
      ),
    }),
    columnHelper.display({
      id: "tickets",
      header: "تیکت‌های باز",
      enableSorting: false,
      cell: ({ row }) => (
        <OpenTicketsCell user={row.original} index={row.index} />
      ),
    }),
    columnHelper.accessor("createdAt", {
      header: ({ column }) => (
        <Button
          trailingIcon={ArrowUpDownIcon}
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          تاریخ عضویت
        </Button>
      ),
      cell: ({ row }) => <JoinedAt date={row.original.createdAt} />,
    }),
    columnHelper.display({
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const user = row.original
        return (
          <ActionsCell
            user={user}
            blocked={blockedIds.has(user.id)}
            onCopy={onCopy}
            onBlock={onBlock}
            onUnblock={onUnblock}
          />
        )
      },
    }),
  ])
}

const PAGE_SIZES = [20, 50, 100] as const

const columnLabels: Record<string, string> = {
  name: "کاربر",
  totalSpent: "مجموع خرید (سفارش‌ها)",
  tickets: "تیکت‌های باز",
  createdAt: "تاریخ عضویت",
}

const HIDEABLE_COLUMNS = Object.keys(columnLabels)

const USER_STATUSES: UserStatus[] = ["active", "inactive", "blocked"]

const USER_ROLES: UserRole[] = ["owner", "support", "viewer"]

const USER_STATUS_SET = new Set<string>(USER_STATUSES)
const USER_ROLE_SET = new Set<string>(USER_ROLES)

function toDateValue(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value
  if (typeof value === "string") {
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }
  return null
}

// Reui filter bar schema: search + status + role + membership + spend +
// orders + tickets. The bar owns its query tree; the mapping helpers below
// keep it in sync with the URL params.
const USER_FILTER_FIELDS: FilterField[] = [
  {
    id: "q",
    label: "جستجو",
    type: "text",
    operators: [{ value: "contains", label: "شامل" }],
    defaultOperator: "contains",
    placeholder: "نام یا موبایل…",
    icon: <SearchIcon className="size-4" />,
  },
  {
    id: "status",
    label: "وضعیت",
    type: "select",
    options: USER_STATUSES.map((value) => ({
      value,
      label: statusLabels[value],
      icon: (
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${statusDotClass[value]}`}
        />
      ),
    })),
    searchable: false,
    renderValue: ({ options }) => (
      <StackedOptionDots
        options={options}
        dotOf={(value) =>
          (statusDotClass as Record<string, string>)[value] ??
          "bg-muted-foreground"
        }
        empty="همه"
      />
    ),
    icon: <CircleDotIcon className="size-4" />,
  },
  {
    id: "role",
    label: "نقش",
    type: "select",
    options: USER_ROLES.map((value) => ({
      value,
      label: roleLabels[value],
      icon: (
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${roleDotClass[value]}`}
        />
      ),
    })),
    searchable: false,
    renderValue: ({ options }) => (
      <StackedOptionDots
        options={options}
        dotOf={(value) =>
          (roleDotClass as Record<string, string>)[value] ??
          "bg-muted-foreground"
        }
        empty="همه"
      />
    ),
    icon: <ShieldCheckIcon className="size-4" />,
  },
  {
    id: "joined",
    label: "بازه عضویت",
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
    icon: <CalendarIcon className="size-4" />,
  },
  {
    id: "spend",
    label: "مجموع خرید",
    type: "number",
    operators: [{ value: "between", label: "بین", arity: "range" }],
    defaultOperator: "between",
    editor: PriceRangeEditor,
    renderValue: ({ values }) => {
      const min =
        typeof values[0] === "number" ? numberFormatter.format(values[0]) : "0"
      const max =
        typeof values[1] === "number" ? numberFormatter.format(values[1]) : "∞"
      return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
          {min} تا {max}
          <TomanIcon className="size-3" />
        </span>
      )
    },
    icon: <TomanIcon className="size-4" />,
  },
  {
    id: "orders",
    label: "تعداد سفارش",
    type: "number",
    operators: [{ value: "between", label: "بین", arity: "range" }],
    defaultOperator: "between",
    renderValue: ({ values }) => {
      const min =
        typeof values[0] === "number" ? numberFormatter.format(values[0]) : "0"
      const max =
        typeof values[1] === "number" ? numberFormatter.format(values[1]) : "∞"
      return (
        <span className="whitespace-nowrap tabular-nums">
          {min} تا {max} سفارش
        </span>
      )
    },
    icon: <ShoppingBagIcon className="size-4" />,
  },
  {
    id: "tickets",
    label: "تیکت‌های باز",
    type: "number",
    operators: [{ value: "between", label: "بین", arity: "range" }],
    defaultOperator: "between",
    renderValue: ({ values }) => {
      const min =
        typeof values[0] === "number" ? numberFormatter.format(values[0]) : "0"
      const max =
        typeof values[1] === "number" ? numberFormatter.format(values[1]) : "∞"
      return (
        <span className="whitespace-nowrap tabular-nums">
          {min} تا {max} تیکت
        </span>
      )
    },
    icon: <TicketIcon className="size-4" />,
  },
]

type UserListParams = {
  q: string | null
  qneg: boolean
  status: UserStatus[] | null
  role: UserRole[] | null
  from: Date | null
  to: Date | null
  min: number | null
  max: number | null
  omin: number | null
  omax: number | null
  tmin: number | null
  tmax: number | null
}

const SINGLE_RULE_FIELDS = [
  "q",
  "status",
  "role",
  "joined",
  "spend",
  "orders",
  "tickets",
]

function numOrNull(value: unknown): number | null {
  return typeof value === "number" && !Number.isNaN(value) ? value : null
}

function queryToParams(query: FilterQuery): UserListParams {
  const statusSet = new Set<UserStatus>()
  const roleSet = new Set<UserRole>()
  const params: UserListParams = {
    q: null,
    qneg: false,
    status: null,
    role: null,
    from: null,
    to: null,
    min: null,
    max: null,
    omin: null,
    omax: null,
    tmin: null,
    tmax: null,
  }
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
        (v): v is UserStatus => typeof v === "string" && USER_STATUS_SET.has(v)
      )
      // Negative operators compile to the complement; an empty complement
      // (excluding everything) is indistinguishable from no constraint here.
      const pickedSet = new Set(picked)
      const list =
        condition.operator === "is_none_of" ||
        condition.operator === "is_not" ||
        condition.negated
          ? USER_STATUSES.filter((s) => !pickedSet.has(s))
          : picked
      for (const s of list) statusSet.add(s)
    } else if (condition.field === "role") {
      const picked = condition.values.filter(
        (v): v is UserRole => typeof v === "string" && USER_ROLE_SET.has(v)
      )
      const pickedSet = new Set(picked)
      const list =
        condition.operator === "is_none_of" ||
        condition.operator === "is_not" ||
        condition.negated
          ? USER_ROLES.filter((r) => !pickedSet.has(r))
          : picked
      for (const r of list) roleSet.add(r)
    } else if (condition.field === "joined") {
      params.from = toDateValue(condition.values[0])
      params.to = toDateValue(condition.values[1])
    } else if (condition.field === "spend") {
      params.min = numOrNull(condition.values[0])
      params.max = numOrNull(condition.values[1])
    } else if (condition.field === "orders") {
      params.omin = numOrNull(condition.values[0])
      params.omax = numOrNull(condition.values[1])
    } else if (condition.field === "tickets") {
      params.tmin = numOrNull(condition.values[0])
      params.tmax = numOrNull(condition.values[1])
    }
  }
  if (statusSet.size > 0) params.status = [...statusSet]
  if (roleSet.size > 0) params.role = [...roleSet]
  return params
}

function paramsToQuery(params: UserListParams): FilterQuery {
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
  if (params.role && params.role.length > 0) {
    rules.push(
      createFilterRule({
        id: "rule-role",
        path: ["role"],
        operator: "is_any_of",
        value: [...params.role],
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
  if (params.min !== null || params.max !== null) {
    rules.push(
      createFilterRule({
        id: "rule-spend",
        path: ["spend"],
        operator: "between",
        value: [params.min, params.max],
      })
    )
  }
  if (params.omin !== null || params.omax !== null) {
    rules.push(
      createFilterRule({
        id: "rule-orders",
        path: ["orders"],
        operator: "between",
        value: [params.omin, params.omax],
      })
    )
  }
  if (params.tmin !== null || params.tmax !== null) {
    rules.push(
      createFilterRule({
        id: "rule-tickets",
        path: ["tickets"],
        operator: "between",
        value: [params.tmin, params.tmax],
      })
    )
  }
  return createFilterQuery(rules)
}

function paramsKey(params: UserListParams): string {
  return JSON.stringify({
    ...params,
    from: params.from?.toISOString() ?? null,
    to: params.to?.toISOString() ?? null,
  })
}

const SORT_IDS = ["name", "totalSpent", "createdAt"] as const
type SortId = (typeof SORT_IDS)[number]

const usersFilters = {
  q: parseAsString,
  qneg: parseAsBoolean,
  status: parseAsArrayOf(
    parseAsStringEnum<UserStatus>(["active", "inactive", "blocked"])
  ),
  role: parseAsArrayOf(
    parseAsStringEnum<UserRole>(["owner", "support", "viewer"])
  ),
  from: parseAsIsoDate,
  to: parseAsIsoDate,
  min: parseAsInteger,
  max: parseAsInteger,
  omin: parseAsInteger,
  omax: parseAsInteger,
  tmin: parseAsInteger,
  tmax: parseAsInteger,
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(20),
  cols: parseAsArrayOf(parseAsString),
  sort: parseAsStringEnum<SortId>([...SORT_IDS]).withDefault("createdAt"),
  order: parseAsStringEnum(["asc", "desc"]).withDefault("desc"),
}

/** Filter/sort/pagination wiring for UsersTable, in a custom hook: keeps
    the component itself down to composition + JSX. */
function useUsersTableCore() {
  // The roster loads through the mock API; with useSuspenseQuery the (app)
  // layout boundary stays pending until it lands, and the filter/sort/
  // paginate pipeline below runs on data that always exists.
  const usersQuery = useSuspenseQuery({
    queryKey: ["users", "list"],
    queryFn: () => usersService.list(),
    staleTime: queryStaleTimes.frequent,
  })
  const allUsers = usersQuery.data

  // Every filter, sort, page size and current page live in the URL so views
  // are shareable and survive reloads. Defaults clear from the URL
  // (nuqs clearOnDefault), keeping links short.
  const [filters, setFilters] = useQueryStates(usersFilters)

  // Local-only UI state: mock block list until the real
  // POST /api/admin/users/:id/block endpoint exists.
  const [blockedIds, setBlockedIds] = React.useState<Set<string>>(new Set())

  const searchValue = filters.q ?? ""
  const dateRange: DateRange | undefined = React.useMemo(
    () =>
      filters.from
        ? { from: filters.from, to: filters.to ?? undefined }
        : undefined,
    [filters.from, filters.to]
  )

  // Reui filter bar ↔ URL, both directions, no effect. Bar edits compile
  // into params; when the URL moves without the bar (back/forward
  // navigation) the bar rebuilds from params. Own commits always leave
  // compiled(query) === params (plus the single-rule veto below), so the
  // rebuild only ever fires for external changes.
  const [query, setQuery] = React.useState<FilterQuery>(() =>
    paramsToQuery({
      q: filters.q,
      qneg: filters.qneg ?? false,
      status: filters.status,
      role: filters.role,
      from: filters.from,
      to: filters.to,
      min: filters.min,
      max: filters.max,
      omin: filters.omin,
      omax: filters.omax,
      tmin: filters.tmin,
      tmax: filters.tmax,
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
  // The URL holds one rule per field: refuse a second rule on an already
  // filtered field so the bar can never diverge from what compiles back.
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
      role: filters.role,
      from: filters.from,
      to: filters.to,
      min: filters.min,
      max: filters.max,
      omin: filters.omin,
      omax: filters.omax,
      tmin: filters.tmin,
      tmax: filters.tmax,
    })
  ) {
    setQuery(
      paramsToQuery({
        q: filters.q,
        qneg: filters.qneg ?? false,
        status: filters.status,
        role: filters.role,
        from: filters.from,
        to: filters.to,
        min: filters.min,
        max: filters.max,
        omin: filters.omin,
        omax: filters.omax,
        tmin: filters.tmin,
        tmax: filters.tmax,
      })
    )
  }

  const sorting = React.useMemo(
    () => [{ id: filters.sort, desc: filters.order === "desc" }],
    [filters.sort, filters.order]
  )

  const handleCopy = React.useCallback(async (user: User) => {
    const ok = await copyText(user.id)
    if (ok) {
      toastManager.add({ title: "شناسه کاربر کپی شد", type: "success" })
    } else {
      toastManager.add({
        title: "کپی ناموفق بود",
        description: user.id,
        type: "error",
      })
    }
  }, [])

  const handleBlock = React.useCallback((user: User) => {
    setBlockedIds((prev) => new Set(prev).add(user.id))
    toastManager.add({ title: `${user.name} مسدود شد`, type: "success" })
  }, [])

  const handleUnblock = React.useCallback((user: User) => {
    setBlockedIds((prev) => {
      const next = new Set(prev)
      next.delete(user.id)
      return next
    })
    toastManager.add({
      title: `مسدودیت ${user.name} برداشته شد`,
      type: "success",
    })
  }, [])

  const columns = React.useMemo(
    () =>
      makeColumns({
        query: searchValue,
        blockedIds,
        onCopy: handleCopy,
        onBlock: handleBlock,
        onUnblock: handleUnblock,
      }),
    [searchValue, blockedIds, handleCopy, handleBlock, handleUnblock]
  )

  // All pre-filtering (status, date range, spend range, search) happens in a
  // single pass before the table sees the data - the table only handles
  // sort/paginate/visibility.
  const data = React.useMemo(() => {
    // Latin-normalized so Persian-digit queries match the stored numbers too.
    const q = toEnDigits(searchValue.trim().toLowerCase())
    const from = dateRange?.from ? new Date(dateRange.from) : null
    if (from) from.setHours(0, 0, 0, 0)
    const to = dateRange?.from ? new Date(dateRange.to ?? dateRange.from) : null
    if (to) to.setHours(23, 59, 59, 999)

    const rows: User[] = []
    const statusSet = new Set(filters.status ?? [])
    const roleSet = new Set(filters.role ?? [])
    const exclude = filters.qneg ?? false
    for (const u of allUsers ?? []) {
      if (q) {
        const hit = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(
          searchable(u)
        )
        if (exclude ? hit : !hit) continue
      }
      if (statusSet.size > 0 && !statusSet.has(u.status)) continue
      if (roleSet.size > 0 && !roleSet.has(u.role)) continue
      if (from && u.createdAt.getTime() < from.getTime()) continue
      if (to && u.createdAt > to) continue
      if (filters.min !== null && u.totalSpent < filters.min) continue
      if (filters.max !== null && u.totalSpent > filters.max) continue
      if (filters.omin !== null && u.orders < filters.omin) continue
      if (filters.omax !== null && u.orders > filters.omax) continue
      if (filters.tmin !== null && u.openTickets < filters.tmin) continue
      if (filters.tmax !== null && u.openTickets > filters.tmax) continue
      rows.push(u)
    }
    return rows
  }, [
    allUsers,
    searchValue,
    filters.qneg,
    filters.status,
    filters.role,
    filters.min,
    filters.max,
    filters.omin,
    filters.omax,
    filters.tmin,
    filters.tmax,
    dateRange,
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

  // Clamp out-of-range ?page= (e.g. shared link, or filters shrinking the
  // result set) back into range instead of rendering an empty page.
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
    allUsers,
    query,
    setQuery,
    searchValue,
    handleQueryChange,
    handleBeforeQueryChange,
    sorting,
    handleCopy,
    handleBlock,
    handleUnblock,
    columns,
    data,
    visibleCols,
    columnVisibility,
    table,
    filters,
    setFilters,
    pageCount,
    tableWrapRef,
  }
}

export function UsersTable() {
  const {
    allUsers,
    query,
    setQuery,
    searchValue,
    handleQueryChange,
    handleBeforeQueryChange,
    sorting,
    handleCopy,
    handleBlock,
    handleUnblock,
    columns,
    data,
    visibleCols,
    columnVisibility,
    table,
    setFilters,
    pageCount,
    tableWrapRef,
  } = useUsersTableCore()

  const filteredCount = table.getFilteredRowModel().rows.length
  const pageRows = table.getRowModel().rows.map((r) => r.original)

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <UsersToolbar
        table={table}
        filteredRows={data}
        pageRows={pageRows}
        query={query}
        onQueryChange={handleQueryChange}
        onBeforeQueryChange={handleBeforeQueryChange}
      />

      <div ref={tableWrapRef} className="scroll-mt-16 overflow-x-auto">
        <Table variant="card" className="min-w-210">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="p-0">
                  <Empty className="border-0 py-10">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <SearchXIcon />
                      </EmptyMedia>
                      <EmptyTitle>کاربری یافت نشد.</EmptyTitle>
                      <EmptyDescription>
                        فیلترهای فعلی نتیجه‌ای ندارند - عبارت جستجو را تغییر
                        دهید یا فیلترها را پاک کنید.
                      </EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                      <Button
                        variant="outline"
                        size="sm"
                        leadingIcon={ClearFiltersIcon}
                        onClick={() => {
                          setQuery(createFilterQuery([]))
                          setFilters({
                            q: null,
                            qneg: null,
                            status: null,
                            role: null,
                            from: null,
                            to: null,
                            min: null,
                            max: null,
                            omin: null,
                            omax: null,
                            tmin: null,
                            tmax: null,
                            page: null,
                          })
                        }}
                      >
                        پاک کردن فیلترها
                      </Button>
                    </EmptyContent>
                  </Empty>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <TablePaginationFooter
        filteredCount={filteredCount}
        totalCount={allUsers.length}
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
      />
    </div>
  )
}

function UsersToolbar({
  table,
  filteredRows,
  pageRows,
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
  filteredRows: User[]
  pageRows: User[]
  query: FilterQuery
  onQueryChange: (query: FilterQuery) => void
  onBeforeQueryChange: (query: FilterQuery) => boolean
}) {
  return (
    <div className="flex flex-wrap items-start gap-2">
      <Filters
        fields={USER_FILTER_FIELDS}
        query={query}
        onQueryChange={onQueryChange}
        onBeforeQueryChange={onBeforeQueryChange}
        labels={FA_FILTER_LABELS}
        operatorLabels={FA_FILTER_OPERATOR_LABELS}
        showClear
        className="min-w-0 flex-1"
      />
      <ButtonGroup className="max-sm:basis-full">
        <ExportUsersButton
          filteredRows={filteredRows}
          pageRows={pageRows}
          fused
        />
        <ButtonGroupSeparator />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                className="rounded-s-none! border-s-0!"
              />
            }
          >
            ستون‌ها
          </DropdownMenuTrigger>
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
    </div>
  )
}
