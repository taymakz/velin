"use client"

import * as React from "react"
import {
  ArrowDownToLineIcon,
  CalendarIcon,
  CircleCheckIcon,
  CircleDotIcon,
  Landmark,
  LoaderCircleIcon,
  SearchIcon,
} from "lucide-react"
import { createColumnHelper } from "@tanstack/react-table"
import { useSuspenseQuery } from "@tanstack/react-query"

import { queryStaleTimes } from "@/lib/query-config"
import { financeWithdrawalsService } from "@/services/finance-withdrawals.service"

import { Badge } from "@workspace/ui/components/badge"
import { BankLogo } from "@workspace/ui/components/bank-logo"
import { Button } from "@workspace/ui/components/button"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { JalaliRangeEditor } from "@workspace/ui/components/filters/jalali-range-editor"
import { PriceEditor } from "@workspace/ui/components/filters/price-editor"
import type { FilterField } from "@workspace/ui/components/filters/filters-types"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"

import { useAuthStore } from "@/lib/stores/auth.store"

import {
  bankName,
  financeUser,
  maskCard,
  withdrawalStatusDotClass,
  withdrawalStatusLabels,
  type Withdrawal,
  type WithdrawalStatus,
} from "../../_data/finance"
import { iranianBanks } from "@workspace/ui/lib/iranian-bank"
import {
  FinanceAmount,
  FinanceBankFilterValue,
  FinanceSortButton,
  FinanceStackedDots,
  FinanceTable,
  FinanceUserCell,
  financeNumberFormatter,
  financeToDateValue,
  type FinanceTableFeatures,
} from "../../_components/finance-table"
import {
  WithdrawalReviewDialog,
  type WithdrawalPatch,
} from "../../_components/finance-dialogs"

const WITHDRAWAL_STATUSES: WithdrawalStatus[] = [
  "pending",
  "processing",
  "completed",
  "failed",
  "cancelled",
  "rejected",
]

const columnLabels: Record<string, string> = {
  user: "کاربر",
  amount: "مبلغ",
  cardNumber: "شماره کارت",
  bank: "بانک",
  status: "وضعیت",
  createdAt: "تاریخ",
}

const SORT_IDS = ["user", "amount", "createdAt"] as const

