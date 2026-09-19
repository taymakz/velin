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
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query"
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
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  MoreHorizontalIcon,
  SearchXIcon,
} from "lucide-react"
import {
  Ban,
  Calendar,
  Copy,
  Eye,
  Pen,
  Refresh,
  SearchNormal,
  ShoppingBag,
  Status,
  Truck,
  Xmark,
} from "reicon-react"

import { useTimeAgo } from "@workspace/ui/hooks/use-time-ago"
import { useIsMobile } from "@workspace/ui/hooks/use-mobile"
import { useScrollToTopOnPageChange } from "@workspace/ui/hooks/use-scroll-to-top-on-page-change"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@workspace/ui/components/hover-card"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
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
import { Input } from "@workspace/ui/components/input"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { ProductRowSkeletons } from "./product-row-skeletons"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { toastManager } from "@workspace/ui/components/toast"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { formatDate, type DateRange } from "@workspace/ui/lib/persian-date"
import {
  toFa,
  toFaNumber,
  formatPhone,
  toEnDigits,
} from "@workspace/ui/lib/format"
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

import { CARRIER_LABELS } from "@/lib/delivery-settings"
import { queryStaleTimes } from "@/lib/query-config"
import { ordersService } from "@/services/orders.service"
import { CarrierIcon } from "@/components/carrier-icon"
import { ExportOrdersButton } from "./export-orders-button"
import { EditOrderDialog, type OrderPatch } from "./edit-order-dialog"
import { StageTrack } from "./stage-track"
import {
  buildProduct,
  CARRIERS,
  fetchOrderProducts,
  fetchUserOrderSummary,
  getOrderCustomer,
  orderIndex,
  stageLabels,
  stageRank,
  type Order,
  type OrderProduct,
  type OrderStage,
  type UserOrderSummary,
} from "../_data/orders"
import { patchOrder } from "../_data/order-store"
import {
  roleBadgeClass,
  roleLabels,
  statusDotClass,
  statusLabels,
  type User,
} from "../../users/_data/users"
import { TablePaginationFooter } from "../../_components/table-pagination-footer"
import { UserCell } from "../../users/_components/user-cell"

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

type OrdersTableFeatures = typeof features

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

// Highlights the matched substring - used for name search hits.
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

// Absolute Shamsi date with the relative time in parentheses - needs its
// own component so the hook can stay reactive.
function OrderDate({ date }: { date: Date }) {
  // No `max`: old dates read relative ("2 سال پیش"), never a second
  // absolute date next to the formatted one.
  const ago = useTimeAgo(date, { updateInterval: 60_000 })
  return (
    <span
      className="text-right text-xs text-muted-foreground"
      title={formatDate(date, "yyyy/MM/dd HH:mm")}
    >
      {formatDate(date, "yyyy/MM/dd")}
      {ago ? ` (${ago})` : ""}
    </span>
  )
}

const columnHelper = createColumnHelper<OrdersTableFeatures, Order>()

const customerSummaryCache = new Map<string, UserOrderSummary>()

