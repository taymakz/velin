"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"
import {
  CalendarIcon,
  CircleCheckIcon,
  CircleDotIcon,
  CircleXIcon,
  ClockIcon,
  CreditCardIcon,
  Landmark,
  SearchIcon,
} from "lucide-react"
import { createColumnHelper } from "@tanstack/react-table"

import { queryStaleTimes } from "@/lib/query-config"
import { financeCardsService } from "@/services/finance-cards.service"

import { Badge } from "@workspace/ui/components/badge"
import { BankLogo } from "@workspace/ui/components/bank-logo"
import { Button } from "@workspace/ui/components/button"
import { JalaliRangeEditor } from "@workspace/ui/components/filters/jalali-range-editor"
import type { FilterField } from "@workspace/ui/components/filters/filters-types"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"

import { useAuthStore } from "@/lib/stores/auth.store"

import {
  bankCardStatusDotClass,
  bankCardStatusLabels,
  bankName,
  financeUser,
  maskCard,
  type BankCard,
  type BankCardStatus,
} from "../../_data/finance"
import {
  FinanceBankFilterValue,
  FinanceSortButton,
  FinanceStackedDots,
  FinanceTable,
  FinanceUserCell,
  financeToDateValue,
  type FinanceTableFeatures,
} from "../../_components/finance-table"
import { iranianBanks } from "@workspace/ui/lib/iranian-bank"
import { CardReviewDialog } from "../../_components/finance-dialogs"

const CARD_STATUSES: BankCardStatus[] = ["pending", "verified", "rejected"]

const columnLabels: Record<string, string> = {
  user: "کاربر",
  cardNumber: "شماره کارت",
  cardHolderName: "صاحب کارت",
  bank: "بانک",
  status: "وضعیت",
  createdAt: "تاریخ",
}

const SORT_IDS = ["user", "createdAt"] as const

