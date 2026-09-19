import { SearchIcon, FileTextIcon } from "lucide-react"
import { Size } from "reicon-react"
import {
  parseAsArrayOf,
  parseAsBoolean,
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
} from "nuqs"

import type { FilterField, FilterNode, FilterQuery } from "@workspace/ui/components/filters/filters-types"
import {
  createFilterQuery,
  createFilterRule,
  flattenFilterConditions,
} from "@workspace/ui/components/filters/filters-query"

import { formatBytes, type MediaType } from "../_data/media"

// ── Filters (same pattern as the users table) ───────────────────────────────

export const MEDIA_TYPES: MediaType[] = ["image", "video"]
const MEDIA_TYPE_SET = new Set<string>(MEDIA_TYPES)

export const MEDIA_FILTER_FIELDS: FilterField[] = [
  {
    id: "q",
    label: "جستجو",
    type: "text",
    operators: [{ value: "contains", label: "شامل" }],
    defaultOperator: "contains",
    placeholder: "نام رسانه یا نویسنده…",
    icon: <SearchIcon className="size-4" />,
  },
  {
    id: "type",
    label: "نوع",
    type: "select",
    options: MEDIA_TYPES.map((value) => ({
      value,
      label: value === "image" ? "تصویر" : "ویدیو",
    })),
    searchable: false,
    icon: <FileTextIcon className="size-4" />,
  },
  {
    id: "size",
    label: "حجم فایل",
    type: "number",
    icon: <Size size={24} />,
    operators: [
      { value: "gt", label: "بیشتر از" },
      { value: "lt", label: "کمتر از" },
    ],
    renderValue: ({ values, operator }) => {
      if (typeof values[0] !== "number") return <>…</>
      const formatted = formatBytes(values[0])
      const prefix =
        operator?.value === "lt"
          ? "کمتر از"
          : operator?.value === "gt"
            ? "بیشتر از"
            : ""
      return (
        <span className="whitespace-nowrap tabular-nums">
          {prefix} {formatted}
        </span>
      )
    },
  },
]

export const SINGLE_RULE_FIELDS = ["q", "type", "size"]

export type MediaListParams = {
  q: string | null
  qneg: boolean
  type: MediaType[] | null
  smin: number | null
  smax: number | null
}

export const mediaFiltersConfig = {
  q: parseAsString,
  qneg: parseAsBoolean,
  type: parseAsArrayOf(parseAsStringEnum<MediaType>(MEDIA_TYPES)),
  smin: parseAsInteger,
  smax: parseAsInteger,
}

function numOrNull(value: unknown): number | null {
  return typeof value === "number" && !Number.isNaN(value) ? value : null
}

export function queryToParams(query: FilterQuery): MediaListParams {
  const typeSet = new Set<MediaType>()
  const params: MediaListParams = {
    q: null,
    qneg: false,
    type: null,
    smin: null,
    smax: null,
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
    } else if (condition.field === "type") {
      const picked = condition.values.filter(
        (v): v is MediaType => typeof v === "string" && MEDIA_TYPE_SET.has(v)
      )
      const pickedSet = new Set<MediaType>(picked)
      const list =
        condition.operator === "is_none_of" ||
        condition.operator === "is_not" ||
        condition.negated
          ? MEDIA_TYPES.filter((t) => !pickedSet.has(t))
          : picked
      for (const t of list) typeSet.add(t)
    } else if (condition.field === "size") {
      if (condition.operator === "gt") {
        params.smin = numOrNull(condition.values[0])
      } else if (condition.operator === "lt") {
        params.smax = numOrNull(condition.values[0])
      } else {
        params.smin = numOrNull(condition.values[0])
        params.smax = numOrNull(condition.values[1])
      }
    }
  }
  if (typeSet.size > 0) params.type = [...typeSet]
  return params
}

export function paramsToQuery(params: MediaListParams): FilterQuery {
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
  if (params.type && params.type.length > 0) {
    rules.push(
      createFilterRule({
        id: "rule-type",
        path: ["type"],
        operator: "is_any_of",
        value: [...params.type],
      })
    )
  }
  if (params.smin !== null) {
    rules.push(
      createFilterRule({
        id: "rule-size-min",
        path: ["size"],
        operator: "gt",
        value: params.smin,
      })
    )
  }
  if (params.smax !== null) {
    rules.push(
      createFilterRule({
        id: "rule-size-max",
        path: ["size"],
        operator: "lt",
        value: params.smax,
      })
    )
  }
  return createFilterQuery(rules)
}

export function paramsKey(params: MediaListParams): string {
  return JSON.stringify(params)
}
