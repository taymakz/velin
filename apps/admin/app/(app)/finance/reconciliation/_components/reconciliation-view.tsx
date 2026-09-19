"use client"

import * as React from "react"
import { CalendarIcon, CircleDotIcon, SearchIcon } from "lucide-react"

import { ScrollFadeBox } from "@/components/scroll-fade-box"
import { createColumnHelper } from "@tanstack/react-table"
import { useSuspenseQuery } from "@tanstack/react-query"
import { DownloadIcon } from "lucide-react"

import { queryStaleTimes } from "@/lib/query-config"
import { financeReconciliationService } from "@/services/finance-reconciliation.service"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { JalaliRangeEditor } from "@workspace/ui/components/filters/jalali-range-editor"
import { PriceEditor } from "@workspace/ui/components/filters/price-editor"
import type { FilterField } from "@workspace/ui/components/filters/filters-types"
import { KpiGrid } from "@workspace/ui/components/kpi-grid"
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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"

import {
  buildReconReport,
  exportRowsToCsv,
  reconRangeLabels,
  reconStatusDotClass,
  reconStatusLabels,
  type ReconCase,
  type ReconRangeKey,
  type ReconStatus,
} from "../../_data/finance"
import {
  FinanceSortButton,
  FinanceStackedDots,
  FinanceTable,
  financeNumberFormatter,
  financeToDateValue,
  type FinanceTableFeatures,
} from "../../_components/finance-table"

import { KpiStatCard } from "../../../_components/kpi-stat-card"

const RECON_STATUSES: ReconStatus[] = [
  "open",
  "investigating",
  "resolved",
  "written_off",
]

const columnLabels: Record<string, string> = {
  title: "علت و منشأ",
  requestedAmount: "مبلغ",
  receipt: "رسید بانکی",
  status: "وضعیت",
  createdAt: "زمان",
}

const SORT_IDS = ["requestedAmount", "createdAt"] as const