const CARD_FILTER_FIELDS: FilterField[] = [
  {
    id: "q",
    label: "جستجو",
    type: "text",
    operators: [{ value: "contains", label: "شامل" }],
    defaultOperator: "contains",
    placeholder: "کاربر، کارت یا صاحب کارت…",
    icon: <SearchIcon className="size-4" />,
  },
  {
    id: "status",
    label: "وضعیت",
    type: "select",
    options: CARD_STATUSES.map((value) => ({
      value,
      label: bankCardStatusLabels[value],
      icon: (
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${bankCardStatusDotClass[value]}`}
        />
      ),
    })),
    searchable: false,
    renderValue: ({ options }) => (
      <FinanceStackedDots
        options={options}
        dotOf={(value) =>
          (bankCardStatusDotClass as Record<string, string>)[value] ??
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
]

const SINGLE_RULE_FIELDS = ["q", "status", "bank", "date"]

const BANK_FACET = {
  param: "bank",
  values: iranianBanks.map((b) => b.id),
}

const columnHelper = createColumnHelper<FinanceTableFeatures, BankCard>()

function ReviewAction({
  item,
  onVerify,
  onReject,
  onDelete,
}: {
  item: BankCard
  onVerify: (id: string) => void
  onReject: (id: string, reason: string) => void
  onDelete: (id: string) => void
}) {
  const canManage = useAuthStore((s) =>
    s.permissions.includes("finance.card.manage")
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
      <CardReviewDialog
        item={item}
        open={open}
        onOpenChange={setOpen}
        onVerify={() => onVerify(item.id)}
        onReject={(reason) => onReject(item.id, reason)}
        onDelete={() => onDelete(item.id)}
      />
    </>
  )
}

function toExportRows(list: BankCard[]) {
  return list.map((c) => {
    const user = financeUser(c.userIndex)
    return {
      شناسه: c.id,
      کاربر: user.name,
      "شماره موبایل": user.phone,
      "شماره کارت": c.cardNumber,
      "صاحب کارت": c.cardHolderName,
      بانک: bankName(c.bankId),
      وضعیت: bankCardStatusLabels[c.status],
      تاریخ: formatDate(c.createdAt, "yyyy/MM/dd HH:mm"),
    }
  })
}

export function CardsTable() {
  const { data: bankCards } = useSuspenseQuery({
    queryKey: ["finance", "cards", "list"],
    queryFn: () => financeCardsService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  // Session-only review state until the real verify endpoint exists.
  const [patches, setPatches] = React.useState<
    Record<string, Partial<BankCard>>
  >({})
  const [deletedIds, setDeletedIds] = React.useState<Set<string>>(new Set())

  const data = React.useMemo<BankCard[]>(() => {
    // Single pass: filter and patch-merge combined.
    const result: BankCard[] = []
    for (const c of bankCards) {
      if (deletedIds.has(c.id)) continue
      const patch = patches[c.id]
      result.push(patch ? { ...c, ...patch } : c)
    }
    return result
  }, [bankCards, patches, deletedIds])

  const handleVerify = React.useCallback((id: string) => {
    setPatches((prev) => ({
      ...prev,
      [id]: {
        status: "verified",
        rejectReason: null,
        reviewedAt: new Date(),
      },
    }))
  }, [])

  const handleReject = React.useCallback((id: string, reason: string) => {
    setPatches((prev) => ({
      ...prev,
      [id]: {
        status: "rejected",
        rejectReason: reason,
        reviewedAt: new Date(),
      },
    }))
  }, [])

  const handleDelete = React.useCallback((id: string) => {
    setDeletedIds((prev) => new Set(prev).add(id))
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
        columnHelper.accessor("cardHolderName", {
          header: "صاحب کارت",
          cell: ({ row }) => (
            <span className="whitespace-nowrap">
              {row.original.cardHolderName}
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
        columnHelper.accessor((row) => bankCardStatusLabels[row.status], {
          id: "status",
          header: "وضعیت",
          cell: ({ row }) => (
            <Badge variant="outline">
              <span
                aria-hidden="true"
                className={`size-2 shrink-0 rounded-full ${bankCardStatusDotClass[row.original.status]}`}
              />
              {bankCardStatusLabels[row.original.status]}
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
            <ReviewAction
              item={row.original}
              onVerify={handleVerify}
              onReject={handleReject}
              onDelete={handleDelete}
            />
          ),
        }),
      ]),
    [handleVerify, handleReject, handleDelete]
  )

  const kpi = React.useMemo(() => {
    const count = (s: BankCardStatus) =>
      toFaNumber(data.filter((c) => c.status === s).length)
    return [
      {
        label: "در انتظار بررسی",
        value: count("pending"),
        dot: bankCardStatusDotClass.pending,
        icon: <ClockIcon aria-hidden="true" />,
      },
      {
        label: "تأیید شده",
        value: count("verified"),
        dot: bankCardStatusDotClass.verified,
        icon: <CircleCheckIcon aria-hidden="true" />,
      },
      {
        label: "رد شده",
        value: count("rejected"),
        dot: bankCardStatusDotClass.rejected,
        icon: <CircleXIcon aria-hidden="true" />,
      },
      {
        label: "مجموع کارت‌ها",
        value: toFaNumber(data.length),
        icon: <CreditCardIcon aria-hidden="true" />,
      },
    ]
  }, [data])

  return (
    <FinanceTable<BankCard>
      data={data}
      columns={columns}
      itemLabel="کارت"
      fields={CARD_FILTER_FIELDS}
      statusValues={CARD_STATUSES}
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
      amountOf={() => 0}
      searchOf={(row) => {
        const user = financeUser(row.userIndex)
        return `${user.name} ${user.phone} ${row.cardNumber} ${row.cardHolderName} ${row.id}`
      }}
      kpi={kpi}
      minWidth="min-w-220"
      exportTitle="خروجی کارت‌های بانکی"
      exportSheet="کارت‌ها"
      exportJsonKey="cards"
      exportSlug="bank-cards"
      exportAllLabel="همه کارت‌ها"
      toExportRows={toExportRows}
      emptyTitle="کارتی یافت نشد."
      emptyDescription="فیلترهای فعلی نتیجه‌ای ندارند - عبارت جستجو را تغییر دهید یا فیلترها را پاک کنید."
    />
  )
}