// Customer avatar + name (links) with the phone as plain text, plus a hover
// card (popover on touch devices) with the customer's key stats.
function CustomerCell({ customer, query }: { customer: User; query: string }) {
  const isMobile = useIsMobile()
  const [summary, setSummary] = React.useState<UserOrderSummary | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState(false)
  const loadingRef = React.useRef(false)

  const load = React.useCallback(async () => {
    if (loadingRef.current) return
    const cached = customerSummaryCache.get(customer.id)
    if (cached) {
      setSummary(cached)
      return
    }
    loadingRef.current = true
    setLoading(true)
    setError(false)
    try {
      const result = await fetchUserOrderSummary(customer.id)
      customerSummaryCache.set(customer.id, result)
      setSummary(result)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
      loadingRef.current = false
    }
  }, [customer.id])

  const onOpenChange = (open: boolean) => {
    if (open && summary === null && !loading) void load()
  }

  const trigger = (
    <UserCell
      userId={customer.id}
      name={customer.name}
      status={customer.status}
      highlight={query}
      nameNode={<Highlight text={customer.name} query={query} />}
    />
  )

  const content = (
    <>
      <div className="flex items-center gap-2.5 border-b px-3 py-2.5">
        <Avatar className="size-10 shrink-0">
          <AvatarFallback>{customer.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">{customer.name}</span>
          <span
            dir="ltr"
            className="text-right font-mono text-xs text-muted-foreground tabular-nums"
          >
            {formatPhone(customer.phone)}
          </span>
        </div>
        <Badge
          className={`shrink-0 border-transparent text-xss ${roleBadgeClass[customer.role]}`}
        >
          {roleLabels[customer.role]}
        </Badge>
      </div>
      <div className="flex flex-col gap-2 px-3 py-2.5 text-sm">
        {loading ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-16" />
            </div>
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-20" />
            </div>
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-24" />
            </div>
          </>
        ) : error ? (
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>بارگذاری ناموفق بود</span>
            <Button variant="ghost" size="sm" onClick={() => void load()}>
              تلاش مجدد
            </Button>
          </div>
        ) : summary ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">وضعیت</span>
              <Badge variant="outline" className="gap-1.5">
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${statusDotClass[customer.status]}`}
                />
                {statusLabels[customer.status]}
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">سفارش‌ها</span>
              <span className="tabular-nums">
                {toFaNumber(summary.orders)} سفارش
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">مجموع خرید</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                {numberFormatter.format(summary.total)}
                <TomanIcon className="size-3.5 text-muted-foreground" />
              </span>
            </div>
          </>
        ) : null}
      </div>
    </>
  )

  return (
    <div className="flex min-w-0 flex-col">
      {isMobile ? (
        <Popover onOpenChange={onOpenChange}>
          {/* Link trigger: not a button, so opt out of native-button semantics. */}
          <PopoverTrigger render={trigger} nativeButton={false} />
          <PopoverContent align="start" className="w-80 p-0">
            {content}
          </PopoverContent>
        </Popover>
      ) : (
        <HoverCard onOpenChange={onOpenChange}>
          <HoverCardTrigger render={trigger} />
          <HoverCardContent align="start" className="w-80 p-0">
            {content}
          </HoverCardContent>
        </HoverCard>
      )}
      <span className="ps-10.5">
        <span
          dir="ltr"
          className="block text-right font-mono text-xs text-muted-foreground tabular-nums"
        >
          {formatPhone(customer.phone)}
        </span>
      </span>
    </div>
  )
}

// Cross-instance cache so re-hovering a row (or re-rendering the table)
// doesn't replay the simulated network request.
const productsCache = new Map<string, OrderProduct[]>()

// Single product avatar (first item's image) with a "+N" backdrop for the
// remaining items, opening a hover card (popover on touch devices) listing
// every product: image, name, variant, quantity and price.
export function ItemsCell({ order }: { order: Order }) {
  const isMobile = useIsMobile()
  const [products, setProducts] = React.useState<OrderProduct[] | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState(false)
  const loadingRef = React.useRef(false)

  const index = orderIndex(order)

  const load = React.useCallback(async () => {
    if (loadingRef.current) return
    const cached = productsCache.get(order.id)
    if (cached) {
      setProducts(cached)
      return
    }
    loadingRef.current = true
    setLoading(true)
    setError(false)
    try {
      const result = await fetchOrderProducts(index, order.items)
      productsCache.set(order.id, result.items)
      setProducts(result.items)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
      loadingRef.current = false
    }
  }, [index, order.id, order.items])

  const onOpenChange = (open: boolean) => {
    if (open && products === null && !loading) void load()
  }

  // Real <button> - Base UI triggers warn when rendered as a non-button.
  const first = buildProduct(index, 0)
  const trigger = (
    <Button
      variant="ghost"
      className="h-auto w-fit cursor-default justify-start p-1 hover:bg-muted/60"
      aria-label={`${toFaNumber(order.items)} قلم کالا`}
    >
      <span className="relative inline-flex size-9 shrink-0">
        <Avatar className="size-9 ring-1! ring-border!">
          <AvatarImage src={first.image} alt="" />
          <AvatarFallback className="text-xs">
            {first.name.charAt(0)}
          </AvatarFallback>
        </Avatar>
        {order.items > 1 ? (
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 rounded-b-full bg-black/60 px-0.5 text-center text-[10px] leading-4 font-medium text-white tabular-nums"
          >
            {toFaNumber(order.items - 1)}+
          </span>
        ) : null}
      </span>
    </Button>
  )

  const content = (
    <>
      <div className="border-b px-3 py-2 text-xs font-medium text-muted-foreground">
        اقلام سفارش - {toFaNumber(order.items)} قلم
      </div>
      <ScrollArea className="max-h-64 overflow-hidden rounded-b-[inherit] **:data-[slot=scroll-area-content]:w-full! **:data-[slot=scroll-area-content]:min-w-0!">
        <div className="flex w-full min-w-0 flex-col pe-2">
          {products?.map((product) => (
            <div
              key={product.id}
              className="flex items-center gap-2.5 border-b px-3 py-2 last:border-b-0"
            >
              <Avatar className="size-9 shrink-0 ring-1 ring-border after:hidden">
                <AvatarImage src={product.image} alt={product.name} />
                <AvatarFallback className="text-xs">
                  {product.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link
                  href={`/orders/${order.id}`}
                  className="w-fit max-w-full truncate text-sm font-medium underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {product.name}
                </Link>
                <span className="truncate text-xs text-muted-foreground">
                  {product.variant} · {toFaNumber(product.qty)} عدد
                </span>
              </div>
              <span className="flex shrink-0 items-center gap-1 text-xs tabular-nums">
                {numberFormatter.format(product.price)}
                <TomanIcon className="size-3 text-muted-foreground" />
              </span>
            </div>
          ))}
          {loading && <ProductRowSkeletons count={Math.min(3, order.items)} />}
          {error && !loading && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-muted-foreground">
              <span>بارگذاری ناموفق بود</span>
              <Button
                leadingIcon={Refresh}
                variant="ghost"
                size="sm"
                onClick={() => void load()}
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
        <PopoverContent align="start" className="w-80 p-0">
          {content}
        </PopoverContent>
      </Popover>
    )
  }

  return (
    <HoverCard onOpenChange={onOpenChange}>
      <HoverCardTrigger render={trigger} />
      <HoverCardContent align="start" className="w-80 p-0">
        {content}
      </HoverCardContent>
    </HoverCard>
  )
}

// Combined search haystack - matched against the URL `q` param.
const searchable = (o: Order) => {
  const customer = getOrderCustomer(o)
  return `${o.id} ${customer.name} ${customer.phone}`.toLowerCase()
}

function ActionsCell({
  order,
  onCopy,
  onEdit,
  onCancel,
  onReactivate,
}: {
  order: Order
  onCopy: (order: Order) => void
  onEdit: (order: Order) => void
  onCancel: (order: Order) => void
  onReactivate: (order: Order) => void
}) {
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const cancelled = order.stage === "cancelled"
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
          <ResponsiveMenuItem onClick={() => onCopy(order)}>
            <Copy size={16} />
            کپی شناسه سفارش
          </ResponsiveMenuItem>
          <ResponsiveMenuItem onClick={() => router.push(`/orders/${order.id}`)}>
            <Eye size={16} />
            مشاهده سفارش
          </ResponsiveMenuItem>
          <ResponsiveMenuItem onClick={() => onEdit(order)}>
            <Pen size={16} />
            ویرایش سفارش
          </ResponsiveMenuItem>
          <ResponsiveMenuSeparator />
          {cancelled ? (
            <ResponsiveMenuItem onClick={() => onReactivate(order)}>
              <Truck size={16} />
              بازگردانی به ثبت‌شده
            </ResponsiveMenuItem>
          ) : (
            <ResponsiveMenuItem
              variant="destructive"
              onClick={() => setConfirmOpen(true)}
            >
              <Ban size={16} />
              لغو سفارش
            </ResponsiveMenuItem>
          )}
        </ResponsiveMenuContent>
      </ResponsiveMenu>
      <ResponsiveAlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <ResponsiveAlertDialogContent>
          <ResponsiveAlertDialogHeader>
            <ResponsiveAlertDialogMedia>
              <Ban size={24} className="text-destructive" />
            </ResponsiveAlertDialogMedia>
            <ResponsiveAlertDialogTitle>
              لغو سفارش {order.id}؟
            </ResponsiveAlertDialogTitle>
            <ResponsiveAlertDialogDescription>
              سفارش بلافاصله لغو می‌شود و این عمل در گزارش‌ها ثبت خواهد شد.
            </ResponsiveAlertDialogDescription>
          </ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogFooter>
            <ResponsiveAlertDialogCancel>انصراف</ResponsiveAlertDialogCancel>
            <ResponsiveAlertDialogAction
              variant="destructive"
              onClick={() => {
                onCancel(order)
                setConfirmOpen(false)
              }}
            >
              لغو سفارش
            </ResponsiveAlertDialogAction>
          </ResponsiveAlertDialogFooter>
        </ResponsiveAlertDialogContent>
      </ResponsiveAlertDialog>
    </>
  )
}

function makeColumns(deps: {
  query: string
  onCopy: (order: Order) => void
  onEdit: (order: Order) => void
  onCancel: (order: Order) => void
  onReactivate: (order: Order) => void
}) {
  const { query } = deps
  return columnHelper.columns([
    columnHelper.accessor("createdAt", {
      id: "order",
      header: ({ column }) => (
        <Button
          trailingIcon={ArrowUpDownIcon}
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          سفارش
        </Button>
      ),
      cell: ({ row }) => {
        const o = row.original
        return (
          <div className="flex items-center gap-1.5">
            <ItemsCell order={o} />
            <Link
              href={`/orders/${o.id}`}
              className="flex w-fit flex-col rounded-lg text-right outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span
                dir="ltr"
                className="text-right font-mono text-sm font-medium tabular-nums underline-offset-4"
              >
                <Highlight text={o.id} query={query} />
              </span>
              <OrderDate date={o.createdAt} />
            </Link>
          </div>
        )
      },
    }),
    columnHelper.display({
      id: "customer",
      header: "مشتری",
      enableSorting: false,
      cell: ({ row }) => {
        const o = row.original
        return <CustomerCell customer={getOrderCustomer(o)} query={query} />
      },
    }),
    columnHelper.accessor("total", {
      header: ({ column }) => (
        <Button
          trailingIcon={ArrowUpDownIcon}
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          مبلغ
        </Button>
      ),
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          <span className="font-medium tabular-nums">
            {numberFormatter.format(row.original.total)}
          </span>
          <TomanIcon className="size-3.5 text-muted-foreground" />
        </span>
      ),
    }),
    columnHelper.accessor((row) => stageRank(row.stage), {
      id: "stage",
      header: ({ column }) => (
        <Button
          trailingIcon={ArrowUpDownIcon}
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          وضعیت
        </Button>
      ),
      cell: ({ row }) => <StageTrack order={row.original} />,
    }),
    columnHelper.display({
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const order = row.original
        return (
          <ActionsCell
            order={order}
            onCopy={deps.onCopy}
            onEdit={deps.onEdit}
            onCancel={deps.onCancel}
            onReactivate={deps.onReactivate}
          />
        )
      },
    }),
  ])
}

const PAGE_SIZES = [20, 50, 100] as const

const columnLabels: Record<string, string> = {
  order: "سفارش",
  customer: "مشتری",
  total: "مبلغ",
  stage: "وضعیت",
}

const HIDEABLE_COLUMNS = Object.keys(columnLabels)

const ORDER_STAGES: OrderStage[] = [
  "ordered",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
]

const ORDER_STAGE_SET = new Set<string>(ORDER_STAGES)
const CARRIER_SET = new Set<string>(CARRIERS)
const STAGE_DOT_CLASS: Record<OrderStage, string> = {
  ordered: "bg-zinc-400",
  packed: "bg-amber-500",
  shipped: "bg-sky-500",
  delivered: "bg-emerald-500",
  cancelled: "bg-rose-500",
  returned: "bg-orange-500",
}

const SORT_IDS = ["createdAt", "total", "stage"] as const
type SortId = (typeof SORT_IDS)[number]

const ordersFilters = {
  q: parseAsString,
  qneg: parseAsBoolean,
  stage: parseAsArrayOf(parseAsStringEnum<OrderStage>([...ORDER_STAGES])),
  carrier: parseAsArrayOf(parseAsString),
  from: parseAsIsoDate,
  to: parseAsIsoDate,
  min: parseAsInteger,
  max: parseAsInteger,
  imin: parseAsInteger,
  imax: parseAsInteger,
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(20),
  cols: parseAsArrayOf(parseAsString),
  sort: parseAsStringEnum<SortId>([...SORT_IDS]).withDefault("createdAt"),
  order: parseAsStringEnum(["asc", "desc"]).withDefault("desc"),
}

type OrderListParams = {
  q: string | null
  qneg: boolean
  stage: OrderStage[] | null
  carrier: string[] | null
  from: Date | null
  to: Date | null
  min: number | null
  max: number | null
  imin: number | null
  imax: number | null
}

const SINGLE_RULE_FIELDS = ["q", "stage", "carrier", "joined", "total", "items"]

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

const ORDER_FILTER_FIELDS: FilterField[] = [
  {
    id: "q",
    label: "جستجو",
    type: "text",
    operators: [{ value: "contains", label: "شامل" }],
    defaultOperator: "contains",
    placeholder: "شناسه، نام یا موبایل…",
    icon: <SearchNormal size={16} />,
  },
  {
    id: "stage",
    label: "وضعیت",
    type: "select",
    options: ORDER_STAGES.map((value) => ({
      value,
      label: stageLabels[value],
      icon: (
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${STAGE_DOT_CLASS[value]}`}
        />
      ),
    })),
    searchable: false,
    renderValue: ({ options }) => (
      <StackedOptionDots
        options={options}
        dotOf={(value) =>
          (STAGE_DOT_CLASS as Record<string, string>)[value] ??
          "bg-muted-foreground"
        }
        empty="همه"
      />
    ),
    icon: <Status size={16} />,
  },
  {
    id: "carrier",
    label: "حامل",
    type: "select",
    options: CARRIERS.map((value) => ({
      value,
      label: CARRIER_LABELS[value],
      icon: <CarrierIcon carrier={value} className="size-4 shrink-0" />,
    })),
    searchable: false,
    icon: <Truck size={16} />,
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
    id: "total",
    label: "مبلغ",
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
    id: "items",
    label: "تعداد اقلام",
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
          {min} تا {max} قلم
        </span>
      )
    },
    icon: <ShoppingBag size={16} />,
  },
]

