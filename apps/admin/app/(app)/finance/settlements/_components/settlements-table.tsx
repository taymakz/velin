"use client"

import * as React from "react"
import {
  CalendarIcon,
  CircleCheckIcon,
  CircleDotIcon,
  FileTextIcon,
  Landmark,
  LoaderCircleIcon,
  SearchIcon,
  WalletIcon,
} from "lucide-react"
import { createColumnHelper } from "@tanstack/react-table"
import { useSuspenseQuery } from "@tanstack/react-query"

import { queryStaleTimes } from "@/lib/query-config"
import { financeSettlementsService } from "@/services/finance-settlements.service"

import { Badge } from "@workspace/ui/components/badge"
import { BankLogo } from "@workspace/ui/components/bank-logo"
import { JalaliRangeEditor } from "@workspace/ui/components/filters/jalali-range-editor"
import { PriceEditor } from "@workspace/ui/components/filters/price-editor"
import type { FilterField } from "@workspace/ui/components/filters/filters-types"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"
import { iranianBanks } from "@workspace/ui/lib/iranian-bank"
import { TomanIcon } from "@workspace/ui/components/toman-icon"

import {
  bankName,
  settlementStatusDotClass,
  settlementStatusLabels,
  type SettlementBatch,
  type SettlementStatus,
} from "../../_data/finance"
import {
  FinanceAmount,
  FinanceBankFilterValue,
  FinanceSortButton,
  FinanceStackedDots,
  FinanceTable,
  financeToDateValue,
  type FinanceTableFeatures,
} from "../../_components/finance-table"

const SETTLEMENT_STATUSES: SettlementStatus[] = [
  "draft",
  "sent",
  "completed",
  "partially_failed",
  "failed",
]

const columnLabels: Record<string, string> = {
  id: "شناسه",
  bank: "بانک عامل",
  itemCount: "تعداد اقلام",
  totalAmount: "مبلغ کل",
  failedCount: "اقلام ناموفق",
  status: "وضعیت",
  createdAt: "تاریخ ایجاد",
  settledAt: "تاریخ تسویه",
}

const SORT_IDS = ["totalAmount", "createdAt"] as const

