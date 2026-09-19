"use client"

import * as React from "react"
import {
  parseAsArrayOf,
  parseAsBoolean,
  parseAsString,
  parseAsStringEnum,
  useQueryStates,
} from "nuqs"
import { SearchX as SearchXIcon, X as XIcon } from "lucide-react"
import { Gallery, SearchNormal, Tag } from "reicon-react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { DeleteConfirmDialog } from "@workspace/ui/components/delete-confirm-dialog"
import {
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Filters } from "@workspace/ui/components/filters/filters"
import {
  FA_FILTER_LABELS,
  FA_FILTER_OPERATOR_LABELS,
} from "@workspace/ui/components/filters/filters-fa"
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
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { toastManager } from "@workspace/ui/components/toast"
import { toEnDigits } from "@workspace/ui/lib/format"

import {
  deleteBrand,
  useBrandRegistry,
  type Brand,
} from "../../_data/brand-store"
import {
  BrandFormDialog,
  CreateBrandButton,
} from "../../_components/brand-form-dialog"
import { RegistryRowMenu } from "../../_components/row-actions-menu"

// ── filter state ─────────────────────────────────────────────────────────────
//
// Like the other list pages, the filter lives in the URL so a view is
// shareable and survives a reload. Only the filter is storable here - there
// are no sort, page-size or column params on this page.

const BRAND_ORIGINS = ["seed", "custom"] as const
type BrandOrigin = (typeof BRAND_ORIGINS)[number]

/** Whether the brand carries an uploaded logo. */
const BRAND_LOGO_STATES = ["has", "none"] as const
type BrandLogoState = (typeof BRAND_LOGO_STATES)[number]

const BRAND_ORIGIN_LABELS: Record<BrandOrigin, string> = {
  seed: "پیش‌فرض",
  custom: "سفارشی",
}

const BRAND_LOGO_LABELS: Record<BrandLogoState, string> = {
  has: "دارد",
  none: "ندارد",
}

const brandsFilters = {
  q: parseAsString,
  qneg: parseAsBoolean,
  origin: parseAsArrayOf(parseAsStringEnum<BrandOrigin>([...BRAND_ORIGINS])),
  logo: parseAsArrayOf(
    parseAsStringEnum<BrandLogoState>([...BRAND_LOGO_STATES])
  ),
}

type BrandListParams = {
  q: string | null
  qneg: boolean
  origin: BrandOrigin[] | null
  logo: BrandLogoState[] | null
}

/** The URL slice, as read by `useQueryStates`. */
type BrandFilterUrlState = {
  q: string | null
  qneg: boolean | null
  origin: BrandOrigin[] | null
  logo: BrandLogoState[] | null
}

const SINGLE_RULE_FIELDS = ["q", "origin", "logo"]

const BRAND_FILTER_FIELDS: FilterField[] = [
  {
    id: "q",
    label: "جستجو",
    type: "text",
    operators: [{ value: "contains", label: "شامل" }],
    defaultOperator: "contains",
    placeholder: "نام فارسی، نام انگلیسی یا اسلاگ…",
    icon: <SearchNormal size={16} />,
  },
  {
    id: "origin",
    label: "نوع ثبت",
    type: "select",
    options: BRAND_ORIGINS.map((value) => ({
      value,
      label: BRAND_ORIGIN_LABELS[value],
    })),
    searchable: false,
    icon: <Tag size={16} />,
  },
  {
    id: "logo",
    label: "لوگو",
    type: "select",
    options: BRAND_LOGO_STATES.map((value) => ({
      value,
      label: BRAND_LOGO_LABELS[value],
    })),
    searchable: false,
    icon: <Gallery size={16} />,
  },
]

/** The URL params the query tree maps onto. */
function urlParams(filters: BrandFilterUrlState): BrandListParams {
  return {
    q: filters.q,
    qneg: filters.qneg ?? false,
    origin: filters.origin,
    logo: filters.logo,
  }
}

