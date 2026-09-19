"use client"

import * as React from "react"
import {
  BanknoteIcon,
  CalendarIcon,
  CircleCheckIcon,
  CircleDotIcon,
  LoaderCircleIcon,
  CircleXIcon,
  SearchIcon,
} from "lucide-react"
import { createColumnHelper } from "@tanstack/react-table"
import { useSuspenseQuery } from "@tanstack/react-query"

import { queryStaleTimes } from "@/lib/query-config"
import { financePaymentRequestsService } from "@/services/finance-payment-requests.service"

import { Badge } from "@workspace/ui/components/badge"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { JalaliRangeEditor } from "@workspace/ui/components/filters/jalali-range-editor"
import { PriceEditor } from "@workspace/ui/components/filters/price-editor"
import type { FilterField } from "@workspace/ui/components/filters/filters-types"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"

import {
  financeUser,
  paymentRequestStatusDotClass,
  paymentRequestStatusLabels,
  type PaymentRequest,
  type PaymentRequestStatus,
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

const PAYMENT_STATUSES: PaymentRequestStatus[] = [
  "pending",
  "completed",
  "failed",
  "cancelled",
]

const columnLabels: Record<string, string> = {
  user: "کاربر",
  amount: "مبلغ",
  description: "توضیح",
  refId: "شناسه مرجع",
  status: "وضعیت",
  createdAt: "تاریخ",
}

const SORT_IDS = ["user", "amount", "createdAt"] as const

const PAYMENT_FILTER_FIELDS: FilterField[] = [
  {
    id: "q",
    label: "جستجو",
    type: "text",
    operators: [{ value: "contains", label: "شامل" }],
    defaultOperator: "contains",
    placeholder: "کاربر، توضیح یا شناسه مرجع…",
    icon: <SearchIcon className="size-4" />,
  },
  {
    id: "status",
    label: "وضعیت",
    type: "select",
    options: PAYMENT_STATUSES.map((value) => ({
      value,
      label: paymentRequestStatusLabels[value],
      icon: (
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${paymentRequestStatusDotClass[value]}`}
        />
      ),
    })),
    searchable: false,
    renderValue: ({ options }) => (
      <FinanceStackedDots
        options={options}
        dotOf={(value) =>
          (paymentRequestStatusDotClass as Record<string, string>)[value] ??
          "bg-muted-foreground"
        }
        empty="همه"
      />
    ),
    icon: <CircleDotIcon className="size-4" />,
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

const SINGLE_RULE_FIELDS = ["q", "status", "date", "amount"]

function Money({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 tabular-nums">
      {toFaNumber(value)}
      <TomanIcon className="size-3.5 text-muted-foreground" />
    </span>
  )
}

const columnHelper = createColumnHelper<FinanceTableFeatures, PaymentRequest>()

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
  columnHelper.accessor("amount", {
    header: ({ column }) => <FinanceSortButton column={column} label="مبلغ" />,
    cell: ({ row }) => <FinanceAmount value={row.original.amount} />,
  }),
  columnHelper.accessor((row) => row.description ?? "", {
    id: "description",
    header: "توضیح",
    cell: ({ row }) => (
      <span className="block max-w-40 truncate text-muted-foreground">
        {row.original.description ?? "-"}
      </span>
    ),
  }),
  columnHelper.accessor((row) => row.refId ?? "", {
    id: "refId",
    header: "شناسه مرجع",
    cell: ({ row }) => (
      <span
        dir="ltr"
        className="font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums"
      >
        {row.original.refId ?? "-"}
      </span>
    ),
  }),
  columnHelper.accessor((row) => paymentRequestStatusLabels[row.status], {
    id: "status",
    header: "وضعیت",
    cell: ({ row }) => (
      <Badge variant="outline">
        <span
          aria-hidden="true"
          className={`size-2 shrink-0 rounded-full ${paymentRequestStatusDotClass[row.original.status]}`}
        />
        {paymentRequestStatusLabels[row.original.status]}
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

function toExportRows(list: PaymentRequest[]) {
  return list.map((p) => {
    const user = financeUser(p.userIndex)
    return {
      شناسه: p.id,
      کاربر: user.name,
      "شماره موبایل": user.phone,
      "مبلغ (تومان)": p.amount,
      توضیح: p.description ?? "",
      "شناسه مرجع": p.refId ?? "",
      وضعیت: paymentRequestStatusLabels[p.status],
      تاریخ: formatDate(p.createdAt, "yyyy/MM/dd HH:mm"),
    }
  })
}

export function PaymentRequestsTable() {
  const { data: paymentRequests } = useSuspenseQuery({
    queryKey: ["finance", "payment-requests", "list"],
    queryFn: () => financePaymentRequestsService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const kpi = React.useMemo(() => {
    const count = (s: PaymentRequestStatus) =>
      toFaNumber(paymentRequests.filter((p) => p.status === s).length)
    return [
      {
        label: "در انتظار",
        value: count("pending"),
        dot: paymentRequestStatusDotClass.pending,
        icon: <LoaderCircleIcon aria-hidden="true" />,
      },
      {
        label: "تکمیل‌شده",
        value: count("completed"),
        dot: paymentRequestStatusDotClass.completed,
        icon: <CircleCheckIcon aria-hidden="true" />,
      },
      {
        label: "ناموفق",
        value: count("failed"),
        dot: paymentRequestStatusDotClass.failed,
        icon: <CircleXIcon aria-hidden="true" />,
      },
      {
        label: "مجموع مبالغ موفق",
        icon: <BanknoteIcon aria-hidden="true" />,
        value: (
          <Money
            value={paymentRequests
              .filter((p) => p.status === "completed")
              .reduce((sum, p) => sum + p.amount, 0)}
          />
        ),
        dot: "bg-sky-500",
      },
    ]
  }, [paymentRequests])

  return (
    <FinanceTable<PaymentRequest>
      data={paymentRequests}
      columns={columns}
      itemLabel="درخواست"
      fields={PAYMENT_FILTER_FIELDS}
      statusValues={PAYMENT_STATUSES}
      dateFieldId="date"
      amountFieldId="amount"
      singleRuleFields={SINGLE_RULE_FIELDS}
      sortIds={SORT_IDS}
      defaultSort="createdAt"
      hideableColumns={columnLabels}
      statusOf={(row) => row.status}
      dateOf={(row) => row.createdAt}
      amountOf={(row) => row.amount}
      searchOf={(row) => {
        const user = financeUser(row.userIndex)
        return `${user.name} ${user.phone} ${row.description ?? ""} ${row.refId ?? ""} ${row.id}`
      }}
      kpi={kpi}
      minWidth="min-w-220"
      exportTitle="خروجی درخواست‌های پرداخت"
      exportSheet="درخواست‌ها"
      exportJsonKey="payment-requests"
      exportSlug="payment-requests"
      exportAllLabel="همه درخواست‌ها"
      toExportRows={toExportRows}
      emptyTitle="درخواستی یافت نشد."
      emptyDescription="فیلترهای فعلی نتیجه‌ای ندارند - عبارت جستجو را تغییر دهید یا فیلترها را پاک کنید."
    />
  )
}
