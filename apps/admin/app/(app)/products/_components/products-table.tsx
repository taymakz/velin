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
  Check as CheckIcon,
  LayoutGridIcon,
  MoreHorizontalIcon,
  Plus as PlusIcon,
  Table as TableIcon,
  X as XIcon,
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
import {
  Archive,
  Box,
  Calendar,
  Category,
  CloudUpload,
  Copy,
  Medal,
  SearchNormal,
  Shapes,
  Star,
  Status,
  Trash,
} from "reicon-react"

import { useScrollToTopOnPageChange } from "@workspace/ui/hooks/use-scroll-to-top-on-page-change"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import { DeleteConfirmDialog } from "@workspace/ui/components/delete-confirm-dialog"
import {
  ResponsiveMenu,
  ResponsiveMenuContent,
  ResponsiveMenuItem,
  ResponsiveMenuSeparator,
  ResponsiveMenuTrigger,
} from "@workspace/ui/components/responsive-menu"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@workspace/ui/components/hover-card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { Separator } from "@workspace/ui/components/separator"
import { Tip } from "@workspace/ui/components/tooltip"
import { toastManager } from "@workspace/ui/components/toast"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { formatDate, type DateRange } from "@workspace/ui/lib/persian-date"
import { toEnDigits, toFa, toFaNumber } from "@workspace/ui/lib/format"
import { Filters } from "@workspace/ui/components/filters/filters"
import { JalaliRangeEditor } from "@workspace/ui/components/filters/jalali-range-editor"
import { PriceEditor } from "@workspace/ui/components/filters/price-editor"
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
  discountPercent,
  isLowStock,
  isOutOfStock,
  PRODUCT_BRANDS,
  PRODUCT_CATEGORIES,
  PRODUCT_STATUSES,
  productClass,
  productGroupValues,
  productHasPriceRange,
  productHasVariants,
  productMinPrice,
  productOptionSummary,
  productStatusDotClass,
  productStatusLabels,
  productStock,
  type Product,
  type ProductStatus,
} from "../_data/products"
import {
  CLASS_FULFILMENT_LABELS,
  PRODUCT_CLASSES,
  PRODUCT_CLASS_IDS,
  type OptionTypeId,
  type OptionValue,
  type ProductClass,
  type ProductClassId,
} from "../_data/product-classes"
import {
  deleteProduct,
  duplicateProduct,
  toggleProductPublished,
  useEditableProductList,
} from "../_data/product-store"
import { queryStaleTimes } from "@/lib/query-config"
import { productsService } from "@/services/products.service"
import { FulfilmentIcons, SwatchStack, ValueChips } from "./option-visuals"
import { TablePaginationFooter } from "../../_components/table-pagination-footer"

const features = tableFeatures({
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSortingFeature,
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, datetime: sortFn_datetime },
})

type ProductsTableFeatures = typeof features

// Remembers the last picked view (table/grid) across visits; the URL param
// still wins for a specific shared view. Backed by localStorage via a tiny
// external store so the read is SSR-safe (no setState-in-effect).
const VIEW_STORAGE_KEY = "products.productsView"

type ViewMode = "table" | "grid"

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

const columnHelper = createColumnHelper<ProductsTableFeatures, Product>()

const columnLabels: Record<string, string> = {
  name: "محصول",
  category: "دسته‌بندی",
  brand: "برند",
  class: "کلاس",
  options: "گزینه‌ها",
  price: "قیمت",
  stock: "موجودی",
  sales: "فروش",
  createdAt: "تاریخ ثبت",
}

const HIDEABLE_COLUMNS = Object.keys(columnLabels)

const SORT_IDS = ["name", "price", "stock", "sales", "createdAt"] as const
type SortId = (typeof SORT_IDS)[number]

const productsFilters = {
  q: parseAsString,
  qneg: parseAsBoolean,
  status: parseAsArrayOf(
    parseAsStringEnum<ProductStatus>([...PRODUCT_STATUSES])
  ),
  category: parseAsArrayOf(parseAsString),
  brand: parseAsArrayOf(parseAsString),
  classId: parseAsArrayOf(parseAsString),
  pmin: parseAsInteger,
  pmax: parseAsInteger,
  smin: parseAsInteger,
  smax: parseAsInteger,
  from: parseAsIsoDate,
  to: parseAsIsoDate,
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(20),
  cols: parseAsArrayOf(parseAsString),
  sort: parseAsStringEnum<SortId>([...SORT_IDS]).withDefault("createdAt"),
  order: parseAsStringEnum(["asc", "desc"]).withDefault("desc"),
  view: parseAsStringEnum<ViewMode>(["table", "grid"]).withDefault("table"),
}

/** The filter state shape, whichever store happens to back it. */
type ProductsFilterValues = {
  q: string | null
  qneg: boolean | null
  status: ProductStatus[] | null
  category: string[] | null
  brand: string[] | null
  classId: string[] | null
  pmin: number | null
  pmax: number | null
  smin: number | null
  smax: number | null
  from: Date | null
  to: Date | null
  page: number
  limit: number
  cols: string[] | null
  sort: SortId
  order: "asc" | "desc"
  view: ViewMode
}

/** A partial update where every key may be `null` - the value nuqs takes to
    mean "drop the param", and locally "back to the default". */
type ProductsFilterPatch = {
  [K in keyof ProductsFilterValues]?: ProductsFilterValues[K] | null
}

const DEFAULT_FILTERS: ProductsFilterValues = {
  q: null,
  qneg: null,
  status: null,
  category: null,
  brand: null,
  classId: null,
  pmin: null,
  pmax: null,
  smin: null,
  smax: null,
  from: null,
  to: null,
  page: 1,
  limit: 20,
  cols: null,
  sort: "createdAt",
  order: "desc",
  view: "table",
}

/** Applies a partial patch the way nuqs does: `null` drops the param, which
    locally means "back to the parser default". */
function withLocalDefaults(
  prev: ProductsFilterValues,
  patch: ProductsFilterPatch
): ProductsFilterValues {
  const next = { ...prev }
  for (const key of Object.keys(patch) as (keyof ProductsFilterValues)[]) {
    const value = patch[key]
    Object.assign(next, {
      [key]: value === null ? DEFAULT_FILTERS[key] : value,
    })
  }
  return next
}

