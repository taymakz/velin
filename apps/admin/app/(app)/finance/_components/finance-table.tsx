"use client"

import * as React from "react"
import {
  parseAsArrayOf,
  parseAsBoolean,
  parseAsInteger,
  parseAsIsoDate,
  parseAsString,
  parseAsStringEnum,
  useQueryStates,
} from "nuqs"
import {
  columnVisibilityFeature,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_datetime,
  tableFeatures,
  useTable,
  type ColumnDef,
  type ColumnVisibilityState,
  type PaginationState,
} from "@tanstack/react-table"
import { Export2 } from "reicon-react"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  SearchXIcon,
  XIcon,
} from "lucide-react"
import { ArrowUpDownIcon } from "lucide-react"

import { UserCell } from "../../users/_components/user-cell"
import { BankLogo } from "@workspace/ui/components/bank-logo"
import { Button } from "@workspace/ui/components/button"
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@workspace/ui/components/button-group"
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
import { Filters } from "@workspace/ui/components/filters/filters"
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
import { Input } from "@workspace/ui/components/input"
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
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
import { useScrollToTopOnPageChange } from "@workspace/ui/hooks/use-scroll-to-top-on-page-change"
import { type UserStatus } from "../../users/_data/users"
import { type DateRange } from "@workspace/ui/lib/persian-date"
import { toEnDigits, toFa, toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"
import { FileJsonIcon, FileSpreadsheetIcon, FileTextIcon } from "lucide-react"

const financeTableFeatures = tableFeatures({
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSortingFeature,
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  // Both registered fns are used: alphanumeric for names, datetime
  // (auto-detected) for the createdAt Date column.
  sortFns: { alphanumeric: sortFn_alphanumeric, datetime: sortFn_datetime },
})

export type FinanceTableFeatures = typeof financeTableFeatures

import { financeToDateValue } from "../_data/finance-format"

export {
  financeNumberFormatter,
  financeToDateValue,
} from "../_data/finance-format"

function financeNumOrNull(value: unknown): number | null {
  return typeof value === "number" && !Number.isNaN(value) ? value : null
}

// Multi-pick chip face: one pick reads as its dot + word, several collapse
// to overlapping dots plus a count. Logical overlap margins so RTL stacks
// the correct way.
export function FinanceStackedDots({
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

export type AmountOperator = "between" | "gt" | "lt"

export type FinanceListParams = {
  q: string | null
  qneg: boolean
  status: string[] | null
  facet: string[] | null
  from: Date | null
  to: Date | null
  aop: AmountOperator | null
  min: number | null
  max: number | null
  page: number
  limit: number
  cols: string[] | null
  sort: string
  order: "asc" | "desc"
}

export type FinanceFacetDef = {
  /** URL + rule field id, e.g. "type" or "bank". */
  param: string
  values: string[]
}

function queryToParams(
  query: FilterQuery,
  ctx: {
    statusValues: string[]
    facet?: FinanceFacetDef
    dateFieldId: string
    amountFieldId: string
  }
): FinanceListParams {
  const statusSet = new Set<string>()
  const facetSet = new Set<string>()
  const params: FinanceListParams = {
    q: null,
    qneg: false,
    status: null,
    facet: null,
    from: null,
    to: null,
    aop: null,
    min: null,
    max: null,
    page: 1,
    limit: 20,
    cols: null,
    sort: "",
    order: "desc",
  }
  const isComplement = (
    operator: string | undefined,
    negated: boolean | undefined
  ) => operator === "is_none_of" || operator === "is_not" || negated === true
  const statusValueSet = new Set(ctx.statusValues)
  const facetValueSet = new Set(ctx.facet?.values ?? [])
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
        (v): v is string => typeof v === "string" && statusValueSet.has(v)
      )
      // Negative operators compile to the complement; an empty complement
      // (excluding everything) is indistinguishable from no constraint here.
      const pickedSet = new Set(picked)
      const list = isComplement(condition.operator, condition.negated)
        ? ctx.statusValues.filter((s) => !pickedSet.has(s))
        : picked
      for (const s of list) statusSet.add(s)
    } else if (ctx.facet && condition.field === ctx.facet.param) {
      const picked = condition.values.filter(
        (v): v is string => typeof v === "string" && facetValueSet.has(v)
      )
      const pickedSet = new Set(picked)
      const list = isComplement(condition.operator, condition.negated)
        ? ctx.facet!.values.filter((s) => !pickedSet.has(s))
        : picked
      for (const s of list) facetSet.add(s)
    } else if (condition.field === ctx.dateFieldId) {
      params.from = financeToDateValue(condition.values[0])
      params.to = financeToDateValue(condition.values[1])
    } else if (condition.field === ctx.amountFieldId) {
      if (condition.operator === "gt") {
        params.aop = "gt"
        params.min = financeNumOrNull(condition.values[0])
        params.max = null
      } else if (condition.operator === "lt") {
        params.aop = "lt"
        params.min = null
        params.max = financeNumOrNull(condition.values[0])
      } else {
        params.aop = "between"
        params.min = financeNumOrNull(condition.values[0])
        params.max = financeNumOrNull(condition.values[1])
      }
    }
  }
  if (statusSet.size > 0) params.status = [...statusSet]
  if (facetSet.size > 0) params.facet = [...facetSet]
  return params
}