const WITHDRAWAL_FILTER_FIELDS: FilterField[] = [
  {
    id: "q",
    label: "جستجو",
    type: "text",
    operators: [{ value: "contains", label: "شامل" }],
    defaultOperator: "contains",
    placeholder: "کاربر، کارت یا شناسه…",
    icon: <SearchIcon className="size-4" />,
  },
  {
    id: "status",
    label: "وضعیت",
    type: "select",
    options: WITHDRAWAL_STATUSES.map((value) => ({
      value,
      label: withdrawalStatusLabels[value],
      icon: (
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${withdrawalStatusDotClass[value]}`}
        />
      ),
    })),
    searchable: false,
    renderValue: ({ options }) => (
      <FinanceStackedDots
        options={options}
        dotOf={(value) =>
          (withdrawalStatusDotClass as Record<string, string>)[value] ??
          "bg-muted-foreground"
        }
        empty="همه"
      />
    ),
    icon: <CircleDotIcon className="size-4" />,
  },
  {
    id: "bank",
    label: "بانک",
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

const SINGLE_RULE_FIELDS = ["q", "status", "bank", "date", "amount"]

const BANK_FACET = {
  param: "bank",
  values: iranianBanks.map((b) => b.id),
}

function Money({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 tabular-nums">
      {toFaNumber(value)}
      <TomanIcon className="size-3.5 text-muted-foreground" />
    </span>
  )
}

const columnHelper = createColumnHelper<FinanceTableFeatures, Withdrawal>()

function ReviewAction({
  item,
  onSave,
}: {
  item: Withdrawal
  onSave: (id: string, patch: WithdrawalPatch) => void
}) {
  const canManage = useAuthStore((s) =>
    s.permissions.includes("finance.withdraw.manage")
  )
  const [open, setOpen] = React.useState(false)
  if (!canManage) return <span className="text-muted-foreground">-</span>
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        type="button"
        onClick={() => setOpen(true)}
      >
        بررسی
      </Button>
      <WithdrawalReviewDialog
        item={item}
        open={open}
        onOpenChange={setOpen}
        onSave={(patch) => onSave(item.id, patch)}
      />
    </>
  )
}

function toExportRows(list: Withdrawal[]) {
  return list.map((w) => {
    const user = financeUser(w.userIndex)
    return {
      شناسه: w.id,
      کاربر: user.name,
      "شماره موبایل": user.phone,
      "مبلغ (تومان)": w.amount,
      "شماره کارت": w.cardNumber,
      بانک: bankName(w.bankId),
      وضعیت: withdrawalStatusLabels[w.status],
      تاریخ: formatDate(w.createdAt, "yyyy/MM/dd HH:mm"),
    }
  })
}

export function WithdrawalsTable() {
  const { data: withdrawals } = useSuspenseQuery({
    queryKey: ["finance", "withdrawals", "list"],
    queryFn: () => financeWithdrawalsService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  // Session-only status edits until the real review endpoint exists.
  const [patches, setPatches] = React.useState<Record<string, WithdrawalPatch>>(
    {}
  )

  const data = React.useMemo<Withdrawal[]>(
    () =>
      withdrawals.map((w) => {
        const patch = patches[w.id]
        if (!patch) return w
        return {
          ...w,
          status: patch.status ?? w.status,
          bankTransactionId: patch.bankTransactionId ?? w.bankTransactionId,
          bankFee: patch.bankFee ?? w.bankFee,
          rejectReason: patch.rejectReason ?? w.rejectReason,
          adminNote: patch.adminNote ?? w.adminNote,
          completedAt: patch.completedAt ?? w.completedAt,
        }
      }),
    [patches, withdrawals]
  )

  const handleSave = React.useCallback((id: string, patch: WithdrawalPatch) => {
    setPatches((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }))
  }, [])

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor((row) => financeUser(row.userIndex).name, {
          id: "user",
          header: ({ column }) => (
            <FinanceSortButton column={column} label="کاربر" />
          ),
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
          header: ({ column }) => (
            <FinanceSortButton column={column} label="مبلغ" />
          ),
          cell: ({ row }) => (
            <div className="flex min-w-0 flex-col">
              <FinanceAmount value={row.original.amount} />
              {row.original.bankFee != null && row.original.bankFee > 0 ? (
                <span className="text-xss text-muted-foreground tabular-nums">
                  کارمزد: {financeNumberFormatter.format(row.original.bankFee)}
                </span>
              ) : null}
            </div>
          ),
        }),
        columnHelper.accessor("cardNumber", {
          header: "شماره کارت",
          cell: ({ row }) => (
            <span
              dir="ltr"
              className="font-mono whitespace-nowrap tabular-nums"
            >
              {maskCard(row.original.cardNumber)}
            </span>
          ),
        }),
        columnHelper.accessor((row) => bankName(row.bankId), {
          id: "bank",
          header: "بانک",
          cell: ({ row }) => (
            <span className="flex items-center gap-2 whitespace-nowrap text-muted-foreground">
              <BankLogo bankId={row.original.bankId} />
              {bankName(row.original.bankId)}
            </span>
          ),
        }),
        columnHelper.accessor((row) => withdrawalStatusLabels[row.status], {
          id: "status",
          header: "وضعیت",
          cell: ({ row }) => (
            <Badge variant="outline">
              <span
                aria-hidden="true"
                className={`size-2 shrink-0 rounded-full ${withdrawalStatusDotClass[row.original.status]}`}
              />
              {withdrawalStatusLabels[row.original.status]}
            </Badge>
          ),
        }),
        columnHelper.accessor("createdAt", {
          header: ({ column }) => (
            <FinanceSortButton column={column} label="تاریخ" />
          ),
          cell: ({ row }) => (
            <span className="whitespace-nowrap tabular-nums">
              {formatDate(row.original.createdAt, "yyyy/MM/dd")}
            </span>
          ),
        }),
        columnHelper.display({
          id: "actions",
          header: "",
          cell: ({ row }) => (
            <ReviewAction item={row.original} onSave={handleSave} />
          ),
        }),
      ]),
    [handleSave]
  )

  const kpi = React.useMemo(() => {
    const count = (s: WithdrawalStatus) =>
      toFaNumber(data.filter((w) => w.status === s).length)
    const pendingSum = data
      .filter((w) => w.status === "pending" || w.status === "processing")
      .reduce((sum, w) => sum + w.amount, 0)
    return [
      {
        label: "در انتظار",
        value: count("pending"),
        dot: withdrawalStatusDotClass.pending,
        icon: <LoaderCircleIcon aria-hidden="true" />,
      },
      {
        label: "در حال پردازش",
        value: count("processing"),
        dot: withdrawalStatusDotClass.processing,
        icon: <ArrowDownToLineIcon aria-hidden="true" />,
      },
      {
        label: "تکمیل‌شده",
        value: count("completed"),
        dot: withdrawalStatusDotClass.completed,
        icon: <CircleCheckIcon aria-hidden="true" />,
      },
      {
        label: "مبلغ در صف",
        icon: <Landmark aria-hidden="true" />,
        value: <Money value={pendingSum} />,
        dot: "bg-sky-500",
      },
    ]
  }, [data])

  return (
    <FinanceTable<Withdrawal>
      data={data}
      columns={columns}
      itemLabel="درخواست"
      fields={WITHDRAWAL_FILTER_FIELDS}
      statusValues={WITHDRAWAL_STATUSES}
      facet={BANK_FACET}
      dateFieldId="date"
      amountFieldId="amount"
      singleRuleFields={SINGLE_RULE_FIELDS}
      sortIds={SORT_IDS}
      defaultSort="createdAt"
      hideableColumns={columnLabels}
      statusOf={(row) => row.status}
      facetOf={(row) => row.bankId ?? ""}
      dateOf={(row) => row.createdAt}
      amountOf={(row) => row.amount}
      searchOf={(row) => {
        const user = financeUser(row.userIndex)
        return `${user.name} ${user.phone} ${row.cardNumber} ${row.id} ${row.bankTransactionId ?? ""}`
      }}
      kpi={kpi}
      minWidth="min-w-240"
      exportTitle="خروجی درخواست‌های برداشت"
      exportSheet="برداشت‌ها"
      exportJsonKey="withdrawals"
      exportSlug="withdrawals"
      exportAllLabel="همه درخواست‌ها"
      toExportRows={toExportRows}
      emptyTitle="درخواستی یافت نشد."
      emptyDescription="فیلترهای فعلی نتیجه‌ای ندارند - عبارت جستجو را تغییر دهید یا فیلترها را پاک کنید."
    />
  )
}