/**
 * Filter state for the products list, from whichever store fits where the list
 * is mounted: the URL on the products page (shareable, survives reloads) or
 * plain component state when the same list is embedded in a dialog - a picker
 * must never rewrite the page URL, and its filters have to die with the modal.
 *
 * Both stores take the same partial patches and treat `null` as "clear", so no
 * call site has to know which one is live.
 */
function useProductsFilters(
  backed: "url" | "local",
  initialView: ViewMode
): [ProductsFilterValues, (patch: ProductsFilterPatch) => void] {
  const [urlFilters, setUrlFilters] = useQueryStates(productsFilters)
  const [localFilters, setLocalFilters] = React.useState<ProductsFilterValues>(
    () => ({ ...DEFAULT_FILTERS, view: initialView })
  )

  const setFilters = React.useCallback(
    (patch: ProductsFilterPatch) => {
      if (backed === "local") {
        setLocalFilters((prev) => withLocalDefaults(prev, patch))
        return
      }
      void setUrlFilters(patch as Parameters<typeof setUrlFilters>[0])
    },
    [backed, setUrlFilters]
  )

  const filters: ProductsFilterValues =
    backed === "local" ? localFilters : urlFilters

  return [filters, setFilters]
}

type ProductListParams = {
  q: string | null
  qneg: boolean
  status: ProductStatus[] | null
  category: string[] | null
  brand: string[] | null
  classId: string[] | null
  pmin: number | null
  pmax: number | null
  smin: number | null
  smax: number | null
  from: Date | null
  to: Date | null
}

/** The URL slice of the filter state, as read by `useQueryStates`. */
type FilterUrlState = {
  q: string | null
  qneg: boolean | null
  status: ProductStatus[] | null
  category: string[] | null
  brand: string[] | null
  classId: string[] | null
  pmin: number | null
  pmax: number | null
  smin: number | null
  smax: number | null
  from: Date | null
  to: Date | null
}

const SINGLE_RULE_FIELDS = [
  "status",
  "category",
  "brand",
  "classId",
  "price",
  "stock",
  "created",
]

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

const STATUS_DOT_CLASS: Record<ProductStatus, string> = productStatusDotClass