function paramsToQuery(
  params: Pick<
    FinanceListParams,
    "q" | "qneg" | "status" | "facet" | "from" | "to" | "aop" | "min" | "max"
  >,
  ctx: { facetParam?: string; dateFieldId: string; amountFieldId: string }
): FilterQuery {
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
  if (ctx.facetParam && params.facet && params.facet.length > 0) {
    rules.push(
      createFilterRule({
        id: `rule-${ctx.facetParam}`,
        path: [ctx.facetParam],
        operator: "is_any_of",
        value: [...params.facet],
      })
    )
  }
  if (params.from || params.to) {
    rules.push(
      createFilterRule({
        id: "rule-date",
        path: [ctx.dateFieldId],
        operator: "between",
        value: [params.from, params.to],
      })
    )
  }
  if (params.aop === "gt" && params.min !== null) {
    rules.push(
      createFilterRule({
        id: "rule-amount",
        path: [ctx.amountFieldId],
        operator: "gt",
        value: params.min,
      })
    )
  } else if (params.aop === "lt" && params.max !== null) {
    rules.push(
      createFilterRule({
        id: "rule-amount",
        path: [ctx.amountFieldId],
        operator: "lt",
        value: params.max,
      })
    )
  } else if (
    (params.aop === "between" || params.aop === null) &&
    (params.min !== null || params.max !== null)
  ) {
    rules.push(
      createFilterRule({
        id: "rule-amount",
        path: [ctx.amountFieldId],
        operator: "between",
        value: [params.min, params.max],
      })
    )
  }
  return createFilterQuery(rules)
}

function financeParamsKey(params: FinanceListParams): string {
  return JSON.stringify({
    ...params,
    from: params.from?.toISOString() ?? null,
    to: params.to?.toISOString() ?? null,
  })
}

export type FinanceFilterOption = {
  value: string
  label: string
  dot?: string
}

/** Bank multi-pick chip face: logo + name for one pick, overlapping logos
    plus a count for several - mirrors FinanceStackedDots. */
export function FinanceBankFilterValue({
  options,
}: {
  options: { value: string; label: string }[]
}) {
  if (options.length === 0) return <>همه</>
  if (options.length === 1) {
    const only = options[0]!
    return (
      <span className="flex items-center gap-1.5">
        <BankLogo bankId={only.value} className="size-4" />
        {only.label}
      </span>
    )
  }
  return (
    <span className="flex items-center gap-1.5">
      <span className="flex items-center">
        {options.slice(0, 4).map((option) => (
          <BankLogo
            key={option.value}
            bankId={option.value}
            className="-ms-1 size-4 first:ms-0"
          />
        ))}
      </span>
      <span className="text-xs text-muted-foreground tabular-nums">
        {toFaNumber(options.length)}
      </span>
    </span>
  )
}