const RECON_FILTER_FIELDS: FilterField[] = [
  {
    id: "q",
    label: "جستجو",
    type: "text",
    operators: [{ value: "contains", label: "شامل" }],
    defaultOperator: "contains",
    placeholder: "عنوان، کد علت یا شناسه…",
    icon: <SearchIcon className="size-4" />,
  },
  {
    id: "status",
    label: "وضعیت",
    type: "select",
    options: RECON_STATUSES.map((value) => ({
      value,
      label: reconStatusLabels[value],
      icon: (
        <span
          aria-hidden="true"
          className={`size-2 rounded-full ${reconStatusDotClass[value]}`}
        />
      ),
    })),
    searchable: false,
    renderValue: ({ options }) => (
      <FinanceStackedDots
        options={options}
        dotOf={(value) =>
          (reconStatusDotClass as Record<string, string>)[value] ??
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
    label: "مبلغ درخواستی",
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

function Money({ value, muted = false }: { value: number; muted?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 tabular-nums ${muted ? "text-muted-foreground" : ""}`}
    >
      {toFaNumber(value)}
      <TomanIcon className="size-3.5 text-muted-foreground" />
    </span>
  )
}

const columnHelper = createColumnHelper<FinanceTableFeatures, ReconCase>()

const queueColumns = columnHelper.columns([
  columnHelper.accessor((row) => `${row.title} ${row.reasonCode}`, {
    id: "title",
    header: "علت و منشأ",
    cell: ({ row }) => (
      <div className="flex min-w-0 flex-col space-y-1">
        <span className="font-medium">{row.original.title}</span>
        <span
          dir="ltr"
          className="text-right font-mono text-xss text-muted-foreground tabular-nums"
        >
          {row.original.reasonCode} · {row.original.entityType}:
          {row.original.entityId}
        </span>
      </div>
    ),
  }),
  columnHelper.accessor("requestedAmount", {
    header: ({ column }) => <FinanceSortButton column={column} label="مبلغ" />,
    cell: ({ row }) => {
      const c = row.original
      return (
        <div className="flex min-w-0 flex-col">
          {c.verifiedAmount == null ? (
            <span className="text-muted-foreground">-</span>
          ) : (
            <Money value={c.verifiedAmount} />
          )}
          {c.verifiedAmount != null &&
          c.verifiedAmount !== c.requestedAmount ? (
            <span className="text-xs text-destructive tabular-nums">
              درخواست: {toFaNumber(c.requestedAmount)}
            </span>
          ) : null}
        </div>
      )
    },
  }),
  columnHelper.accessor((row) => row.refNum ?? "", {
    id: "receipt",
    header: "رسید بانکی",
    cell: ({ row }) => {
      const c = row.original
      return (
        <div className="flex min-w-0 flex-col font-mono text-xs text-muted-foreground tabular-nums">
          <span dir="ltr" className="text-right">
            Ref: {c.refNum ?? "-"}
          </span>
          <span dir="ltr" className="text-right">
            RRN: {c.rrn ?? "-"}
          </span>
          <span dir="ltr" className="text-right">
            Track: {c.traceNumber ?? "-"}
          </span>
        </div>
      )
    },
  }),
  columnHelper.accessor((row) => reconStatusLabels[row.status], {
    id: "status",
    header: "وضعیت",
    cell: ({ row }) => (
      <Badge variant="outline">
        <span
          aria-hidden="true"
          className={`size-2 shrink-0 rounded-full ${reconStatusDotClass[row.original.status]}`}
        />
        {reconStatusLabels[row.original.status]}
      </Badge>
    ),
  }),
  columnHelper.accessor("createdAt", {
    header: ({ column }) => <FinanceSortButton column={column} label="زمان" />,
    cell: ({ row }) => (
      <span className="whitespace-nowrap tabular-nums">
        {formatDate(row.original.createdAt, "yyyy/MM/dd HH:mm")}
      </span>
    ),
  }),
])

function ReconQueue() {
  const { data: reconCases } = useSuspenseQuery({
    queryKey: ["finance", "reconciliation", "list"],
    queryFn: () => financeReconciliationService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const kpi = React.useMemo(
    () =>
      (Object.entries(reconStatusLabels) as [ReconStatus, string][]).map(
        ([value, label]) => ({
          label,
          value: toFaNumber(
            reconCases.filter((c) => c.status === value).length
          ),
          dot: reconStatusDotClass[value],
        })
      ),
    [reconCases]
  )

  return (
    <FinanceTable<ReconCase>
      data={reconCases}
      columns={queueColumns}
      itemLabel="پرونده"
      fields={RECON_FILTER_FIELDS}
      statusValues={RECON_STATUSES}
      dateFieldId="date"
      amountFieldId="amount"
      singleRuleFields={SINGLE_RULE_FIELDS}
      sortIds={SORT_IDS}
      defaultSort="createdAt"
      hideableColumns={columnLabels}
      statusOf={(row) => row.status}
      dateOf={(row) => row.createdAt}
      amountOf={(row) => row.requestedAmount}
      searchOf={(row) =>
        `${row.title} ${row.reasonCode} ${row.reasonLabel} ${row.entityId} ${row.id}`
      }
      kpi={kpi}
      minWidth="min-w-240"
      exportTitle="خروجی مغایرت‌ها"
      exportSheet="مغایرت‌ها"
      exportJsonKey="cases"
      exportSlug="reconciliation"
      exportAllLabel="همه پرونده‌ها"
      toExportRows={(list) =>
        list.map((row) => ({
          شناسه: row.id,
          عنوان: row.title,
          "کد علت": row.reasonCode,
          موجودیت: `${row.entityType}:${row.entityId}`,
          "مبلغ درخواستی (تومان)": row.requestedAmount,
          "مبلغ وریفای (تومان)": row.verifiedAmount ?? "",
          وضعیت: reconStatusLabels[row.status],
          زمان: formatDate(row.createdAt, "yyyy/MM/dd HH:mm"),
        }))
      }
      emptyTitle="پرونده‌ای یافت نشد."
      emptyDescription="فیلترهای فعلی نتیجه‌ای ندارند - عبارت جستجو را تغییر دهید یا فیلترها را پاک کنید."
    />
  )
}

function ReconReport() {
  const [range, setRange] = React.useState<ReconRangeKey>("month")
  const report = React.useMemo(() => buildReconReport(range), [range])

  const exportCsv = React.useCallback(() => {
    exportRowsToCsv(
      `reconciliation-${range}.csv`,
      ["قلم", "مبلغ (تومان)"],
      report.lines.map((l) => [l.label, l.value])
    )
  }, [report, range])

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={range}
          onValueChange={(v) => setRange(v as ReconRangeKey)}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger>
            {(
              Object.entries(reconRangeLabels) as [ReconRangeKey, string][]
            ).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="ms-auto">
          <Button
            leadingIcon={DownloadIcon}
            variant="outline"
            size="sm"
            type="button"
            onClick={exportCsv}
          >
            خروجی CSV
          </Button>
        </div>
      </div>

      <KpiGrid variant="charts">
        {[
          {
            label: "خالص ورودی تأییدشده دوره",
            hint: "ورودی درگاه منهای برگشتی، برداشت‌ها و کارمزد",
            value: <Money value={report.netInflow} />,
            dot: "bg-emerald-500",
          },
          {
            label: "جمع بدهی‌ها و ذخایر لحظه‌ای",
            hint: "کیف‌پول‌ها + درآمد نگه‌داشته‌شده + مغایرت باز",
            value: <Money value={report.liability} />,
            dot: "bg-sky-500",
          },
          {
            label: "اختلاف",
            hint: "غیرصفر بودن طبیعی است - به یادداشت‌ها مراجعه شود",
            value: <Money value={report.delta} />,
            dot: "bg-amber-500",
          },
          {
            label: "پرونده‌های باز مغایرت",
            hint: "باز و در حال بررسی",
            value: toFaNumber(report.openCases),
            dot: "bg-destructive",
          },
        ].map((card) => (
          <KpiStatCard
            key={card.label}
            label={card.label}
            value={card.value}
            hint={card.hint}
            dot={card.dot}
          />
        ))}
      </KpiGrid>

      <div className="overflow-hidden rounded-xl bg-card shadow-xs">
        <div className="px-4 pt-3 text-xs text-muted-foreground">
          تفکیک اقلام معادله
        </div>
        <div className="overflow-x-auto">
          <Table className="min-w-160">
            <TableHeader>
              <TableRow>
                <TableHead>قلم</TableHead>
                <TableHead>مبلغ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.lines.map((line) => (
                <TableRow key={line.key}>
                  <TableCell className={line.bold ? "font-medium" : undefined}>
                    {line.label}
                  </TableCell>
                  <TableCell>
                    <Money value={line.value} muted={!line.bold} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="rounded-xl bg-card px-4 py-3 shadow-xs">
        <div className="text-xs font-medium">یادداشت‌ها</div>
        <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-muted-foreground">
          {report.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const TABS = [
  { value: "queue", label: "صف مغایرت‌ها" },
  { value: "report", label: "گزارش تطبیق دوره‌ای" },
] as const

export function ReconciliationView() {
  return (
    <Tabs defaultValue="queue" variant="ghost" className="gap-6">
      <ScrollFadeBox>
        <TabsList aria-label="مغایرت‌های مالی">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </ScrollFadeBox>
      <TabsContent value="queue">
        <ReconQueue />
      </TabsContent>
      <TabsContent value="report">
        <ReconReport />
      </TabsContent>
    </Tabs>
  )
}