function queryToParams(query: FilterQuery): OrderListParams {
  const params: OrderListParams = {
    q: null,
    qneg: false,
    stage: null,
    carrier: null,
    from: null,
    to: null,
    min: null,
    max: null,
    imin: null,
    imax: null,
  }
  const stageSet = new Set<OrderStage>()
  const carrierSet = new Set<string>()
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
    } else if (condition.field === "stage") {
      const picked = condition.values.filter(
        (v): v is OrderStage => typeof v === "string" && ORDER_STAGE_SET.has(v)
      )
      const pickedSet = new Set(picked)
      const list =
        condition.operator === "is_none_of" ||
        condition.operator === "is_not" ||
        condition.negated
          ? ORDER_STAGES.filter((s) => !pickedSet.has(s))
          : picked
      for (const s of list) stageSet.add(s)
    } else if (condition.field === "carrier") {
      const picked = condition.values.filter(
        (v): v is string => typeof v === "string" && v.trim() !== ""
      )
      const pickedSet = new Set(picked)
      const list =
        condition.operator === "is_none_of" ||
        condition.operator === "is_not" ||
        condition.negated
          ? CARRIERS.filter((c) => !pickedSet.has(c))
          : picked
      for (const c of list) carrierSet.add(c)
    } else if (condition.field === "joined") {
      params.from = toDateValue(condition.values[0])
      params.to = toDateValue(condition.values[1])
    } else if (condition.field === "total") {
      params.min = numOrNull(condition.values[0])
      params.max = numOrNull(condition.values[1])
    } else if (condition.field === "items") {
      params.imin = numOrNull(condition.values[0])
      params.imax = numOrNull(condition.values[1])
    }
  }
  if (stageSet.size > 0) params.stage = [...stageSet]
  if (carrierSet.size > 0) params.carrier = [...carrierSet]
  return params
}

