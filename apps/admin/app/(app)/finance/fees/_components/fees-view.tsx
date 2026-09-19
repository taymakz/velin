"use client"

import * as React from "react"

import { ScrollFadeBox } from "@/components/scroll-fade-box"
import { useSuspenseQuery } from "@tanstack/react-query"
import {
  BanknoteIcon,
  DownloadIcon,
  PercentIcon,
  ReceiptTextIcon,
  ShoppingBagIcon,
} from "lucide-react"

import { queryStaleTimes } from "@/lib/query-config"
import { financeFeesService } from "@/services/finance-fees.service"

import { Button } from "@workspace/ui/components/button"
import { KpiGrid } from "@workspace/ui/components/kpi-grid"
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
import { toFaNumber } from "@workspace/ui/lib/format"

import {
  exportRowsToCsv,
  type FeeCategoryRow,
  type FeeChannel,
} from "../../_data/finance"
import { FinanceAmount } from "../../_components/finance-table"

import { KpiStatCard } from "../../../_components/kpi-stat-card"

const RANGES = [
  { value: "month", label: "ماه جاری", factor: 1 },
  { value: "last-month", label: "ماه گذشته", factor: 0.92 },
  { value: "days-90", label: "90 روز اخیر", factor: 2.7 },
] as const

type RangeKey = (typeof RANGES)[number]["value"]

function scaled<
  T extends { ordersCount: number; gross: number; commission: number },
>(rows: readonly T[], factor: number): T[] {
  // Deterministic per-range scaling keeps the seeded mock stable across reloads
  // while making the period switch meaningful.
  return rows.map((r) => ({
    ...r,
    ordersCount: Math.round(r.ordersCount * factor),
    gross: Math.round(r.gross * factor),
    commission: Math.round(r.commission * factor),
  }))
}

function FeeTable({ rows }: { rows: (FeeChannel | FeeCategoryRow)[] }) {
  return (
    <div className="overflow-hidden rounded-xl bg-card shadow-xs">
      <div className="overflow-x-auto">
        <Table className="min-w-160">
          <TableHeader>
            <TableRow>
              <TableHead>سگمنت</TableHead>
              <TableHead>تعداد سفارش</TableHead>
              <TableHead>گردش</TableHead>
              <TableHead>نرخ کارمزد</TableHead>
              <TableHead>کارمزد پلتفرم</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium">{row.label}</TableCell>
                <TableCell className="tabular-nums">
                  {toFaNumber(row.ordersCount)}
                </TableCell>
                <TableCell>
                  <FinanceAmount value={row.gross} />
                </TableCell>
                <TableCell className="tabular-nums">
                  {toFaNumber(Math.round(row.rate * 100))}٪
                </TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                    {toFaNumber(row.commission)}
                    <TomanIcon className="size-3.5 text-muted-foreground" />
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

function FeeReport({
  range,
  report,
}: {
  range: RangeKey
  report: { channels: FeeChannel[]; categories: FeeCategoryRow[] }
}) {
  const factor = RANGES.find((r) => r.value === range)?.factor ?? 1
  const channels = React.useMemo(
    () => scaled(report.channels, factor),
    [report, factor]
  )
  const categories = React.useMemo(
    () => scaled(report.categories, factor),
    [report, factor]
  )
  const all = React.useMemo(
    () => [...channels, ...categories],
    [channels, categories]
  )

  const totals = React.useMemo(
    () => ({
      commission: all.reduce((s, r) => s + r.commission, 0),
      gross: all.reduce((s, r) => s + r.gross, 0),
      orders: all.reduce((s, r) => s + r.ordersCount, 0),
      avgRate:
        all.reduce((s, r) => s + r.gross * r.rate, 0) /
        Math.max(
          all.reduce((s, r) => s + r.gross, 0),
          1
        ),
    }),
    [all]
  )

  const exportCsv = React.useCallback(() => {
    exportRowsToCsv(
      `fees-${range}.csv`,
      ["بخش", "سگمنت", "تعداد سفارش", "گردش (تومان)", "نرخ", "کارمزد (تومان)"],
      [
        ...channels.map((r) => [
          "کانال",
          r.label,
          r.ordersCount,
          r.gross,
          r.rate,
          r.commission,
        ]),
        ...categories.map((r) => [
          "دسته‌بندی",
          r.label,
          r.ordersCount,
          r.gross,
          r.rate,
          r.commission,
        ]),
      ]
    )
  }, [channels, categories, range])

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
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

      {/* 4 tiles: pin xl to 2 so they sit in two even rows instead of
          stranding one card alone in a second row of 4. */}
      <KpiGrid variant="charts" className="xl:grid-cols-2 2xl:grid-cols-4">
        {[
          {
            label: "کارمزد پلتفرم دوره",
            hint: "جمع کمیسیون کانال‌ها و دسته‌بندی‌ها",
            value: <FinanceAmount value={totals.commission} />,
            dot: "bg-emerald-500",
            icon: <BanknoteIcon aria-hidden="true" />,
          },
          {
            label: "گردش سفارش‌ها",
            hint: "جمع مبالغ سفارش‌های کارمزدخورده",
            value: <FinanceAmount value={totals.gross} />,
            dot: "bg-sky-500",
            icon: <ShoppingBagIcon aria-hidden="true" />,
          },
          {
            label: "میانگین نرخ مؤثر",
            hint: "کارمزد تقسیم بر گردش کل",
            value: `${toFaNumber(Math.round(totals.avgRate * 1000) / 10)}٪`,
            dot: "bg-amber-500",
            icon: <PercentIcon aria-hidden="true" />,
          },
          {
            label: "سفارش‌های کارمزدخورده",
            hint: "جمع سفارش‌های هر دو سگمنت",
            value: toFaNumber(totals.orders),
            dot: "bg-violet-500",
            icon: <ReceiptTextIcon aria-hidden="true" />,
          },
        ].map((card) => (
          <KpiStatCard
            key={card.label}
            label={card.label}
            value={card.value}
            hint={card.hint}
            dot={card.dot}
            icon={card.icon}
          />
        ))}
      </KpiGrid>

      <section className="flex min-w-0 flex-col gap-2">
        <h3 className="text-sm font-medium">بر اساس کانال پرداخت</h3>
        <FeeTable rows={channels} />
      </section>

      <section className="flex min-w-0 flex-col gap-2">
        <h3 className="text-sm font-medium">بر اساس دسته‌بندی کالا</h3>
        <FeeTable rows={categories} />
      </section>
    </div>
  )
}

export function FeesView() {
  const { data: report } = useSuspenseQuery({
    queryKey: ["finance", "fees", "list"],
    queryFn: () => financeFeesService.report(),
    staleTime: queryStaleTimes.frequent,
  })

  return (
    <Tabs defaultValue="month" variant="ghost" className="gap-6">
      <ScrollFadeBox>
        <TabsList aria-label="بازه گزارش کارمزد">
          {RANGES.map((r) => (
            <TabsTrigger key={r.value} value={r.value}>
              {r.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </ScrollFadeBox>
      {RANGES.map((r) => (
        <TabsContent key={r.value} value={r.value}>
          <FeeReport range={r.value} report={report} />
        </TabsContent>
      ))}
    </Tabs>
  )
}