const PRODUCT_FILTER_FIELDS: FilterField[] = [
  // The free-text «جستجو» rule deliberately lives OUT of this tree: the solo
  // search input beside the toolbar owns it, so a URL `q` (and its negation)
  // always round-trips to an input, never to a rule the bar would rebuild.
  {
    id: "status",
    label: "وضعیت",
    type: "select",
    options: PRODUCT_STATUSES.map((value) => ({
      value,
      label: productStatusLabels[value],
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
    options: PRODUCT_CATEGORIES.map((value) => ({ value, label: value })),
    searchable: false,
    icon: <Category size={16} />,
  },
  {
    id: "brand",
    label: "برند",
    type: "select",
    options: PRODUCT_BRANDS.map((value) => ({ value, label: value })),
    icon: <Medal size={16} />,
  },
  {
    id: "classId",
    label: "کلاس",
    type: "select",
    options: PRODUCT_CLASSES.map((productClass) => ({
      value: productClass.id,
      label: productClass.name,
      description: productClass.description,
    })),
    searchable: false,
    icon: <Shapes size={16} />,
  },
  {
    id: "price",
    label: "قیمت",
    type: "number",
    operators: [{ value: "between", label: "بین", arity: "range" }],
    defaultOperator: "between",
    editor: PriceEditor,
    renderValue: ({ values }) => {
      const min = numOrNull(values[0])
      const max = numOrNull(values[1])
      return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
          {min === null ? "۰" : toFaNumber(min)} تا{" "}
          {max === null ? "∞" : toFaNumber(max)}
          <TomanIcon className="size-3.5 text-muted-foreground" />
        </span>
      )
    },
    icon: <TomanIcon className="size-4" />,
  },
  {
    id: "stock",
    label: "موجودی",
    type: "number",
    operators: [{ value: "between", label: "بین", arity: "range" }],
    defaultOperator: "between",
    renderValue: ({ values }) => {
      const min = numOrNull(values[0])
      const max = numOrNull(values[1])
      return (
        <span className="whitespace-nowrap tabular-nums">
          {min === null ? "۰" : toFaNumber(min)} تا{" "}
          {max === null ? "∞" : toFaNumber(max)} عدد
        </span>
      )
    },
    icon: <Box size={16} />,
  },
  {
    id: "created",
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

function queryToParams(query: FilterQuery): ProductListParams {
  const params: ProductListParams = {
    q: null,
    qneg: false,
    status: null,
    category: null,
    brand: null,
    classId: null,
    pmin: null,
    pmax: null,
    smin: null,
    smax: null,
    from: null,
    to: null,
  }
  const statusSet = new Set<ProductStatus>()
  const categorySet = new Set<string>()
  const brandSet = new Set<string>()
  const classSet = new Set<string>()
  for (const condition of flattenFilterConditions(query)) {
    // The solo search input owns `q` and a stale tree rule for it has nowhere
    // to land - skip it, and never let it reach the comparison below.
    if (condition.field === "q") continue
    const negated =
      condition.operator === "is_none_of" ||
      condition.operator === "is_not" ||
      condition.negated
    if (condition.field === "status") {
      const picked = condition.values.filter(
        (v): v is ProductStatus =>
          typeof v === "string" && PRODUCT_STATUSES.includes(v as ProductStatus)
      )
      const pickedSet = new Set(picked)
      const list = negated
        ? PRODUCT_STATUSES.filter((s) => !pickedSet.has(s))
        : picked
      for (const s of list) statusSet.add(s)
    } else if (condition.field === "category") {
      const picked = condition.values.filter(
        (v): v is string => typeof v === "string" && v.trim() !== ""
      )
      const pickedSet = new Set(picked)
      const list = negated
        ? [...PRODUCT_CATEGORIES].filter((c) => !pickedSet.has(c))
        : picked
      for (const c of list) categorySet.add(c)
    } else if (condition.field === "brand") {
      const picked = condition.values.filter(
        (v): v is string => typeof v === "string" && v.trim() !== ""
      )
      const pickedSet = new Set(picked)
      const list = negated
        ? [...PRODUCT_BRANDS].filter((b) => !pickedSet.has(b))
        : picked
      for (const b of list) brandSet.add(b)
    } else if (condition.field === "classId") {
      const picked = condition.values.filter(
        (v): v is ProductClassId =>
          typeof v === "string" &&
          PRODUCT_CLASS_IDS.includes(v as ProductClassId)
      )
      const pickedSet = new Set(picked)
      const list = negated
        ? PRODUCT_CLASS_IDS.filter((c) => !pickedSet.has(c))
        : picked
      for (const c of list) classSet.add(c)
    } else if (condition.field === "price") {
      params.pmin = numOrNull(condition.values[0])
      params.pmax = numOrNull(condition.values[1])
    } else if (condition.field === "stock") {
      params.smin = numOrNull(condition.values[0])
      params.smax = numOrNull(condition.values[1])
    } else if (condition.field === "created") {
      params.from = toDateValue(condition.values[0])
      params.to = toDateValue(condition.values[1])
    }
  }
  if (statusSet.size > 0) params.status = [...statusSet]
  if (categorySet.size > 0) params.category = [...categorySet]
  if (brandSet.size > 0) params.brand = [...brandSet]
  if (classSet.size > 0) params.classId = [...classSet]
  return params
}

function paramsToQuery(params: ProductListParams): FilterQuery {
  const rules: FilterNode[] = []
  // No «q» rule: the solo search input owns the URL `q` param and the bar
  // owns everything else, so the two never fight over one field.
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
  if (params.brand && params.brand.length > 0) {
    rules.push(
      createFilterRule({
        id: "rule-brand",
        path: ["brand"],
        operator: "is_any_of",
        value: [...params.brand],
      })
    )
  }
  if (params.classId && params.classId.length > 0) {
    rules.push(
      createFilterRule({
        id: "rule-class",
        path: ["classId"],
        operator: "is_any_of",
        value: [...params.classId],
      })
    )
  }
  if (params.pmin !== null || params.pmax !== null) {
    rules.push(
      createFilterRule({
        id: "rule-price",
        path: ["price"],
        operator: "between",
        value: [params.pmin, params.pmax],
      })
    )
  }
  if (params.smin !== null || params.smax !== null) {
    rules.push(
      createFilterRule({
        id: "rule-stock",
        path: ["stock"],
        operator: "between",
        value: [params.smin, params.smax],
      })
    )
  }
  if (params.from || params.to) {
    rules.push(
      createFilterRule({
        id: "rule-created",
        path: ["created"],
        operator: "between",
        value: [params.from, params.to],
      })
    )
  }
  return createFilterQuery(rules)
}

/** The params the filter *tree* owns: the solo search's `q`/`qneg` are held
    outside it, so they must be blanked before any tree/URL comparison. */
function treeParams(params: ProductListParams): ProductListParams {
  return { ...params, q: null, qneg: false }
}

function paramsKey(params: ProductListParams): string {
  return JSON.stringify({
    ...params,
    from: params.from?.toISOString() ?? null,
    to: params.to?.toISOString() ?? null,
  })
}

/** The URL params the query tree maps onto, read back out of `nuqs` state. */
function urlParams(filters: FilterUrlState): ProductListParams {
  return {
    q: filters.q,
    qneg: filters.qneg ?? false,
    status: filters.status,
    category: filters.category,
    brand: filters.brand,
    classId: filters.classId,
    pmin: filters.pmin,
    pmax: filters.pmax,
    smin: filters.smin,
    smax: filters.smax,
    from: filters.from,
    to: filters.to,
  }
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
const searchable = (p: Product) =>
  `${p.id} ${p.name} ${p.sku} ${p.slug} ${p.brand} ${p.category}`.toLowerCase()

/** Status as a bare circle - no visible label, the meaning lives in the
    tooltip and the accessible name. */
function StatusDot({
  status,
  ring = false,
}: {
  status: ProductStatus
  /** Adds a ring so the dot still reads over a product image (grid cards). */
  ring?: boolean
}) {
  return (
    <Tip label={productStatusLabels[status]}>
      <span
        role="img"
        aria-label={productStatusLabels[status]}
        className={cn(
          "inline-block size-2 shrink-0 cursor-default rounded-full",
          STATUS_DOT_CLASS[status],
          ring && "ring-background-1 ring-2"
        )}
      />
    </Tip>
  )
}

function ProductThumb({
  product,
  className,
}: {
  product: Product
  className?: string
}) {
  return (
    <img
      src={product.image}
      alt=""
      loading="lazy"
      className={cn(
        "size-11 shrink-0 rounded-lg border border-border object-cover",
        className
      )}
    />
  )
}

function PriceCell({ product }: { product: Product }) {
  const off = discountPercent(product)
  const from = productHasPriceRange(product)
  return (
    <div className="flex flex-col gap-0.5">
      <span className="inline-flex items-center gap-1 font-medium tabular-nums">
        {from && (
          <span className="font-normal text-muted-foreground opacity-70">
            از
          </span>
        )}
        {toFaNumber(productMinPrice(product))}
        <TomanIcon className="size-3.5 text-muted-foreground" />
      </span>
      {off !== null && (
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums opacity-70">
          {/* The struck-through pure price is a number only - no Toman icon. */}
          <span className="line-through">{toFaNumber(product.price)}</span>
          <Badge variant="warning">{toFa(off)}٪ تخفیف</Badge>
        </span>
      )}
    </div>
  )
}

function StockCell({ product }: { product: Product }) {
  if (!product.trackStock) {
    return <Badge variant="outline">نامحدود</Badge>
  }
  if (isOutOfStock(product)) {
    // Out of stock reads as a state, not as «۰» units.
    return <Badge variant="destructive">ناموجود</Badge>
  }
  return (
    <span className="inline-flex items-center gap-2">
      <span className="tabular-nums">{toFaNumber(productStock(product))}</span>
      {isLowStock(product) ? <Badge variant="warning">موجودی کم</Badge> : null}
    </span>
  )
}

/** Every value of one option group in full - colour swatches with their Persian
    labels, text chips for anything else. Used by the «گزینه‌ها» tooltip, which
    is the only place a full value list is shown. */
function OptionValuesList({
  type,
  values,
}: {
  type: OptionTypeId
  values: OptionValue[]
}) {
  if (type === "color") {
    return (
      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        {values.map((value) => (
          <span key={value.id} className="inline-flex items-center gap-1">
            <span
              aria-hidden="true"
              className="size-3 shrink-0 rounded-full border border-border"
              style={{ backgroundColor: value.swatch }}
            />
            <span className="text-xs text-muted-foreground">{value.label}</span>
          </span>
        ))}
      </span>
    )
  }
  return (
    <span className="flex flex-wrap gap-1">
      {values.map((value) => (
        <span
          key={value.id}
          className="inline-flex h-5 items-center rounded-full border border-border px-1.5 text-[10px] font-medium text-muted-foreground"
        >
          {value.label}
        </span>
      ))}
    </span>
  )
}

/** Hover-card body of one class: fulfilment badge, description and which axes
    the class varies on. The values themselves are deliberately left to the
    «گزینه‌ها» tooltip - the card only names the axes. */
function ClassDetail({ cls }: { cls: ProductClass }) {
  const groups = cls.optionGroups
  return (
    <div className="flex flex-col gap-3 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{cls.name}</span>
        <Badge variant="outline">
          {CLASS_FULFILMENT_LABELS[cls.fulfilment]}
        </Badge>
      </div>
      <p className="text-xs leading-5 text-muted-foreground opacity-80">
        {cls.description}
      </p>
      <Separator />
      {groups.length === 0 ? (
        <span className="text-xs text-muted-foreground opacity-70">
          این کلاس تنوع ندارد.
        </span>
      ) : (
        <div className="flex flex-col gap-2">
          <span className="flex flex-wrap gap-1">
            {groups.map((group) => (
              <Badge key={group.id} variant="outline">
                {group.label}
              </Badge>
            ))}
          </span>
          {groups.length > 1 && (
            <span className="text-xs text-muted-foreground opacity-70">
              ترکیب {groups.map((group) => group.label).join(" + ")}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

/** Class badge whose hover card spells the class out. The trigger stays compact
    - the fulfilment icon is drawn inside the badge - and the fulfilment label
    only appears inside the card, so it is never duplicated in the row. */
function ClassCell({ product }: { product: Product }) {
  const cls = productClass(product)
  if (!cls) return <span className="text-sm">{product.classId}</span>
  const fulfilmentLabel = CLASS_FULFILMENT_LABELS[cls.fulfilment]
  return (
    <HoverCard>
      <HoverCardTrigger
        render={
          <span className="inline-flex w-fit cursor-default items-center" />
        }
      >
        <Badge variant="secondary">
          <FulfilmentIcons fulfilment={cls.fulfilment} />
          {cls.name}
        </Badge>
        {/* The fulfilment label is never shown next to the badge - screen
            readers get it here, sighted users get it in the hover card. */}
        <span className="sr-only">{fulfilmentLabel}</span>
      </HoverCardTrigger>
      <HoverCardContent align="start" className="w-72 p-0">
        <ClassDetail cls={cls} />
      </HoverCardContent>
    </HoverCard>
  )
}

/** Variant options of a product: swatch stack for colors, pills for the rest.
    The cell truncates to three values per group; the tooltip lists every group
    and every value of the product in full. */
function OptionsCell({ product }: { product: Product }) {
  const cls = productClass(product)
  if (!cls || !productHasVariants(product)) {
    return (
      <span className="text-xs text-muted-foreground opacity-70">
        بدون تنوع
      </span>
    )
  }
  const groups = cls.optionGroups
    .map((group) => ({ group, values: productGroupValues(product, group) }))
    .filter((entry) => entry.values.length > 0)
  return (
    <Tip
      align="start"
      contentClassName="max-w-72 flex-col items-start gap-2"
      label={groups.map(({ group, values }) => (
        <span key={group.id} className="flex flex-col gap-1">
          <span className="font-medium">{group.label}</span>
          <OptionValuesList type={group.type} values={values} />
        </span>
      ))}
    >
      <span className="flex w-fit cursor-default flex-col gap-1">
        <span className="flex flex-wrap items-center gap-1.5">
          {groups.map(({ group, values }) =>
            group.type === "color" ? (
              <SwatchStack key={group.id} values={values} />
            ) : (
              <ValueChips key={group.id} values={values} />
            )
          )}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums opacity-70">
          {productOptionSummary(product)}
        </span>
      </span>
    </Tip>
  )
}

function RatingCell({
  product,
  className,
}: {
  product: Product
  className?: string
}) {
  return (
    <span
      className={cn("inline-flex items-center gap-1 tabular-nums", className)}
    >
      <Star size={14} className="text-amber-500" />
      {toFa(product.rating.toFixed(1))}
    </span>
  )
}

function ActionsCell({
  product,
  onCopy,
  onDuplicate,
  onToggleStatus,
  onDelete,
}: {
  product: Product
  onCopy: (product: Product) => void
  onDuplicate: (product: Product) => void
  onToggleStatus: (product: Product) => void
  onDelete: (product: Product) => void
}) {
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const published = product.status === "published"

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
          <ResponsiveMenuItem onClick={() => onCopy(product)}>
            <Copy size={16} />
            کپی شناسه کالا (SKU)
          </ResponsiveMenuItem>
          <ResponsiveMenuItem onClick={() => onDuplicate(product)}>
            <Box size={16} />
            کپی محصول
          </ResponsiveMenuItem>
          <ResponsiveMenuItem onClick={() => onToggleStatus(product)}>
            {published ? <Archive size={16} /> : <CloudUpload size={16} />}
            {published ? "بایگانی محصول" : "انتشار محصول"}
          </ResponsiveMenuItem>
          <ResponsiveMenuSeparator />
          <ResponsiveMenuItem
            variant="destructive"
            onClick={() => setConfirmOpen(true)}
          >
            <Trash size={16} />
            حذف محصول
          </ResponsiveMenuItem>
        </ResponsiveMenuContent>
      </ResponsiveMenu>
      <DeleteConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`حذف «${product.name}»؟`}
        description={
          "این محصول از فهرست حذف می‌شود؛ امکان بازگردانی از سطل زباله وجود ندارد."
        }
        confirmLabel="حذف محصول"
        onConfirm={() => onDelete(product)}
      />
    </>
  )
}

/** What a host needs to run this table as a picker. */
export type ProductsTableSelection = {
  /** Ids currently picked. */
  selectedIds: Set<string>
  /** Toggle one product in or out of the pick. */
  onToggle: (product: Product) => void
  /** Never offered - e.g. the product being edited. */
  excludeIds?: string[]
}

/** Add/remove control that replaces the row actions while picking. */
function SelectionToggle({
  product,
  selected,
  onToggle,
}: {
  product: Product
  selected: boolean
  onToggle: (product: Product) => void
}) {
  return (
    <Tip label={selected ? "حذف از انتخاب" : "افزودن به انتخاب"}>
      <Button
        type="button"
        variant={selected ? "secondary" : "outline"}
        size="icon"
        aria-pressed={selected}
        aria-label={selected ? `حذف ${product.name}` : `افزودن ${product.name}`}
        onClick={() => onToggle(product)}
        className={cn("size-8", selected && "text-primary")}
      >
        {selected ? (
          <CheckIcon className="size-4" />
        ) : (
          <PlusIcon className="size-4" />
        )}
      </Button>
    </Tip>
  )
}

function makeColumns(deps: {
  query: string
  onCopy: (product: Product) => void
  onDuplicate: (product: Product) => void
  onToggleStatus: (product: Product) => void
  onDelete: (product: Product) => void
  /** Turns the row into a picker row (no links, no destructive menu). */
  selection?: ProductsTableSelection
}) {
  const { query, selection } = deps
  return columnHelper.columns([
    columnHelper.accessor("name", {
      id: "name",
      header: ({ column }) => (
        <Button
          trailingIcon={ArrowUpDownIcon}
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          محصول
        </Button>
      ),
      sortFn: "alphanumeric",
      cell: ({ row }) => {
        const p = row.original
        const picked = selection?.selectedIds.has(p.id) ?? false
        return (
          <div className="flex items-center gap-2.5">
            <ProductThumb
              product={p}
              className={cn(picked && "ring-2 ring-primary")}
            />
            <div className="flex min-w-0 flex-col">
              <span className="flex items-center gap-1.5">
                {/* Status as a bare circle in front of the title. */}
                <StatusDot status={p.status} />
                {selection ? (
                  // A picker row: the title is the toggle, never a link out of
                  // the dialog. It stays a real button, so keyboard users have
                  // the same single-press action as a pointer click.
                  <button
                    type="button"
                    aria-pressed={picked}
                    onClick={() => selection.onToggle(p)}
                    className="line-clamp-1 w-fit max-w-64 text-start text-sm font-medium underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <Highlight text={p.name} query={query} />
                  </button>
                ) : (
                  <Link
                    href={`/products/${p.id}`}
                    prefetch={false}
                    className="line-clamp-1 w-fit max-w-64 text-sm font-medium underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <Highlight text={p.name} query={query} />
                  </Link>
                )}
              </span>
              <span
                dir="ltr"
                className="text-right font-mono text-xs text-muted-foreground"
              >
                {p.sku}
              </span>
              {/* Rating rides under the SKU line - there is no own column. */}
              <RatingCell product={p} className="text-xs" />
            </div>
          </div>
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
    columnHelper.display({
      id: "brand",
      header: "برند",
      enableSorting: false,
      cell: ({ row }) => <span className="text-sm">{row.original.brand}</span>,
    }),
    columnHelper.display({
      id: "class",
      header: "کلاس",
      enableSorting: false,
      cell: ({ row }) => <ClassCell product={row.original} />,
    }),
    columnHelper.display({
      id: "options",
      header: "گزینه‌ها",
      enableSorting: false,
      cell: ({ row }) => <OptionsCell product={row.original} />,
    }),
    columnHelper.accessor("price", {
      id: "price",
      header: ({ column }) => (
        <Button
          trailingIcon={ArrowUpDownIcon}
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          قیمت
        </Button>
      ),
      cell: ({ row }) => <PriceCell product={row.original} />,
    }),
    columnHelper.accessor("stock", {
      id: "stock",
      header: ({ column }) => (
        <Button
          trailingIcon={ArrowUpDownIcon}
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          موجودی
        </Button>
      ),
      cell: ({ row }) => <StockCell product={row.original} />,
    }),
    columnHelper.accessor("sales", {
      id: "sales",
      header: ({ column }) => (
        <Button
          trailingIcon={ArrowUpDownIcon}
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          فروش
        </Button>
      ),
      cell: ({ row }) => (
        <span className="tabular-nums">{toFaNumber(row.original.sales)}</span>
      ),
    }),
    columnHelper.accessor("createdAt", {
      id: "createdAt",
      header: ({ column }) => (
        <Button
          trailingIcon={ArrowUpDownIcon}
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          تاریخ ثبت
        </Button>
      ),
      sortFn: "datetime",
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
        const product = row.original
        if (selection) {
          return (
            <SelectionToggle
              product={product}
              selected={selection.selectedIds.has(product.id)}
              onToggle={selection.onToggle}
            />
          )
        }
        return (
          <ActionsCell
            product={product}
            onCopy={deps.onCopy}
            onDuplicate={deps.onDuplicate}
            onToggleStatus={deps.onToggleStatus}
            onDelete={deps.onDelete}
          />
        )
      },
    }),
  ])
}

// Grid card for the alternate view - media, brand/category eyebrow, class
// hover-card badge, a compact options row and the price/stock footer. As a
// picker card the whole tile is the toggle and the destructive menu is gone.
/** `memo`, because a grid page is twenty of these: toggling one pick has to
    repaint that card, not the other nineteen. That only holds if the picker
    hands over a per-card `selected` flag and one stable `onToggle`, never the
    whole selection object. */
const ProductCard = React.memo(function ProductCard({
  product,
  onCopy,
  onDuplicate,
  onToggleStatus,
  onDelete,
  selected,
  onToggle,
}: {
  product: Product
  onCopy: (product: Product) => void
  onDuplicate: (product: Product) => void
  onToggleStatus: (product: Product) => void
  onDelete: (product: Product) => void
  /** Picker mode (with `onToggle`): the whole card is the toggle. */
  selected?: boolean
  onToggle?: (product: Product) => void
}) {
  const picker = onToggle !== undefined
  const picked = selected ?? false
  const cls = productClass(product)
  const groups = productHasVariants(product)
    ? (cls?.optionGroups
        .map((group) => ({ group, values: productGroupValues(product, group) }))
        .filter((entry) => entry.values.length > 0) ?? [])
    : []

  const card = (
    <>
      <div className="relative">
        <img
          src={product.image}
          alt=""
          loading="lazy"
          className="aspect-square w-full object-cover"
        />
        <div className="absolute inset-s-2 top-2">
          <StatusDot status={product.status} ring />
        </div>
        <div className="absolute inset-e-2 top-2">
          {onToggle ? (
            <span
              className={cn(
                "grid size-7 place-items-center rounded-full border backdrop-blur",
                picked
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background-1/80 border-border text-muted-foreground"
              )}
            >
              {picked ? (
                <CheckIcon className="size-4" />
              ) : (
                <PlusIcon className="size-4" />
              )}
            </span>
          ) : (
            <ActionsCell
              product={product}
              onCopy={onCopy}
              onDuplicate={onDuplicate}
              onToggleStatus={onToggleStatus}
              onDelete={onDelete}
            />
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="truncate">{product.brand}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{product.category}</span>
        </div>
        {picker ? (
          <span className="line-clamp-2 w-fit text-start text-sm leading-6 font-medium">
            {product.name}
          </span>
        ) : (
          <Link
            href={`/products/${product.id}`}
            prefetch={false}
            className="line-clamp-2 w-fit text-sm leading-6 font-medium underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {product.name}
          </Link>
        )}
        <ClassCell product={product} />
        {/* One compact row: colours as an overlapping swatch stack, every other
            group as value pills - no labels, counts or panel chrome. */}
        {groups.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {groups.map(({ group, values }) =>
              group.type === "color" ? (
                <SwatchStack key={group.id} values={values} />
              ) : (
                <ValueChips key={group.id} values={values} />
              )
            )}
          </div>
        )}
        <div className="mt-auto flex items-center justify-between gap-2 border-t pt-2.5">
          <PriceCell product={product} />
          <span className="flex shrink-0 items-center gap-3">
            <StockCell product={product} />
          </span>
        </div>
      </div>
    </>
  )

  if (onToggle) {
    return (
      <button
        type="button"
        aria-pressed={picked}
        aria-label={picked ? `حذف ${product.name}` : `افزودن ${product.name}`}
        onClick={() => onToggle(product)}
        className={cn(
          "flex flex-col overflow-hidden rounded-xl border bg-card text-start transition-shadow outline-none hover:shadow-sm focus-visible:ring-3 focus-visible:ring-ring/50",
          picked && "border-primary ring-2 ring-primary/40"
        )}
      >
        {card}
      </button>
    )
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-sm">
      {card}
    </div>
  )
})

/** Filter/sort/view/selection wiring for ProductsTable, in a custom hook:
    keeps the component itself down to composition + JSX. */
function useProductsTableCore({
  embedded = false,
  selection,
  initialView = "table",
}: {
  /** Local filter state and no stored view pref - for a dialog host. */
  embedded?: boolean
  /** Present = picker mode: rows toggle, and the excluded ids stay out. */
  selection?: ProductsTableSelection
  initialView?: ViewMode
} = {}) {
  // On the products page every filter, sort, page size, current page and the
  // view mode live in the URL so views are shareable and survive reloads;
  // inside a dialog they are local state instead.
  const [filters, setFilters] = useProductsFilters(
    embedded ? "local" : "url",
    initialView
  )

  const excludedKey = (selection?.excludeIds ?? []).join("\u0000")

  // The list loads through the mock API; with useSuspenseQuery the (app)
  // layout boundary stays pending until it lands (the previous page keeps
  // painting during navigations). Local edits (patches, duplicates,
  // deletions via the localStorage-backed store) keep overlaying the fetched
  // catalog so the list stays in step with the detail pages.
  useSuspenseQuery({
    queryKey: ["products", "list"],
    queryFn: () => productsService.list(),
    staleTime: queryStaleTimes.frequent,
  })
  const allProducts = useEditableProductList()

  // The solo search input: a visible local draft with debounced commits to
  // the URL `q` param. The draft itself lives inside the input (see
  // `ProductSearchInput`), so a keystroke repaints that one field - not the
  // twenty cards or the page of rows behind it.
  const searchValue = filters.q ?? ""
  const handleSearchChange = React.useCallback(
    (next: string) => {
      setFilters({ q: next.trim() || null, page: null })
    },
    [setFilters]
  )
  const dateRange: DateRange | undefined = React.useMemo(
    () =>
      filters.from
        ? { from: filters.from, to: filters.to ?? undefined }
        : undefined,
    [filters.from, filters.to]
  )

  const currentParams = urlParams(filters)

  const [query, setQuery] = React.useState<FilterQuery>(() =>
    paramsToQuery(currentParams)
  )
  const handleQueryChange = React.useCallback(
    (next: FilterQuery) => {
      setQuery(next)
      const params = queryToParams(next)
      // The URL `q` lives outside the tree now - a bar commit must keep it.
      setFilters({ ...params, q: filters.q, qneg: filters.qneg, page: null })
    },
    [setFilters, filters.q, filters.qneg]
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
  // Keep the builder in step with the URL: back/forward and a shared link both
  // replace the query tree without going through `handleQueryChange`.
  if (
    paramsKey(queryToParams(query)) !== paramsKey(treeParams(currentParams))
  ) {
    setQuery(paramsToQuery(currentParams))
  }

  const sorting = React.useMemo(
    () => [{ id: filters.sort, desc: filters.order === "desc" }],
    [filters.sort, filters.order]
  )

  const handleCopy = React.useCallback(async (product: Product) => {
    const ok = await copyText(product.sku)
    if (ok) {
      toastManager.add({ title: "شناسه کالا کپی شد", type: "success" })
    } else {
      toastManager.add({
        title: "کپی ناموفق بود",
        description: product.sku,
        type: "error",
      })
    }
  }, [])

  const handleDuplicate = React.useCallback((product: Product) => {
    const copy = duplicateProduct(product.id)
    toastManager.add({
      title: copy ? `«${product.name}» کپی شد` : "کپی محصول ناموفق بود",
      description: copy
        ? `پیش‌نویس جدید با شناسه ${copy.sku} ساخته شد.`
        : undefined,
      type: copy ? "success" : "error",
    })
  }, [])

  const handleToggleStatus = React.useCallback((product: Product) => {
    toggleProductPublished(product.id)
    toastManager.add({
      title:
        product.status === "published"
          ? `«${product.name}» بایگانی شد`
          : `«${product.name}» منتشر شد`,
      type: "success",
    })
  }, [])

  const handleDelete = React.useCallback((product: Product) => {
    deleteProduct(product.id)
    toastManager.add({
      title: `محصول «${product.name}» حذف شد`,
      type: "success",
    })
  }, [])

  const columns = React.useMemo(
    () =>
      makeColumns({
        query: searchValue,
        onCopy: handleCopy,
        onDuplicate: handleDuplicate,
        onToggleStatus: handleToggleStatus,
        onDelete: handleDelete,
        selection,
      }),
    [
      searchValue,
      handleCopy,
      handleDuplicate,
      handleToggleStatus,
      handleDelete,
      selection,
    ]
  )

  // All pre-filtering happens in a single pass before the table sees the
  // data - the table only handles sort/paginate/select/visibility.
  const data = React.useMemo(() => {
    const q = toEnDigits(searchValue.trim().toLowerCase())
    const exclude = filters.qneg ?? false
    const from = dateRange?.from ? new Date(dateRange.from) : null
    if (from) from.setHours(0, 0, 0, 0)
    const to = dateRange?.from ? new Date(dateRange.to ?? dateRange.from) : null
    if (to) to.setHours(23, 59, 59, 999)
    const statusSet = new Set(filters.status ?? [])
    const categorySet = new Set(filters.category ?? [])
    const brandSet = new Set(filters.brand ?? [])
    const classSet = new Set(filters.classId ?? [])

    // Excluded ids compare by VALUE through `excludedKey`: a fresh selection
    // object from the parent must not refilter the whole catalog on every
    // render, so the set is rebuilt from the key instead of the prop.
    const excluded = new Set(excludedKey ? excludedKey.split("\u0000") : [])
    const rows: Product[] = []
    for (const p of allProducts) {
      if (excluded.has(p.id)) continue
      if (q) {
        const hit = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(
          searchable(p)
        )
        if (exclude ? hit : !hit) continue
      }
      if (statusSet.size > 0 && !statusSet.has(p.status)) continue
      if (categorySet.size > 0 && !categorySet.has(p.category)) continue
      if (brandSet.size > 0 && !brandSet.has(p.brand)) continue
      if (classSet.size > 0 && !classSet.has(p.classId)) continue
      if (filters.pmin !== null && p.price < filters.pmin) continue
      if (filters.pmax !== null && p.price > filters.pmax) continue
      if (filters.smin !== null && p.stock < filters.smin) continue
      if (filters.smax !== null && p.stock > filters.smax) continue
      if (from && p.createdAt.getTime() < from.getTime()) continue
      if (to && p.createdAt > to) continue
      rows.push(p)
    }
    return rows
  }, [
    searchValue,
    filters.qneg,
    filters.status,
    filters.category,
    filters.brand,
    filters.classId,
    filters.pmin,
    filters.pmax,
    filters.smin,
    filters.smax,
    dateRange,
    allProducts,
    excludedKey,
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
    getRowId: (row) => row.id,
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
    handleSearchChange,
    handleQueryChange,
    handleBeforeQueryChange,
    handleCopy,
    handleDuplicate,
    handleToggleStatus,
    handleDelete,
    columns,
    data,
    table,
    filters,
    setFilters,
    pageCount,
    viewWrapRef,
    totalCount: allProducts.length,
  }
}

/**
 * The products list. On the products page it owns the URL-backed filters, the
 * sort/visibility state and the row actions; given a `selection` it becomes a
 * picker - no links, no destructive menu, and its filters live in component
 * state so a dialog host never rewrites the page URL.
 */
type ProductsGridProps = {
  embedded: boolean
  pageRows: Product[]
  selection?: ProductsTableSelection
  emptyState: React.ReactNode
  onCopy: (product: Product) => void
  onDuplicate: (product: Product) => void
  onToggleStatus: (product: Product) => void
  onDelete: (product: Product) => void
}

/** The grid view: the cards of the current page, or the shared empty state
    when it has no rows. */
function ProductsGrid({
  embedded,
  pageRows,
  selection,
  emptyState,
  onCopy,
  onDuplicate,
  onToggleStatus,
  onDelete,
}: ProductsGridProps) {
  const gridClassName = cn(
    "grid gap-4 sm:grid-cols-2",
    embedded
      ? "lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6"
      : "xl:grid-cols-3 2xl:grid-cols-4"
  )
  return pageRows.length ? (
    <div className={gridClassName}>
      {pageRows.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          selected={selection?.selectedIds.has(product.id)}
          onToggle={selection?.onToggle}
          onCopy={onCopy}
          onDuplicate={onDuplicate}
          onToggleStatus={onToggleStatus}
          onDelete={onDelete}
        />
      ))}
    </div>
  ) : (
    emptyState
  )
}

/** The table surface: the real table shell with the shared empty state. */
function ProductsTableSurface({
  table,
  columns,
  emptyState,
  onRowClick,
}: {
  table: ReturnType<typeof useProductsTableCore>["table"]
  columns: ReturnType<typeof useProductsTableCore>["columns"]
  emptyState: React.ReactNode
  onRowClick?: (product: Product) => void
}) {
  return (
    <TableShell
      table={table}
      emptyState={emptyState}
      emptyColSpan={columns.length}
      onRowClick={onRowClick}
    />
  )
}

/** Pagination footer with the count labels. */
function ProductsPagination({
  filteredCount,
  totalCount,
  table,
  pageCount,
  setFilters,
}: {
  filteredCount: number
  totalCount: number
  table: ReturnType<typeof useProductsTableCore>["table"]
  pageCount: number
  setFilters: ReturnType<typeof useProductsTableCore>["setFilters"]
}) {
  return (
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
      countLabel="محصول"
    />
  )
}

export function ProductsTable({
  embedded = false,
  selection,
  initialView,
}: {
  /** Hosted inside a dialog: local filters, no stored view preference. */
  embedded?: boolean
  /** Present = picker mode. */
  selection?: ProductsTableSelection
  initialView?: ViewMode
} = {}) {
  const {
    query,
    setQuery,
    searchValue,
    handleSearchChange,
    handleQueryChange,
    handleBeforeQueryChange,
    handleCopy,
    handleDuplicate,
    handleToggleStatus,
    handleDelete,
    columns,
    table,
    filters,
    setFilters,
    pageCount,
    viewWrapRef,
    totalCount,
  } = useProductsTableCore({
    embedded,
    selection,
    initialView,
  })

  // View: URL param wins, then the localStorage preference, then table. A
  // dialog host has no business reading or writing that preference.
  const viewPref = React.useSyncExternalStore(
    subscribeViewPref,
    getClientViewPref,
    () => null
  )
  const view = filters.view ?? (embedded ? null : viewPref) ?? "table"
  const changeView = React.useCallback(
    (next: ViewMode) => {
      // Keep the URL clean when the choice matches the default.
      setFilters({ view: next === "table" ? null : next, page: null })
      if (!embedded) writeViewPref(next)
    },
    [setFilters, embedded]
  )

  const clearFilters = React.useCallback(() => {
    setQuery(createFilterQuery([]))
    setFilters({
      // Clearing `q` also wipes the search draft via the render-phase reset.
      q: null,
      qneg: null,
      status: null,
      category: null,
      brand: null,
      classId: null,
      pmin: null,
      pmax: null,
      smin: null,
      smax: null,
      from: null,
      to: null,
      page: null,
    })
  }, [setQuery, setFilters])

  const filteredCount = table.getFilteredRowModel().rows.length
  const pageRows = table.getRowModel().rows.map((r) => r.original)

  const emptyState = (
    <FilteredEmptyState title="محصولی یافت نشد." onClear={clearFilters} />
  )

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <ProductsToolbar
        table={table}
        view={view}
        onViewChange={changeView}
        embedded={embedded}
        searchValue={searchValue}
        onSearchChange={handleSearchChange}
        query={query}
        onQueryChange={handleQueryChange}
        onBeforeQueryChange={handleBeforeQueryChange}
      />

      <div
        ref={viewWrapRef}
        className={cn("scroll-mt-16", view !== "grid" && "overflow-x-auto")}
      >
        {view === "grid" ? (
          <ProductsGrid
            embedded={embedded}
            pageRows={pageRows}
            selection={selection}
            emptyState={emptyState}
            onCopy={handleCopy}
            onDuplicate={handleDuplicate}
            onToggleStatus={handleToggleStatus}
            onDelete={handleDelete}
          />
        ) : (
          <ProductsTableSurface
            table={table}
            columns={columns}
            emptyState={emptyState}
            // Picker tables (related/upsell): the full row toggles, so a
            // tap anywhere adds - the title button stays for keyboard users.
            onRowClick={
              selection
                ? (product: Product) => selection.onToggle(product)
                : undefined
            }
          />
        )}
      </div>

      <ProductsPagination
        filteredCount={filteredCount}
        totalCount={totalCount}
        table={table}
        pageCount={pageCount}
        setFilters={setFilters}
      />
    </div>
  )
}

/**
 * The solo search box. It owns its own draft and debounces the commit, so typing
 * re-renders this input alone instead of the whole table - the old version kept
 * the draft in `ProductsTable`, which made every keystroke re-render all twenty
 * cards (or a page of table cells) and feel like a stall. Clearing commits at
 * once; an external value change (clear-all, back/forward, a shared link) still
 * wipes the draft.
 */
function ProductSearchInput({
  value,
  onCommit,
  embedded,
}: {
  /** The committed value (`q`). */
  value: string
  onCommit: (next: string) => void
  /** Dialog host: leading slot. */
  embedded: boolean
}) {
  const [draft, setDraft] = React.useState(value)
  const [seen, setSeen] = React.useState(value)
  /** The last value this input pushed up: a commit landing while the seller is
      still typing must keep the newer draft, while any other external change
      (clear-all, back/forward, a shared link) still wins. */
  const [pushed, setPushed] = React.useState(value)
  if (seen !== value) {
    setSeen(value)
    if (value !== pushed) {
      setPushed(value)
      setDraft(value)
    }
  }
  const timer = React.useRef<number | undefined>(undefined)
  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  const change = (next: string) => {
    window.clearTimeout(timer.current)
    if (next.trim() === "") {
      setDraft("")
      setPushed("")
      onCommit("")
      return
    }
    setDraft(next)
    timer.current = window.setTimeout(() => {
      setPushed(next.trim())
      onCommit(next.trim())
    }, 350)
  }

  return (
    <InputGroup
      size="default"
      className={
        embedded
          ? "min-w-0 flex-1 max-sm:order-1 max-sm:basis-full sm:max-w-md"
          : "min-w-0 flex-1 max-sm:order-1 max-sm:basis-full sm:max-w-xs"
      }
    >
      <InputGroupInput
        value={draft}
        onChange={(event) => change(event.target.value)}
        placeholder="جست‌وجو در نام، برند، SKU…"
        aria-label="جست‌وجو در محصولات"
      />
      <InputGroupAddon align="inline-start">
        <SearchNormal size={16} />
      </InputGroupAddon>
      {draft ? (
        <InputGroupAddon align="inline-end">
          <button
            type="button"
            aria-label="پاک کردن جست‌وجو"
            onClick={() => change("")}
            className="grid size-5 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <XIcon size={12} />
          </button>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  )
}

function ProductsToolbar({
  table,
  view,
  onViewChange,
  embedded,
  searchValue,
  onSearchChange,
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
  /** Dialog host: the search takes the leading slot. */
  embedded: boolean
  /** Committed search value. */
  searchValue: string
  onSearchChange: (next: string) => void
  query: FilterQuery
  onQueryChange: (query: FilterQuery) => void
  onBeforeQueryChange: (query: FilterQuery) => boolean
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <ProductSearchInput
          value={searchValue}
          onCommit={onSearchChange}
          embedded={embedded}
        />
        <Filters
          fields={PRODUCT_FILTER_FIELDS}
          query={query}
          onQueryChange={onQueryChange}
          onBeforeQueryChange={onBeforeQueryChange}
          labels={FA_FILTER_LABELS}
          operatorLabels={FA_FILTER_OPERATOR_LABELS}
          showClear
          className="min-w-0 flex-1 max-sm:order-3"
        />
        {/* Below sm the view/columns group takes its own full row so the
            search and filters keep whatever width they need. */}
        <ButtonGroup shape="pill" className="max-sm:order-2 max-sm:basis-full">
          <Tip label="نمایش کارت‌ها" side="bottom">
            <Button
              variant={view === "grid" ? "secondary" : "outline"}
              size="icon"
              className="border-input-border"
              aria-label="نمایش کارت‌ها"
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
      </div>
    </div>
  )
}