function paramsToQuery(params: OrderListParams): FilterQuery {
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
  if (params.stage && params.stage.length > 0) {
    rules.push(
      createFilterRule({
        id: "rule-stage",
        path: ["stage"],
        operator: "is_any_of",
        value: [...params.stage],
      })
    )
  }
  if (params.carrier && params.carrier.length > 0) {
    rules.push(
      createFilterRule({
        id: "rule-carrier",
        path: ["carrier"],
        operator: "is_any_of",
        value: [...params.carrier],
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
        id: "rule-total",
        path: ["total"],
        operator: "between",
        value: [params.min, params.max],
      })
    )
  }
  if (params.imin !== null || params.imax !== null) {
    rules.push(
      createFilterRule({
        id: "rule-items",
        path: ["items"],
        operator: "between",
        value: [params.imin, params.imax],
      })
    )
  }
  return createFilterQuery(rules)
}

function paramsKey(params: OrderListParams): string {
  return JSON.stringify({
    ...params,
    from: params.from?.toISOString() ?? null,
    to: params.to?.toISOString() ?? null,
  })
}

/** Filter/sort/edit wiring for OrdersTable, in a custom hook: keeps the
    component itself down to composition + JSX. */
function useOrdersTableCore() {
  // Every filter, sort, page size and current page live in the URL so views
  // are shareable and survive reloads. Defaults clear from the URL
  // (nuqs clearOnDefault), keeping links short.
  const [filters, setFilters] = useQueryStates(ordersFilters)

  // Orders load through the mock API; with useSuspenseQuery the (app)
  // layout boundary stays pending until they land (the previous page keeps
  // painting during navigations), and the filter/sort/paginate pipeline
  // below runs on data that always exists.
  const ordersQuery = useSuspenseQuery({
    queryKey: ["orders", "list"],
    queryFn: () => ordersService.list(),
    staleTime: queryStaleTimes.frequent,
  })
  const allOrders = ordersQuery.data
  const queryClient = useQueryClient()
  // patchOrder persists to localStorage for the other views (detail page,
  // new-order flow); the query cache is patched too so the table reflects
  // the edit without waiting for a refetch.
  const patchCachedOrder = React.useCallback(
    (id: string, patch: Partial<Order>) => {
      queryClient.setQueryData<Order[]>(["orders", "list"], (old) =>
        old?.map((o) => (o.id === id ? { ...o, ...patch, id } : o))
      )
    },
    [queryClient]
  )
  const [editing, setEditing] = React.useState<Order | null>(null)
  const [editOpen, setEditOpen] = React.useState(false)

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
      stage: filters.stage,
      carrier: filters.carrier,
      from: filters.from,
      to: filters.to,
      min: filters.min,
      max: filters.max,
      imin: filters.imin,
      imax: filters.imax,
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
      stage: filters.stage,
      carrier: filters.carrier,
      from: filters.from,
      to: filters.to,
      min: filters.min,
      max: filters.max,
      imin: filters.imin,
      imax: filters.imax,
    })
  ) {
    setQuery(
      paramsToQuery({
        q: filters.q,
        qneg: filters.qneg ?? false,
        stage: filters.stage,
        carrier: filters.carrier,
        from: filters.from,
        to: filters.to,
        min: filters.min,
        max: filters.max,
        imin: filters.imin,
        imax: filters.imax,
      })
    )
  }

  const sorting = React.useMemo(
    () => [{ id: filters.sort, desc: filters.order === "desc" }],
    [filters.sort, filters.order]
  )

  const handleCopy = React.useCallback(async (order: Order) => {
    const ok = await copyText(order.id)
    if (ok) {
      toastManager.add({ title: "شناسه سفارش کپی شد", type: "success" })
    } else {
      toastManager.add({
        title: "کپی ناموفق بود",
        description: order.id,
        type: "error",
      })
    }
  }, [])

  const handleEdit = React.useCallback((order: Order) => {
    setEditing(order)
    setEditOpen(true)
  }, [])

  const handleSave = React.useCallback(
    (order: Order, patch: OrderPatch) => {
      patchOrder(order.id, patch)
      patchCachedOrder(order.id, patch)
      toastManager.add({ title: "سفارش به‌روزرسانی شد", type: "success" })
    },
    [patchCachedOrder]
  )

  const handleCancel = React.useCallback(
    (order: Order) => {
      patchOrder(order.id, { stage: "cancelled" })
      patchCachedOrder(order.id, { stage: "cancelled" })
      toastManager.add({ title: `سفارش ${order.id} لغو شد`, type: "success" })
    },
    [patchCachedOrder]
  )

  const handleReactivate = React.useCallback(
    (order: Order) => {
      patchOrder(order.id, { stage: "ordered" })
      patchCachedOrder(order.id, { stage: "ordered" })
      toastManager.add({
        title: `سفارش ${order.id} به ثبت‌شده برگشت`,
        type: "success",
      })
    },
    [patchCachedOrder]
  )

  const columns = React.useMemo(
    () =>
      makeColumns({
        query: searchValue,
        onCopy: handleCopy,
        onEdit: handleEdit,
        onCancel: handleCancel,
        onReactivate: handleReactivate,
      }),
    [searchValue, handleCopy, handleEdit, handleCancel, handleReactivate]
  )

  // All pre-filtering happens in a single pass before the table sees the
  // data - the table only handles sort/paginate/visibility. Local edits
  // (overrides) merge here so every view stays consistent.
  const data = React.useMemo(() => {
    // Latin-normalized so Persian-digit queries match the stored numbers too.
    const q = toEnDigits(searchValue.trim().toLowerCase())
    const exclude = filters.qneg ?? false
    const from = dateRange?.from ? new Date(dateRange.from) : null
    if (from) from.setHours(0, 0, 0, 0)
    const to = dateRange?.from ? new Date(dateRange.to ?? dateRange.from) : null
    if (to) to.setHours(23, 59, 59, 999)
    const stageSet = new Set(filters.stage ?? [])
    const carrierSet = new Set(filters.carrier ?? [])

    const rows: Order[] = []
    for (const o of allOrders) {
      if (q) {
        const hit = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(
          searchable(o)
        )
        if (exclude ? hit : !hit) continue
      }
      if (stageSet.size > 0 && !stageSet.has(o.stage)) continue
      if (carrierSet.size > 0 && !carrierSet.has(o.carrier)) continue
      if (from && o.createdAt.getTime() < from.getTime()) continue
      if (to && o.createdAt > to) continue
      if (filters.min !== null && o.total < filters.min) continue
      if (filters.max !== null && o.total > filters.max) continue
      if (filters.imin !== null && o.items < filters.imin) continue
      if (filters.imax !== null && o.items > filters.imax) continue
      rows.push(o)
    }
    return rows
  }, [
    allOrders,
    searchValue,
    filters.qneg,
    filters.stage,
    filters.carrier,
    filters.min,
    filters.max,
    filters.imin,
    filters.imax,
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
    query,
    setQuery,
    searchValue,
    handleQueryChange,
    handleBeforeQueryChange,
    sorting,
    handleCopy,
    handleEdit,
    handleSave,
    handleCancel,
    handleReactivate,
    columns,
    data,
    allOrders,
    visibleCols,
    columnVisibility,
    table,
    filters,
    setFilters,
    pageCount,
    tableWrapRef,
    editing,
    editOpen,
    setEditing,
    setEditOpen,
  }
}