export type FinanceKpi = {
  label: string
  value: React.ReactNode
  dot?: string
  /** Optional icon rendered inside the tinted chip. */
  icon?: React.ReactNode
}

export type FinanceTableProps<T extends Record<string, unknown>> = {
  data: T[]
  columns: ColumnDef<FinanceTableFeatures, T, unknown>[]
  /** Singular item label for the footer/empty state, e.g. "تراکنش". */
  itemLabel: string
  fields: FilterField[]
  statusValues: string[]
  facet?: FinanceFacetDef
  dateFieldId: string
  amountFieldId: string
  singleRuleFields: string[]
  sortIds: readonly string[]
  defaultSort: string
  defaultLimit?: number
  hideableColumns: Record<string, string>
  statusOf: (row: T) => string
  facetOf?: (row: T) => string
  dateOf: (row: T) => Date
  amountOf: (row: T) => number
  /** Latin-normalized haystack for the search box. */
  searchOf: (row: T) => string
  kpi?: FinanceKpi[]
  minWidth?: string
  exportTitle: string
  exportSheet: string
  exportJsonKey: string
  exportSlug: string
  exportAllLabel: string
  toExportRows: (rows: T[]) => Record<string, unknown>[]
  emptyTitle: string
  emptyDescription: string
}

const PAGE_SIZES = [20, 50, 100] as const

/** All filter/sort/pagination wiring for FinanceTable, in a custom hook:
    keeps the component itself down to composition + JSX. */