function queryToParams(query: FilterQuery): BrandListParams {
  const params: BrandListParams = {
    q: null,
    qneg: false,
    origin: null,
    logo: null,
  }
  const originSet = new Set<BrandOrigin>()
  const logoSet = new Set<BrandLogoState>()

  for (const condition of flattenFilterConditions(query)) {
    const negated =
      condition.operator === "is_none_of" ||
      condition.operator === "is_not" ||
      condition.negated
    if (condition.field === "q") {
      const value = condition.values.find(
        (v) => typeof v === "string" && v.trim() !== ""
      )
      if (typeof value === "string") {
        params.q = value
        params.qneg =
          condition.operator === "not_contains" || condition.negated === true
      }
    } else if (condition.field === "origin") {
      const picked = condition.values.filter(
        (v): v is BrandOrigin =>
          typeof v === "string" && BRAND_ORIGINS.includes(v as BrandOrigin)
      )
      const pickedSet = new Set(picked)
      const list = negated
        ? BRAND_ORIGINS.filter((origin) => !pickedSet.has(origin))
        : picked
      for (const origin of list) originSet.add(origin)
    } else if (condition.field === "logo") {
      const picked = condition.values.filter(
        (v): v is BrandLogoState =>
          typeof v === "string" &&
          BRAND_LOGO_STATES.includes(v as BrandLogoState)
      )
      const pickedSet = new Set(picked)
      const list = negated
        ? BRAND_LOGO_STATES.filter((state) => !pickedSet.has(state))
        : picked
      for (const state of list) logoSet.add(state)
    }
  }

  if (originSet.size > 0) params.origin = [...originSet]
  if (logoSet.size > 0) params.logo = [...logoSet]
  return params
}

function paramsToQuery(params: BrandListParams): FilterQuery {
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
  if (params.origin && params.origin.length > 0) {
    rules.push(
      createFilterRule({
        id: "rule-origin",
        path: ["origin"],
        operator: "is_any_of",
        value: [...params.origin],
      })
    )
  }
  if (params.logo && params.logo.length > 0) {
    rules.push(
      createFilterRule({
        id: "rule-logo",
        path: ["logo"],
        operator: "is_any_of",
        value: [...params.logo],
      })
    )
  }
  return createFilterQuery(rules)
}

function paramsKey(params: BrandListParams): string {
  return JSON.stringify(params)
}

// ── matching ─────────────────────────────────────────────────────────────────

/** Folds case, Persian digits, ZWNJ and Arabic letter variants so «آدیداس»
    still matches «ادیداس» and `Apple` matches `apple`. */
function fold(value: string): string {
  return toEnDigits(value.toLowerCase())
    .replace(/[\u200c\u200e\u200f]/g, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[آأإ]/g, "ا")
    .trim()
}

const brandHaystack = (brand: Brand) =>
  fold(`${brand.name} ${brand.nameEn} ${brand.slug}`)

/** Every whitespace-separated token has to appear somewhere in the haystack,
    so «نایک nike» and «nike نایک» both hit. */
function matchesEveryToken(haystack: string, needle: string): boolean {
  if (!needle) return true
  return needle.split(/\s+/).every((token) => haystack.includes(token))
}

// ── row actions ──────────────────────────────────────────────────────────────

/** Three-dot row menu - deleting is offered for locally created brands only. */
function BrandRowActions({ brand }: { brand: Brand }) {
  const [editOpen, setEditOpen] = React.useState(false)
  const [confirmOpen, setConfirmOpen] = React.useState(false)

  return (
    <>
      <RegistryRowMenu
        label="اقدام‌های برند"
        onEdit={() => setEditOpen(true)}
        onDelete={() => setConfirmOpen(true)}
        deleteDisabled={!brand.custom}
      />

      <BrandFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initial={brand}
      />

      <DeleteConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`حذف «${brand.name}»؟`}
        description="این برند از فهرست حذف می‌شود؛ برندهای پیش‌فرض دست‌نخورده می‌مانند."
        confirmLabel="حذف برند"
        onConfirm={() => {
          deleteBrand(brand.id)
          toastManager.add({
            title: `برند «${brand.name}» حذف شد`,
            type: "success",
          })
        }}
      />
    </>
  )
}

// ── table ────────────────────────────────────────────────────────────────────

/** Flat list of the brand registry - seeded brands plus locally created ones,
    narrowed by the URL-backed filter bar above it. */
