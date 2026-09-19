"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"
import {
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  CalendarIcon,
  CircleDotIcon,
  ReceiptTextIcon,
  ScaleIcon,
  SearchIcon,
  ShapesIcon,
} from "lucide-react"
import { createColumnHelper } from "@tanstack/react-table"

import { queryStaleTimes } from "@/lib/query-config"
import { financeTransactionsService } from "@/services/finance-transactions.service"

import { Badge } from "@workspace/ui/components/badge"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { JalaliRangeEditor } from "@workspace/ui/components/filters/jalali-range-editor"
import { PriceEditor } from "@workspace/ui/components/filters/price-editor"
import type { FilterField } from "@workspace/ui/components/filters/filters-types"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"

import {
  financeUser,
  txStatusDotClass,
  txStatusLabels,
  txTypeDotClass,
  txTypeLabels,
  type FinanceTransaction,
  type TxStatus,
  type TxType,
} from "../../_data/finance"
import {
  FinanceAmount,
  FinanceSortButton,
  FinanceStackedDots,
  FinanceTable,
  FinanceUserCell,
  financeNumberFormatter,
  financeToDateValue,
  type FinanceTableFeatures,
} from "../../_components/finance-table"

const TX_TYPES: TxType[] = [
  "deposit",
  "order_payment",
  "refund",
  "gift",
  "adjustment",
  "withdrawal",
]

const TX_STATUSES: TxStatus[] = ["completed", "pending", "failed", "reversed"]

const columnLabels: Record<string, string> = {
  user: "کاربر",
  type: "نوع",
  amount: "مبلغ",
  balanceAfter: "مانده بعد",
  status: "وضعیت",
  createdAt: "تاریخ",
}

const SORT_IDS = ["user", "amount", "balanceAfter", "createdAt"] as const

const TRANSACTION_FILTER_FIELDS: FilterField[] = [
  {
    id: "q",
    label: "جستجو",
    type: "text",
    operators: [{ value: "contains", label: "شامل" }],
    defaultOperator: "contains",
    placeholder: "کاربر، موبایل یا توضیح…",
    icon: <SearchIcon className="size-4" />,
  },
  {
    id: "status",
    label: "وضعیت",
    type: "select",
    options: TX_STATUSES.map((value) => ({
      value,
      label: txStatusLabels[value],
      icon: (
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${txStatusDotClass[value]}`}
        />
      ),
    })),
    searchable: false,
    renderValue: ({ options }) => (
      <FinanceStackedDots
        options={options}
        dotOf={(value) =>
          (txStatusDotClass as Record<string, string>)[value] ??
          "bg-muted-foreground"
        }
        empty="همه"
      />
    ),
    icon: <CircleDotIcon className="size-4" />,
  },
  {
    id: "type",
    label: "نوع تراکنش",
    type: "select",
    options: TX_TYPES.map((value) => ({
      value,
      label: txTypeLabels[value],
      icon: (
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${txTypeDotClass[value]}`}
        />
      ),
    })),
    searchable: false,
    renderValue: ({ options }) => (
      <FinanceStackedDots
        options={options}
        dotOf={(value) =>
          (txTypeDotClass as Record<string, string>)[value] ??
          "bg-muted-foreground"
        }
        empty="همه"
      />
    ),
    icon: <ShapesIcon className="size-4" />,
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
    id: "amount",
    label: "مبلغ",
    type: "number",
    operators: [
      { value: "between", label: "بین", arity: "range" },
      { value: "gt", label: "بیشتر از" },
      { value: "lt", label: "کمتر از" },
    ],
    defaultOperator: "between",
    editor: PriceEditor,
    renderValue: ({ values, operator }) => {
      if (operator?.value === "gt" && typeof values[0] === "number") {
        return (
          <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
            بیشتر از {financeNumberFormatter.format(values[0])}
            <TomanIcon className="size-3" />
          </span>
        )
      }
      if (operator?.value === "lt" && typeof values[0] === "number") {
        return (
          <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
            کمتر از {financeNumberFormatter.format(values[0])}
            <TomanIcon className="size-3" />
          </span>
        )
      }
      const min =
        typeof values[0] === "number"
          ? financeNumberFormatter.format(values[0])
          : "0"
      const max =
        typeof values[1] === "number"
          ? financeNumberFormatter.format(values[1])
          : "∞"
      return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
          {min} تا {max}
          <TomanIcon className="size-3" />
        </span>
      )
    },
    icon: <TomanIcon className="size-4" />,
  },
]

const SINGLE_RULE_FIELDS = ["q", "status", "type", "date", "amount"]

const TYPE_FACET = { param: "type", values: TX_TYPES }

function Money({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 tabular-nums">
      {toFaNumber(value)}
      <TomanIcon className="size-3.5 text-muted-foreground" />
    </span>
  )
}

const columnHelper = createColumnHelper<
  FinanceTableFeatures,
  FinanceTransaction
>()