export function OrdersTable() {
  const {
    query,
    setQuery,
    searchValue,
    handleQueryChange,
    handleBeforeQueryChange,
    sorting,
    handleCopy,
    handleEdit,
    handleSave,
    handleCancel,
    handleReactivate,
    columns,
    data,
    allOrders,
    visibleCols,
    columnVisibility,
    table,
    setFilters,
    pageCount,
    tableWrapRef,
    editing,
    editOpen,
    setEditing,
    setEditOpen,
  } = useOrdersTableCore()

  const filteredCount = table.getFilteredRowModel().rows.length
  const pageRows = table.getRowModel().rows.map((r) => r.original)

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <OrdersToolbar
        table={table}
        filteredRows={data}
        pageRows={pageRows}
        query={query}
        onQueryChange={handleQueryChange}
        onBeforeQueryChange={handleBeforeQueryChange}
      />

      <div ref={tableWrapRef} className="scroll-mt-16 overflow-x-auto">
        <Table variant="card" className="min-w-220">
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
              table.getRowModel().rows.map((row) => {
                // ثبت‌شده - awaiting acceptance, highlight the row yellow.
                const pending = row.original.stage === "ordered"
                return (
                  <TableRow
                    key={row.id}
                    className={pending ? "bg-yellow-500/1!" : undefined}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className={pending ? "bg-yellow-500/1!" : undefined}
                        style={
                          pending
                            ? {
                                backgroundColor:
                                  "color-mix(in srgb, var(--color-yellow-500) 1%, transparent)",
                              }
                            : undefined
                        }
                      >
                        <table.FlexRender cell={cell} />
                      </TableCell>
                    ))}
                  </TableRow>
                )
              })
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="p-0">
                  <Empty className="border-0 py-10">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <SearchXIcon size={16} />
                      </EmptyMedia>
                      <EmptyTitle>سفارشی یافت نشد.</EmptyTitle>
                      <EmptyDescription>
                        فیلترهای فعلی نتیجه‌ای ندارند - عبارت جستجو را تغییر
                        دهید یا فیلترها را پاک کنید.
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
                            stage: null,
                            carrier: null,
                            from: null,
                            to: null,
                            min: null,
                            max: null,
                            imin: null,
                            imax: null,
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
        totalCount={allOrders.length}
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

      <EditOrderDialog
        key={editing && editOpen ? `edit-${editing.id}` : "edit-closed"}
        order={editing}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSave={handleSave}
      />
    </div>
  )
}

function OrdersToolbar({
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
  filteredRows: Order[]
  pageRows: Order[]
  query: FilterQuery
  onQueryChange: (query: FilterQuery) => void
  onBeforeQueryChange: (query: FilterQuery) => boolean
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start">
      <Filters
        fields={ORDER_FILTER_FIELDS}
        query={query}
        onQueryChange={onQueryChange}
        onBeforeQueryChange={onBeforeQueryChange}
        labels={FA_FILTER_LABELS}
        operatorLabels={FA_FILTER_OPERATOR_LABELS}
        showClear
        className="w-full min-w-0 sm:flex-1"
      />
      <ButtonGroup className="w-full sm:w-auto">
        <ExportOrdersButton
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
