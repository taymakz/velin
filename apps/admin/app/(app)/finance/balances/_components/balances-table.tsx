"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"
import {
  CalendarIcon,
  CircleCheckIcon,
  CircleDotIcon,
  ScaleIcon,
  SearchIcon,
  WalletIcon,
} from "lucide-react"
import { createColumnHelper } from "@tanstack/react-table"

import { queryStaleTimes } from "@/lib/query-config"
import { financeBalancesService } from "@/services/finance-balances.service"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { JalaliRangeEditor } from "@workspace/ui/components/filters/jalali-range-editor"
import { PriceEditor } from "@workspace/ui/components/filters/price-editor"
import type { FilterField } from "@workspace/ui/components/filters/filters-types"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"
import { TomanIcon } from "@workspace/ui/components/toman-icon"

import { useAuthStore } from "@/lib/stores/auth.store"

import {
  balanceStatusDotClass,
  balanceStatusLabels,
  financeUser,
  type BalanceStatus,
  type SellerBalance,
} from "../../_data/finance"
import {
  FinanceAmount,
  FinanceSortButton,
  FinanceStackedDots,
  FinanceTable,
  FinanceUserCell,
  financeToDateValue,
  financeNumberFormatter,
  type FinanceTableFeatures,
} from "../../_components/finance-table"

const BALANCE_STATUSES: BalanceStatus[] = ["normal", "held", "indebted"]

const columnLabels: Record<string, string> = {
  user: "کاربر",
  opening: "مانده ابتدای دوره",
  credits: "بدهکار (واریز به فروشنده)",
  debits: "بستانکار (کسورات)",
  adjustments: "تعدیلات",
  closing: "مانده پایان دوره",
  status: "وضعیت",
  lastActivityAt: "آخرین فعالیت",
}

const SORT_IDS = ["closing", "lastActivityAt"] as const

/** Signed Toman amount: green when positive, red when negative. */
function SignedAmount({ value }: { value: number }) {
  return (
    <span
      className={`inline-flex items-center gap-1 tabular-nums ${
        value < 0 ? "text-destructive" : ""
      }`}
    >
      {value < 0 ? "−" : ""}
      {toFaNumber(Math.abs(value))}
      <TomanIcon className="size-3.5 text-muted-foreground" />
    </span>
  )
}