function useFinanceTableCore<T extends Record<string, unknown>>({
  data: allRows,
  columns,
  itemLabel,
  fields,
  statusValues,
  facet,
  dateFieldId,
  amountFieldId,
  singleRuleFields,
  sortIds,
  defaultSort,
  defaultLimit = 20,
  hideableColumns,
  statusOf,
  facetOf,
  dateOf,
  amountOf,
  searchOf,
}: FinanceTableProps<T>) {
  // Every filter, sort, page size and current page live in the URL so views
  // are shareable and survive reloads. Defaults clear from the URL
  // (nuqs clearOnDefault), keeping links short.
  const parsers = React.useMemo(
    () => ({
      q: parseAsString,
      qneg: parseAsBoolean,
      status: parseAsArrayOf(parseAsStringEnum(statusValues)),
      facet: facet
        ? parseAsArrayOf(parseAsStringEnum(facet.values))
        : parseAsString,
      from: parseAsIsoDate,
      to: parseAsIsoDate,
      aop: parseAsStringEnum(["between", "gt", "lt"]),
      min: parseAsInteger,
      max: parseAsInteger,
      page: parseAsInteger.withDefault(1),
      limit: parseAsInteger.withDefault(defaultLimit),
      cols: parseAsArrayOf(parseAsString),
      sort: parseAsStringEnum([...sortIds]).withDefault(defaultSort),
      order: parseAsStringEnum(["asc", "desc"]).withDefault("desc"),
    }),
    [statusValues, facet, sortIds, defaultLimit, defaultSort]
  )

  const [filters, setFilters] = useQueryStates(parsers)

  const HIDEABLE_COLUMNS = React.useMemo(
    () => Object.keys(hideableColumns),
    [hideableColumns]
  )
  const visibleCols = React.useMemo(
    () => new Set(filters.cols ?? HIDEABLE_COLUMNS),
    [filters.cols, HIDEABLE_COLUMNS]
  )

  const dateRange: DateRange | undefined = React.useMemo(() => {
    if (!filters.from && !filters.to) return undefined
    return { from: filters.from ?? undefined, to: filters.to ?? undefined }
  }, [filters.from, filters.to])

  const [query, setQuery] = React.useState<FilterQuery>(() =>
    paramsToQuery(
      {
        q: filters.q,
        qneg: filters.qneg ?? false,
        status: filters.status,
        facet: facet ? (filters.facet as string[] | null) : null,
        from: filters.from,
        to: filters.to,
        aop: filters.aop ?? null,
        min: filters.min,
        max: filters.max,
      },
      {
        facetParam: facet?.param,
        dateFieldId,
        amountFieldId,
      }
    )
  )

  const queryCtx = React.useMemo(
    () => ({
      statusValues,
      facet,
      dateFieldId,
      amountFieldId,
    }),
    [statusValues, facet, dateFieldId, amountFieldId]
  )

  const handleQueryChange = React.useCallback(
    (next: FilterQuery) => {
      setQuery(next)
      const params = queryToParams(next, queryCtx)
      setFilters({
        q: params.q,
        qneg: params.qneg,
        status: params.status,
        facet: params.facet,
        from: params.from,
        to: params.to,
        min: params.min,
        max: params.max,
        page: null,
      })
    },
    [setFilters, queryCtx]
  )
  // The URL holds one rule per field: refuse a second rule on an already
  // filtered field so the bar can never diverge from what compiles back.
  const handleBeforeQueryChange = React.useCallback(
    (next: FilterQuery) => {
      const seen = new Set<string>()
      const singleRuleFieldSet = new Set(singleRuleFields)
      for (const rule of flattenFilterRules(next)) {
        const field = rule.path[0] ?? ""
        if (singleRuleFieldSet.has(field) && seen.has(field)) {
          return false
        }
        seen.add(field)
      }
      return true
    },
    [singleRuleFields]
  )
  if (
    financeParamsKey({
      ...queryToParams(query, queryCtx),
      page: filters.page,
      limit: filters.limit,
      cols: filters.cols,
      sort: filters.sort,
      order: filters.order,
    }) !==
    financeParamsKey({
      q: filters.q,
      qneg: filters.qneg ?? false,
      status: filters.status,
      facet: facet ? (filters.facet as string[] | null) : null,
      from: filters.from,
      to: filters.to,
      aop: filters.aop ?? null,
      min: filters.min,
      max: filters.max,
      page: filters.page,
      limit: filters.limit,
      cols: filters.cols,
      sort: filters.sort,
      order: filters.order,
    })
  ) {
    setQuery(
      paramsToQuery(
        {
          q: filters.q,
          qneg: filters.qneg ?? false,
          status: filters.status,
          facet: facet ? (filters.facet as string[] | null) : null,
          from: filters.from,
          to: filters.to,
          aop: filters.aop ?? null,
          min: filters.min,
          max: filters.max,
        },
        {
          facetParam: facet?.param,
          dateFieldId,
          amountFieldId,
        }
      )
    )
  }

  const sorting = React.useMemo(
    () => [{ id: filters.sort, desc: filters.order === "desc" }],
    [filters.sort, filters.order]
  )

  // All pre-filtering (status, facet, date range, amount range, search)
  // happens in a single pass before the table sees the data - the table
  // only handles sort/paginate/visibility.
  const data = React.useMemo(() => {
    // Latin-normalized so Persian-digit queries match the stored numbers too.
    const q = toEnDigits((filters.q ?? "").trim().toLowerCase())
    const qneg = filters.qneg ?? false
    const from = dateRange?.from ? new Date(dateRange.from) : null
    if (from) from.setHours(0, 0, 0, 0)
    const to = dateRange?.from ? new Date(dateRange.to ?? dateRange.from) : null
    if (to) to.setHours(23, 59, 59, 999)

    const statusSet = new Set(filters.status ?? [])
    const facetSet = new Set(
      facet ? ((filters.facet as string[] | null) ?? []) : []
    )

    return allRows.filter((row) => {
      if (statusSet.size > 0 && !statusSet.has(statusOf(row))) {
        return false
      }
      if (
        facet &&
        facetOf &&
        facetSet.size > 0 &&
        !facetSet.has(facetOf(row))
      ) {
        return false
      }
      const amount = amountOf(row)
      if (filters.aop === "gt") {
        if (filters.min === null || amount <= filters.min) return false
      } else if (filters.aop === "lt") {
        if (filters.max === null || amount >= filters.max) return false
      } else {
        if (filters.min !== null && amount < filters.min) return false
        if (filters.max !== null && amount > filters.max) return false
      }
      const createdAt = dateOf(row)
      if (from && createdAt < from) return false
      if (to && createdAt > to) return false
      if (!q) return true
      const hit = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(
        toEnDigits(searchOf(row).toLowerCase())
      )
      return qneg ? !hit : hit
    })
  }, [
    allRows,
    filters.q,
    filters.qneg,
    filters.status,
    filters.facet,
    filters.aop,
    filters.min,
    filters.max,
    dateRange,
    facet,
    statusOf,
    facetOf,
    dateOf,
    amountOf,
    searchOf,
  ])

  const columnVisibility = React.useMemo(() => {
    const map: ColumnVisibilityState = {}
    for (const id of HIDEABLE_COLUMNS) {
      map[id] = !filters.cols || visibleCols.has(id)
    }
    return map
  }, [filters.cols, visibleCols, HIDEABLE_COLUMNS])

  const pagination: PaginationState = {
    pageIndex: Math.max(0, filters.page - 1),
    pageSize: filters.limit,
  }

  const table = useTable({
    features: financeTableFeatures,
    data,
    columns,
    onSortingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sorting) : updater
      const first = next[0]
      if (!first || !(sortIds as readonly string[]).includes(first.id)) return
      setFilters({
        sort: first.id,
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
    handleQueryChange,
    handleBeforeQueryChange,
    queryCtx,
    dateRange,
    sorting,
    data,
    columnVisibility,
    table,
    filters,
    setFilters,
    HIDEABLE_COLUMNS,
    tableWrapRef,
    pageCount,
  }
}

// Callers suspend on their suspense queries, so `data` is always resolved
// here - React holds the previous page painted until the next one is ready.
export function FinanceTable<T extends Record<string, unknown>>(
  props: FinanceTableProps<T>
) {
  const {
    data: allRows,
    columns,
    itemLabel,
    fields,
    statusValues,
    facet,
    dateFieldId,
    amountFieldId,
    singleRuleFields,
    sortIds,
    defaultSort,
    defaultLimit = 20,
    hideableColumns,
    statusOf,
    facetOf,
    dateOf,
    amountOf,
    searchOf,
    kpi,
    minWidth = "min-w-210",
    exportTitle,
    exportSheet,
    exportJsonKey,
    exportSlug,
    exportAllLabel,
    toExportRows,
    emptyTitle,
    emptyDescription,
  } = props
  const {
    query,
    setQuery,
    handleQueryChange,
    handleBeforeQueryChange,
    queryCtx,
    dateRange,
    sorting,
    data,
    columnVisibility,
    table,
    setFilters,
    HIDEABLE_COLUMNS,
    tableWrapRef,
    pageCount,
  } = useFinanceTableCore(props)

  const filteredCount = table.getFilteredRowModel().rows.length
  const pageRows = table.getRowModel().rows.map((r) => r.original)
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <FinanceToolbar
        table={table}
        columnLabels={hideableColumns}
        fields={fields}
        query={query}
        onQueryChange={handleQueryChange}
        onBeforeQueryChange={handleBeforeQueryChange}
        exportNode={
          <FinanceExportButton
            filteredRows={data}
            pageRows={pageRows}
            allRows={allRows}
            title={exportTitle}
            sheetName={exportSheet}
            jsonKey={exportJsonKey}
            fileSlug={exportSlug}
            allLabel={exportAllLabel}
            toRows={toExportRows}
            fused
          />
        }
      />

      <div ref={tableWrapRef} className="scroll-mt-16 overflow-x-auto">
        <Table variant="card" className={minWidth}>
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
                      <EmptyTitle>{emptyTitle}</EmptyTitle>
                      <EmptyDescription>{emptyDescription}</EmptyDescription>
                    </EmptyHeader>
                    <EmptyContent>
                      <Button
                        leadingIcon={XIcon}
                        variant="outline"
                        size="sm"
                        type="button"
                        onClick={() => {
                          setQuery(createFilterQuery([]))
                          setFilters({
                            q: null,
                            qneg: null,
                            status: null,
                            facet: null,
                            from: null,
                            to: null,
                            aop: null,
                            min: null,
                            max: null,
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

      <FinanceFooter
        filteredCount={filteredCount}
        totalCount={allRows.length}
        itemLabel={itemLabel}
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

function FinanceToolbar({
  table,
  columnLabels,
  fields,
  query,
  onQueryChange,
  onBeforeQueryChange,
  exportNode,
}: {
  table: {
    getAllColumns: () => {
      id: string
      getCanHide: () => boolean
      getIsVisible: () => boolean
      toggleVisibility: (v: boolean) => void
    }[]
  }
  columnLabels: Record<string, string>
  fields: FilterField[]
  query: FilterQuery
  onQueryChange: (query: FilterQuery) => void
  onBeforeQueryChange: (query: FilterQuery) => boolean
  exportNode: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start gap-2">
      <Filters
        fields={fields}
        query={query}
        onQueryChange={onQueryChange}
        onBeforeQueryChange={onBeforeQueryChange}
        labels={FA_FILTER_LABELS}
        operatorLabels={FA_FILTER_OPERATOR_LABELS}
        showClear
        className="min-w-0 flex-1"
      />
      <ButtonGroup className="max-sm:basis-full">
        {exportNode}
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

type ExportType = "excel" | "json" | "csv"
type ExportScope = "filtered" | "page" | "all"

const EXPORT_TYPES: {
  id: ExportType
  label: string
  meta: string
  Icon: typeof FileTextIcon
}[] = [
  {
    id: "excel",
    label: "Excel",
    meta: "ورک‌بوک xlsx",
    Icon: FileSpreadsheetIcon,
  },
  { id: "json", label: "JSON", meta: "خام، همراه متادیتا", Icon: FileJsonIcon },
  { id: "csv", label: "CSV", meta: "سازگار با اکسل", Icon: FileTextIcon },
]

function downloadBlob(fileName: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
}

export function FinanceExportButton<T>({
  filteredRows,
  pageRows,
  allRows,
  title,
  sheetName,
  jsonKey,
  fileSlug,
  allLabel,
  toRows,
  fused = false,
}: {
  filteredRows?: T[]
  pageRows?: T[]
  allRows: T[]
  title: string
  sheetName: string
  jsonKey: string
  fileSlug: string
  allLabel: string
  toRows: (rows: T[]) => Record<string, unknown>[]
  /** Rendered fused inside a ButtonGroup (a separator follows): square the
      trailing corner and drop its border - the separator is the divider. */
  fused?: boolean
}) {
  const [open, setOpen] = React.useState(false)
  const count = filteredRows?.length

  return (
    <>
      <Button
        leadingIcon={Export2}
        variant="outline"
        type="button"
        className={fused ? "rounded-e-none! border-e-0!" : undefined}
        onClick={() => setOpen(true)}
        disabled={count === 0}
        aria-label={
          count !== undefined
            ? `خروجی ${toFaNumber(count)} ردیف فیلترشده`
            : title
        }
      >
        خروجی{" "}
        {count !== undefined && (
          <span className="text-xs text-muted-foreground tabular-nums">
            ({toFaNumber(count)})
          </span>
        )}
      </Button>
      <FinanceExportDialog
        open={open}
        onOpenChange={setOpen}
        title={title}
        sheetName={sheetName}
        jsonKey={jsonKey}
        fileSlug={fileSlug}
        allLabel={allLabel}
        allRows={allRows}
        filteredRows={filteredRows}
        pageRows={pageRows}
        toRows={toRows}
      />
    </>
  )
}

function FinanceExportDialog<T>({
  open,
  onOpenChange,
  title,
  sheetName,
  jsonKey,
  fileSlug,
  allLabel,
  allRows,
  filteredRows,
  pageRows,
  toRows,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  sheetName: string
  jsonKey: string
  fileSlug: string
  allLabel: string
  allRows: T[]
  /** Rows after filters (pre-pagination). Defaults to all rows. */
  filteredRows?: T[]
  /** Rows on the current page. Falls back to filteredRows. */
  pageRows?: T[]
  toRows: (rows: T[]) => Record<string, unknown>[]
}) {
  const [type, setType] = React.useState<ExportType>("excel")
  const [scope, setScope] = React.useState<ExportScope>("filtered")
  const [loading, setLoading] = React.useState(false)

  const filtered = filteredRows ?? allRows
  const page = pageRows ?? filtered
  const activeRows =
    scope === "all" ? allRows : scope === "page" ? page : filtered

  const SCOPES: { id: ExportScope; label: string; count: number }[] = [
    { id: "filtered", label: "نتایج فیلترشده", count: filtered.length },
    { id: "page", label: "صفحه جاری", count: page.length },
    { id: "all", label: allLabel, count: allRows.length },
  ]

  const handleExport = async () => {
    if (activeRows.length === 0) {
      toastManager.add({ title: "ردیفی برای خروجی وجود ندارد", type: "error" })
      return
    }
    setLoading(true)
    try {
      const rows = toRows(activeRows)
      const stamp = new Date().toISOString().slice(0, 10)
      if (type === "excel") {
        const XLSX = await import("xlsx")
        const ws = XLSX.utils.json_to_sheet(rows)
        const wb = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(wb, ws, sheetName)
        const out = XLSX.write(wb, { bookType: "xlsx", type: "array" })
        downloadBlob(
          `velin-${fileSlug}-${scope}-${stamp}.xlsx`,
          new Blob([out], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          })
        )
      } else if (type === "json") {
        downloadBlob(
          `velin-${fileSlug}-${scope}-${stamp}.json`,
          new Blob(
            [
              JSON.stringify(
                {
                  app: "velin-admin",
                  exportedAt: new Date().toISOString(),
                  scope,
                  count: rows.length,
                  [jsonKey]: rows,
                },
                null,
                2
              ),
            ],
            { type: "application/json" }
          )
        )
      } else {
        const headers = Object.keys(rows[0] ?? {})
        const escape = (v: unknown) => {
          const s = String(v ?? "")
          return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
        }
        // \uFEFF BOM so Excel opens the Persian CSV with the right encoding.
        const csv =
          "\uFEFF" +
          [
            headers.join(","),
            ...rows.map((r) => headers.map((h) => escape(r[h])).join(",")),
          ].join("\n")
        downloadBlob(
          `velin-${fileSlug}-${scope}-${stamp}.csv`,
          new Blob([csv], { type: "text/csv;charset=utf-8" })
        )
      }
      toastManager.add({ title: "فایل خروجی دانلود شد", type: "success" })
      onOpenChange(false)
    } catch {
      toastManager.add({ title: "خطا در تهیه خروجی", type: "error" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-md">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            محدوده و قالب فایل خروجی را انتخاب کنید.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-4">
          <div
            className="flex flex-col gap-2"
            role="radiogroup"
            aria-label="محدوده خروجی"
          >
            {SCOPES.map(({ id, label, count }) => {
              const active = scope === id
              return (
                <label
                  key={id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                    active
                      ? "border-foreground/60 bg-foreground/4"
                      : "border-border/60 hover:border-foreground/30"
                  )}
                >
                  <input
                    type="radio"
                    name={`${fileSlug}-export-scope`}
                    checked={active}
                    onChange={() => setScope(id)}
                    className="accent-foreground"
                    aria-label={label}
                  />
                  <span className="flex-1 text-sm">{label}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {count.toLocaleString("fa-IR")} ردیف
                  </span>
                </label>
              )
            })}
          </div>
          <div
            className="flex flex-col gap-2"
            role="radiogroup"
            aria-label="قالب فایل"
          >
            {EXPORT_TYPES.map(({ id, label, meta, Icon }) => {
              const active = type === id
              return (
                <label
                  key={id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                    active
                      ? "border-foreground/60 bg-foreground/4"
                      : "border-border/60 hover:border-foreground/30"
                  )}
                >
                  <input
                    type="radio"
                    name={`${fileSlug}-export-type`}
                    checked={active}
                    onChange={() => setType(id)}
                    className="accent-foreground"
                    aria-label={label}
                  />
                  <Icon className="size-4 text-muted-foreground" />
                  <span className="flex-1 text-sm">{label}</span>
                  <span className="text-xs text-muted-foreground">{meta}</span>
                </label>
              )
            })}
          </div>
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter className="text-left">
          <ResponsiveDialogClose render={<Button variant="ghost" />}>
            انصراف
          </ResponsiveDialogClose>
          <Button
            loading={loading}
            onClick={handleExport}
            disabled={activeRows.length === 0}
          >
            دانلود خروجی
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/** Sortable header button, shared by finance tables. */
export function FinanceSortButton({
  column,
  label,
}: {
  column: {
    toggleSorting: (desc?: boolean) => void
    getIsSorted: () => false | "asc" | "desc"
  }
  label: string
}) {
  return (
    <Button
      trailingIcon={ArrowUpDownIcon}
      variant="ghost"
      type="button"
      onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
    >
      {label}
    </Button>
  )
}

/** Linked user cell (avatar initial + status dot + name + phone), shared by
    finance tables - same treatment as the users table. */
export function FinanceUserCell({
  userId,
  name,
  phone,
  status,
}: {
  userId: string
  name: string
  phone: string
  status: UserStatus
}) {
  return <UserCell userId={userId} name={name} phone={phone} status={status} />
}

/** Toman amount with icon (green credit / red debit when signed). */
export function FinanceAmount({
  value,
  signed = false,
}: {
  value: number
  signed?: boolean
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 tabular-nums ${
        signed
          ? value >= 0
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-destructive"
          : ""
      }`}
    >
      {toFaNumber(Math.abs(value))}
      <TomanIcon className="size-3.5 text-muted-foreground" />
    </span>
  )
}

function FinanceFooter({
  filteredCount,
  totalCount,
  itemLabel,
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
}: {
  filteredCount: number
  totalCount: number
  itemLabel: string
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
}) {
  const [jump, setJump] = React.useState<string>("")
  const jumpInputRef = React.useRef<HTMLInputElement>(null)

  const commitJump = () => {
    const n = Number.parseInt(toEnDigits(jump), 10)
    if (Number.isFinite(n)) {
      onGoToPage(Math.min(Math.max(1, n), Math.max(1, pageCount)))
      // Manual Enter lands here: release focus so the keyboard dismisses
      // and the field shows the new placeholder.
      jumpInputRef.current?.blur()
    }
    setJump("")
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="text-sm text-muted-foreground">
        {toFaNumber(filteredCount)} {itemLabel}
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
            type="button"
            onClick={onFirstPage}
            disabled={!canPreviousPage}
            aria-label="صفحه اول"
          >
            <ChevronsRightIcon className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            type="button"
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
            type="button"
            onClick={onNextPage}
            disabled={!canNextPage}
            aria-label="صفحه بعدی"
          >
            <ChevronLeftIcon className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            type="button"
            onClick={onLastPage}
            disabled={!canNextPage}
            aria-label="صفحه آخر"
          >
            <ChevronsLeftIcon className="size-4" />
          </Button>
        </nav>
        {pageCount > 1 && (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            پرش به
            <Input
              ref={jumpInputRef}
              value={jump}
              onChange={(e) => setJump(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitJump()
              }}
              onBlur={() => {
                if (jump) commitJump()
              }}
              inputMode="numeric"
              aria-label="شماره صفحه"
              placeholder={toFa(pagination.pageIndex + 1)}
              className="h-8 w-16 text-center tabular-nums"
            />
          </span>
        )}
      </div>
    </div>
  )
}