const SETTLEMENT_FILTER_FIELDS: FilterField[] = [
  {
    id: "q",
    label: "جستجو",
    type: "text",
    operators: [{ value: "contains", label: "شامل" }],
    defaultOperator: "contains",
    placeholder: "شناسه دسته یا بانک…",
    icon: <SearchIcon className="size-4" />,
  },
  {
    id: "status",
    label: "وضعیت",
    type: "select",
    options: SETTLEMENT_STATUSES.map((value) => ({
      value,
      label: settlementStatusLabels[value],
      icon: (
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${settlementStatusDotClass[value]}`}
        />
      ),
    })),
    searchable: false,
    renderValue: ({ options }) => (
      <FinanceStackedDots
        options={options}
        dotOf={(value) =>
          (settlementStatusDotClass as Record<string, string>)[value] ??
          "bg-muted-foreground"
        }
        empty="همه"
      />
    ),
    icon: <CircleDotIcon className="size-4" />,
  },
  {
    id: "bank",
    label: "بانک عامل",
    type: "select",
    options: iranianBanks.map((bank) => ({
      value: bank.id,
      label: bank.name,
      icon: <BankLogo bankId={bank.id} className="size-4" />,
    })),
    renderValue: ({ options }) => <FinanceBankFilterValue options={options} />,
    icon: <Landmark className="size-4" />,
  },
  {
    id: "date",
    label: "بازه تاریخ",
    type: "text",
    operators: [{ value: "between", label: "بین", arity: "range" }],
    defaultOperator: "between",
    editor: JalaliRangeEditor,
    renderValue: ({ values }) => {
      const from = financeToDateValue(values[0])
      const to = financeToDateValue(values[1])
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
    id: "totalAmount",
    label: "مبلغ کل",
    type: "number",
    operators: [
      { value: "between", label: "بین", arity: "range" },
      { value: "gt", label: "بیشتر از" },
      { value: "lt", label: "کمتر از" },
    ],
    defaultOperator: "between",
    editor: PriceEditor,
    renderValue: ({ values, operator }) => {
      const fmt = (v: number | undefined) =>
        typeof v === "number" ? toFaNumber(v) : operator ? "0" : "∞"
      if (operator?.value === "gt" && typeof values[0] === "number") {
        return (
          <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
            بیشتر از {fmt(values[0])}
            <TomanIcon className="size-3" />
          </span>
        )
      }
      if (operator?.value === "lt" && typeof values[0] === "number") {
        return (
          <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
            کمتر از {fmt(values[0])}
            <TomanIcon className="size-3" />
          </span>
        )
      }
      return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
          {fmt(typeof values[0] === "number" ? values[0] : undefined)} تا{" "}
          {fmt(typeof values[1] === "number" ? values[1] : undefined)}
          <TomanIcon className="size-3" />
        </span>
      )
    },
    icon: <TomanIcon className="size-4" />,
  },
]

const SINGLE_RULE_FIELDS = ["q", "status", "bank", "date", "totalAmount"]

const BANK_FACET = {
  param: "bank",
  values: iranianBanks.map((b) => b.id),
}

const columnHelper = createColumnHelper<FinanceTableFeatures, SettlementBatch>()

function toExportRows(list: SettlementBatch[]) {
  return list.map((s) => ({
    شناسه: s.id,
    "بانک عامل": bankName(s.bankId),
    "تعداد اقلام": s.itemCount,
    "مبلغ کل (تومان)": s.totalAmount,
    "اقلام ناموفق": s.failedCount,
    وضعیت: settlementStatusLabels[s.status],
    "تاریخ ایجاد": formatDate(s.createdAt, "yyyy/MM/dd HH:mm"),
    "تاریخ تسویه": s.settledAt
      ? formatDate(s.settledAt, "yyyy/MM/dd HH:mm")
      : "",
  }))
}

export function SettlementsTable() {
  const { data: settlements } = useSuspenseQuery({
    queryKey: ["finance", "settlements", "list"],
    queryFn: () => financeSettlementsService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("id", {
          header: "شناسه",
          cell: ({ row }) => (
            <span dir="ltr" className="font-mono text-xs tabular-nums">
              {row.original.id}
            </span>
          ),
        }),
        columnHelper.accessor((row) => bankName(row.bankId), {
          id: "bank",
          header: "بانک عامل",
          cell: ({ row }) => (
            <span className="flex items-center gap-2 whitespace-nowrap text-muted-foreground">
              <BankLogo bankId={row.original.bankId} />
              {bankName(row.original.bankId)}
            </span>
          ),
        }),
        columnHelper.accessor("itemCount", {
          header: "تعداد اقلام",
          cell: ({ row }) => (
            <span className="whitespace-nowrap tabular-nums">
              {toFaNumber(row.original.itemCount)}
            </span>
          ),
        }),
        columnHelper.accessor("totalAmount", {
          header: ({ column }) => (
            <FinanceSortButton column={column} label="مبلغ کل" />
          ),
          cell: ({ row }) => <FinanceAmount value={row.original.totalAmount} />,
        }),
        columnHelper.accessor("failedCount", {
          header: "اقلام ناموفق",
          cell: ({ row }) =>
            row.original.failedCount > 0 ? (
              <span className="text-destructive tabular-nums">
                {toFaNumber(row.original.failedCount)}
              </span>
            ) : (
              <span className="text-muted-foreground">-</span>
            ),
        }),
        columnHelper.accessor((row) => settlementStatusLabels[row.status], {
          id: "status",
          header: "وضعیت",
          cell: ({ row }) => (
            <Badge variant="outline">
              <span
                aria-hidden="true"
                className={`size-2 shrink-0 rounded-full ${settlementStatusDotClass[row.original.status]}`}
              />
              {settlementStatusLabels[row.original.status]}
            </Badge>
          ),
        }),
        columnHelper.accessor("createdAt", {
          header: ({ column }) => (
            <FinanceSortButton column={column} label="تاریخ ایجاد" />
          ),
          cell: ({ row }) => (
            <span className="whitespace-nowrap tabular-nums">
              {formatDate(row.original.createdAt, "yyyy/MM/dd")}
            </span>
          ),
        }),
        columnHelper.accessor(
          (row) => (row.settledAt ? row.settledAt.getTime() : 0),
          {
            id: "settledAt",
            header: "تاریخ تسویه",
            cell: ({ row }) => (
              <span className="whitespace-nowrap tabular-nums">
                {row.original.settledAt
                  ? formatDate(row.original.settledAt, "yyyy/MM/dd")
                  : "-"}
              </span>
            ),
          }
        ),
      ]),
    []
  )

  const kpi = React.useMemo(() => {
    const count = (s: SettlementStatus) =>
      toFaNumber(settlements.filter((b) => b.status === s).length)
    const total = settlements.reduce((sum, b) => sum + b.totalAmount, 0)
    return [
      {
        label: "پیش‌نویس",
        value: count("draft"),
        dot: settlementStatusDotClass.draft,
        icon: <FileTextIcon aria-hidden="true" />,
      },
      {
        label: "در جریان",
        value: count("sent"),
        dot: settlementStatusDotClass.sent,
        icon: <LoaderCircleIcon aria-hidden="true" />,
      },
      {
        label: "تسویه‌شده",
        value: count("completed"),
        dot: settlementStatusDotClass.completed,
        icon: <CircleCheckIcon aria-hidden="true" />,
      },
      {
        label: "جمع مبالغ دسته‌ها",
        icon: <WalletIcon aria-hidden="true" />,
        value: <FinanceAmount value={total} />,
        dot: "bg-primary",
      },
    ]
  }, [settlements])

  return (
    <FinanceTable<SettlementBatch>
      data={settlements}
      columns={columns}
      itemLabel="دسته تسویه"
      fields={SETTLEMENT_FILTER_FIELDS}
      statusValues={SETTLEMENT_STATUSES}
      facet={BANK_FACET}
      dateFieldId="date"
      amountFieldId="totalAmount"
      singleRuleFields={SINGLE_RULE_FIELDS}
      sortIds={SORT_IDS}
      defaultSort="createdAt"
      hideableColumns={columnLabels}
      statusOf={(row) => row.status}
      facetOf={(row) => row.bankId ?? ""}
      dateOf={(row) => row.createdAt}
      amountOf={(row) => row.totalAmount}
      searchOf={(row) => `${row.id} ${bankName(row.bankId)}`}
      kpi={kpi}
      minWidth="min-w-220"
      exportTitle="خروجی دسته‌های تسویه"
      exportSheet="تسویه‌ها"
      exportJsonKey="settlements"
      exportSlug="settlements"
      exportAllLabel="همه دسته‌ها"
      toExportRows={toExportRows}
      emptyTitle="دسته تسویه‌ای یافت نشد."
      emptyDescription="فیلترهای فعلی نتیجه‌ای ندارند - عبارت جستجو را تغییر دهید یا فیلترها را پاک کنید."
    />
  )
}