const BALANCE_FILTER_FIELDS: FilterField[] = [
  {
    id: "q",
    label: "جستجو",
    type: "text",
    operators: [{ value: "contains", label: "شامل" }],
    defaultOperator: "contains",
    placeholder: "کاربر یا شناسه…",
    icon: <SearchIcon className="size-4" />,
  },
  {
    id: "status",
    label: "وضعیت",
    type: "select",
    options: BALANCE_STATUSES.map((value) => ({
      value,
      label: balanceStatusLabels[value],
      icon: (
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${balanceStatusDotClass[value]}`}
        />
      ),
    })),
    searchable: false,
    renderValue: ({ options }) => (
      <FinanceStackedDots
        options={options}
        dotOf={(value) =>
          (balanceStatusDotClass as Record<string, string>)[value] ??
          "bg-muted-foreground"
        }
        empty="همه"
      />
    ),
    icon: <CircleDotIcon className="size-4" />,
  },
  {
    id: "date",
    label: "آخرین فعالیت",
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
    id: "closing",
    label: "مانده پایان دوره",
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
        typeof v === "number"
          ? financeNumberFormatter.format(v)
          : operator
            ? "0"
            : "∞"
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

const SINGLE_RULE_FIELDS = ["q", "status", "date", "closing"]

const closingOf = (row: SellerBalance) =>
  row.opening + row.credits - row.debits + row.adjustments

const columnHelper = createColumnHelper<FinanceTableFeatures, SellerBalance>()

function LedgerAction({ item }: { item: SellerBalance }) {
  // Session-only placeholder until the real statement endpoint exists.
  const canManage = useAuthStore((s) => s.permissions.includes("finance.view"))
  if (!canManage) return <span className="text-muted-foreground">-</span>
  return (
    <Button
      variant="ghost"
      size="sm"
      type="button"
      onClick={() => {
        window.location.href = `/finance/transactions?q=${encodeURIComponent(
          financeUser(item.userIndex).phone
        )}`
      }}
    >
      گردش حساب
    </Button>
  )
}

function toExportRows(list: SellerBalance[]) {
  return list.map((b) => {
    const user = financeUser(b.userIndex)
    return {
      شناسه: b.id,
      کاربر: user.name,
      "شماره موبایل": user.phone,
      "مانده ابتدای دوره (تومان)": b.opening,
      "بدهکار (تومان)": b.credits,
      "بستانکار (تومان)": b.debits,
      "تعدیلات (تومان)": b.adjustments,
      "مانده پایان دوره (تومان)": closingOf(b),
      وضعیت: balanceStatusLabels[b.status],
      "آخرین فعالیت": formatDate(b.lastActivityAt, "yyyy/MM/dd HH:mm"),
    }
  })
}

export function BalancesTable() {
  const { data: sellerBalances } = useSuspenseQuery({
    queryKey: ["finance", "balances", "list"],
    queryFn: () => financeBalancesService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor((row) => financeUser(row.userIndex).name, {
          id: "user",
          header: "کاربر",
          cell: ({ row }) => {
            const user = financeUser(row.original.userIndex)
            return (
              <FinanceUserCell
                userId={user.id}
                name={user.name}
                phone={user.phone}
                status={user.status}
              />
            )
          },
        }),
        columnHelper.accessor("opening", {
          header: "مانده ابتدای دوره",
          cell: ({ row }) => <SignedAmount value={row.original.opening} />,
        }),
        columnHelper.accessor("credits", {
          header: "بدهکار (واریز)",
          cell: ({ row }) => <FinanceAmount value={row.original.credits} />,
        }),
        columnHelper.accessor("debits", {
          header: "بستانکار (کسور)",
          cell: ({ row }) => <FinanceAmount value={row.original.debits} />,
        }),
        columnHelper.accessor("adjustments", {
          header: "تعدیلات",
          cell: ({ row }) =>
            row.original.adjustments !== 0 ? (
              <SignedAmount value={row.original.adjustments} />
            ) : (
              <span className="text-muted-foreground">-</span>
            ),
        }),
        columnHelper.accessor((row) => closingOf(row), {
          id: "closing",
          header: ({ column }) => (
            <FinanceSortButton column={column} label="مانده پایان دوره" />
          ),
          cell: ({ row }) => (
            <span className="font-medium">
              <SignedAmount value={closingOf(row.original)} />
            </span>
          ),
        }),
        columnHelper.accessor((row) => balanceStatusLabels[row.status], {
          id: "status",
          header: "وضعیت",
          cell: ({ row }) => (
            <Badge variant="outline">
              <span
                aria-hidden="true"
                className={`size-2 shrink-0 rounded-full ${balanceStatusDotClass[row.original.status]}`}
              />
              {balanceStatusLabels[row.original.status]}
            </Badge>
          ),
        }),
        columnHelper.accessor("lastActivityAt", {
          header: ({ column }) => (
            <FinanceSortButton column={column} label="آخرین فعالیت" />
          ),
          cell: ({ row }) => (
            <span className="whitespace-nowrap tabular-nums">
              {formatDate(row.original.lastActivityAt, "yyyy/MM/dd")}
            </span>
          ),
        }),
        columnHelper.display({
          id: "actions",
          header: "",
          cell: ({ row }) => <LedgerAction item={row.original} />,
        }),
      ]),
    []
  )

  const kpi = React.useMemo(() => {
    const rows = sellerBalances
    const count = (s: BalanceStatus) =>
      toFaNumber(rows.filter((b) => b.status === s).length)
    const net = rows.reduce((sum, b) => sum + closingOf(b), 0)
    return [
      {
        label: "عادی",
        value: count("normal"),
        dot: balanceStatusDotClass.normal,
        icon: <CircleCheckIcon aria-hidden="true" />,
      },
      {
        label: "مسدود",
        value: count("held"),
        dot: balanceStatusDotClass.held,
        icon: <CircleDotIcon aria-hidden="true" />,
      },
      {
        label: "بدهکار",
        value: count("indebted"),
        dot: balanceStatusDotClass.indebted,
        icon: <ScaleIcon aria-hidden="true" />,
      },
      {
        label: "خالص مانده کل",
        icon: <WalletIcon aria-hidden="true" />,
        value: <FinanceAmount value={net} />,
        dot: "bg-primary",
      },
    ]
  }, [sellerBalances])

  return (
    <FinanceTable<SellerBalance>
      data={sellerBalances}
      columns={columns}
      itemLabel="مانده"
      fields={BALANCE_FILTER_FIELDS}
      statusValues={BALANCE_STATUSES}
      dateFieldId="date"
      amountFieldId="closing"
      singleRuleFields={SINGLE_RULE_FIELDS}
      sortIds={SORT_IDS}
      defaultSort="lastActivityAt"
      hideableColumns={columnLabels}
      statusOf={(row) => row.status}
      facetOf={() => ""}
      dateOf={(row) => row.lastActivityAt}
      amountOf={(row) => closingOf(row)}
      searchOf={(row) => {
        const user = financeUser(row.userIndex)
        return `${user.name} ${user.phone} ${user.id} ${row.id}`
      }}
      kpi={kpi}
      minWidth="min-w-260"
      exportTitle="خروجی مانده حساب‌ها"
      exportSheet="مانده‌ها"
      exportJsonKey="balances"
      exportSlug="balances"
      exportAllLabel="همه حساب‌ها"
      toExportRows={toExportRows}
      emptyTitle="حسابی یافت نشد."
      emptyDescription="فیلترهای فعلی نتیجه‌ای ندارند - عبارت جستجو را تغییر دهید یا فیلترها را پاک کنید."
    />
  )
}