const columns = columnHelper.columns([
  columnHelper.accessor((row) => financeUser(row.userIndex).name, {
    id: "user",
    header: ({ column }) => <FinanceSortButton column={column} label="کاربر" />,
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
  columnHelper.accessor((row) => txTypeLabels[row.type], {
    id: "type",
    header: "نوع",
    cell: ({ row }) => (
      <span className="flex items-center gap-2 whitespace-nowrap">
        <span
          aria-hidden="true"
          className={`size-2 shrink-0 rounded-full ${txTypeDotClass[row.original.type]}`}
        />
        {txTypeLabels[row.original.type]}
      </span>
    ),
  }),
  columnHelper.accessor("amount", {
    header: ({ column }) => <FinanceSortButton column={column} label="مبلغ" />,
    cell: ({ row }) => (
      <div className="flex min-w-0 flex-col">
        <FinanceAmount value={row.original.amount} signed />
        {row.original.fee != null && row.original.fee > 0 ? (
          <span className="text-xss text-muted-foreground tabular-nums">
            کارمزد: {financeNumberFormatter.format(row.original.fee)}
          </span>
        ) : null}
      </div>
    ),
  }),
  columnHelper.accessor("balanceAfter", {
    header: ({ column }) => (
      <FinanceSortButton column={column} label="مانده بعد" />
    ),
    cell: ({ row }) => (
      <span className="text-xs text-muted-foreground">
        <FinanceAmount value={row.original.balanceAfter} />
      </span>
    ),
  }),
  columnHelper.accessor((row) => txStatusLabels[row.status], {
    id: "status",
    header: "وضعیت",
    cell: ({ row }) => (
      <Badge variant="outline">
        <span
          aria-hidden="true"
          className={`size-2 shrink-0 rounded-full ${txStatusDotClass[row.original.status]}`}
        />
        {txStatusLabels[row.original.status]}
      </Badge>
    ),
  }),
  columnHelper.accessor("createdAt", {
    header: ({ column }) => <FinanceSortButton column={column} label="تاریخ" />,
    cell: ({ row }) => (
      <span className="whitespace-nowrap tabular-nums">
        {formatDate(row.original.createdAt, "yyyy/MM/dd")}
      </span>
    ),
  }),
])

function toExportRows(list: FinanceTransaction[]) {
  return list.map((t) => {
    const user = financeUser(t.userIndex)
    return {
      شناسه: t.id,
      کاربر: user.name,
      "شماره موبایل": user.phone,
      نوع: txTypeLabels[t.type],
      "مبلغ (تومان)": t.amount,
      "مانده بعد (تومان)": t.balanceAfter,
      وضعیت: txStatusLabels[t.status],
      توضیح: t.description,
      تاریخ: formatDate(t.createdAt, "yyyy/MM/dd HH:mm"),
    }
  })
}

export function TransactionsTable() {
  const { data: transactions } = useSuspenseQuery({
    queryKey: ["finance", "transactions", "list"],
    queryFn: () => financeTransactionsService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const inflow = React.useMemo(
    () =>
      transactions
        .filter((t) => t.amount > 0 && t.status === "completed")
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  )
  const outflow = React.useMemo(
    () =>
      transactions
        .filter((t) => t.amount < 0 && t.status === "completed")
        .reduce((sum, t) => sum + Math.abs(t.amount), 0),
    [transactions]
  )

  return (
    <FinanceTable<FinanceTransaction>
      data={transactions}
      columns={columns}
      itemLabel="تراکنش"
      fields={TRANSACTION_FILTER_FIELDS}
      statusValues={TX_STATUSES}
      facet={TYPE_FACET}
      dateFieldId="date"
      amountFieldId="amount"
      singleRuleFields={SINGLE_RULE_FIELDS}
      sortIds={SORT_IDS}
      defaultSort="createdAt"
      hideableColumns={columnLabels}
      statusOf={(row) => row.status}
      facetOf={(row) => row.type}
      dateOf={(row) => row.createdAt}
      amountOf={(row) => Math.abs(row.amount)}
      searchOf={(row) => {
        const user = financeUser(row.userIndex)
        return `${user.name} ${user.phone} ${row.description} ${row.id} ${row.amount}`
      }}
      kpi={[
        {
          label: "ورودی",
          value: <Money value={inflow} />,
          dot: "bg-emerald-500",
          icon: <ArrowDownToLineIcon aria-hidden="true" />,
        },
        {
          label: "خروجی",
          value: <Money value={outflow} />,
          dot: "bg-destructive",
          icon: <ArrowUpFromLineIcon aria-hidden="true" />,
        },
        {
          label: "خالص",
          value: <Money value={inflow - outflow} />,
          dot: "bg-sky-500",
          icon: <ScaleIcon aria-hidden="true" />,
        },
        {
          label: "تعداد تراکنش",
          value: toFaNumber(transactions.length),
          icon: <ReceiptTextIcon aria-hidden="true" />,
        },
      ]}
      minWidth="min-w-220"
      exportTitle="خروجی تراکنش‌ها"
      exportSheet="تراکنش‌ها"
      exportJsonKey="transactions"
      exportSlug="transactions"
      exportAllLabel="همه تراکنش‌ها"
      toExportRows={toExportRows}
      emptyTitle="تراکنشی یافت نشد."
      emptyDescription="فیلترهای فعلی نتیجه‌ای ندارند - عبارت جستجو را تغییر دهید یا فیلترها را پاک کنید."
    />
  )
}