export function BrandsTable() {
  const brands = useBrandRegistry()
  const [filters, setFilters] = useQueryStates(brandsFilters)

  // Reui filter bar ↔ URL, both directions, no effect. Bar edits compile into
  // params; when the URL moves without the bar (back/forward, a shared link)
  // the bar rebuilds from params. Own commits always leave
  // compiled(query) === params (plus the single-rule veto below), so the
  // rebuild only ever fires for external changes.
  const [query, setQuery] = React.useState<FilterQuery>(() =>
    paramsToQuery(urlParams(filters))
  )
  const handleQueryChange = React.useCallback(
    (next: FilterQuery) => {
      setQuery(next)
      setFilters(queryToParams(next))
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

  const currentParams = urlParams(filters)
  if (paramsKey(queryToParams(query)) !== paramsKey(currentParams)) {
    setQuery(paramsToQuery(currentParams))
  }

  // Filtering happens in one pass before the table renders - the table itself
  // has no filter/sort/visibility features to wire up.
  const rows = React.useMemo(() => {
    const needle = fold(filters.q ?? "")
    const exclude = filters.qneg ?? false
    const originSet = new Set(filters.origin ?? [])
    const logoSet = new Set(filters.logo ?? [])

    return brands.filter((brand) => {
      if (needle) {
        const hit = matchesEveryToken(brandHaystack(brand), needle)
        if (exclude ? hit : !hit) return false
      }
      if (originSet.size > 0) {
        const origin: BrandOrigin = brand.custom ? "custom" : "seed"
        if (!originSet.has(origin)) return false
      }
      if (logoSet.size > 0) {
        const state: BrandLogoState = brand.logo ? "has" : "none"
        if (!logoSet.has(state)) return false
      }
      return true
    })
  }, [brands, filters.q, filters.qneg, filters.origin, filters.logo])

  const clearFilters = React.useCallback(() => {
    setQuery(createFilterQuery([]))
    setFilters({ q: null, qneg: null, origin: null, logo: null })
  }, [setQuery, setFilters])

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Filters
        fields={BRAND_FILTER_FIELDS}
        query={query}
        onQueryChange={handleQueryChange}
        onBeforeQueryChange={handleBeforeQueryChange}
        labels={FA_FILTER_LABELS}
        operatorLabels={FA_FILTER_OPERATOR_LABELS}
        showClear
        className="min-w-0"
      />

      <Table variant="card">
        <TableHeader>
          <TableRow>
            <TableHead>برند</TableHead>
            <TableHead>اسلاگ</TableHead>
            <TableHead className="w-px" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {brands.length === 0 ? (
            <TableEmpty colSpan={3}>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Tag size={16} />
                </EmptyMedia>
                <EmptyTitle>برندی یافت نشد.</EmptyTitle>
                <EmptyDescription>
                  با دکمه‌ی «برند جدید» اولین برند را بسازید.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <CreateBrandButton />
              </EmptyContent>
            </TableEmpty>
          ) : rows.length === 0 ? (
            <TableEmpty colSpan={3}>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchXIcon size={16} />
                </EmptyMedia>
                <EmptyTitle>برندی با این فیلترها پیدا نشد.</EmptyTitle>
                <EmptyDescription>
                  فیلترهای فعلی نتیجه‌ای ندارند - عبارت جستجو را تغییر دهید یا
                  فیلترها را پاک کنید.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  leadingIcon={XIcon}
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                >
                  پاک کردن فیلترها
                </Button>
              </EmptyContent>
            </TableEmpty>
          ) : (
            rows.map((brand) => (
              <TableRow key={brand.id}>
                <TableCell>
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                      {brand.logo ? (
                        // The logo is an uploaded data URL, so it skips the
                        // optimizer the same way local previews do.
                        <img
                          src={brand.logo.dataUrl}
                          alt=""
                          className="size-6 object-contain"
                        />
                      ) : (
                        <Tag size={14} className="text-muted-foreground" />
                      )}
                    </span>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="flex items-center gap-1.5">
                        <span className="text-sm font-medium">
                          {brand.name}
                        </span>
                        {brand.custom && <Badge variant="outline">جدید</Badge>}
                      </span>
                      <span
                        dir="ltr"
                        className="text-right text-xs text-muted-foreground"
                      >
                        {brand.nameEn}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {/* `dir="ltr"` keeps the kebab-case slug intact, but it also
                      flips `text-start` to the left - which stranded the value
                      under the wrong edge of its column. An inline box is placed
                      by the cell's own alignment instead, so the slug still reads
                      LTR while sitting at the column's start. */}
                  <span
                    dir="ltr"
                    className="inline-block max-w-full truncate text-start font-mono text-xs text-muted-foreground"
                  >
                    {brand.slug}
                  </span>
                </TableCell>
                <TableCell>
                  <BrandRowActions brand={brand} />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
