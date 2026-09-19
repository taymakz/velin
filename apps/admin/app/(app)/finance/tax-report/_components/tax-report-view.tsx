"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { DownloadIcon } from "lucide-react"

import { queryStaleTimes } from "@/lib/query-config"
import { financeTaxReportService } from "@/services/finance-tax-report.service"

import { Button } from "@workspace/ui/components/button"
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
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { toShamsi } from "@workspace/ui/lib/persian-date"
import { toFa, toFaNumber } from "@workspace/ui/lib/format"

import { buildTaxYear, exportRowsToCsv } from "../../_data/finance"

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

export function TaxReportView() {
  const currentJy = React.useMemo(() => toShamsi(new Date()).year, [])
  const years = React.useMemo(
    () => Array.from({ length: 5 }, (_, i) => currentJy - i),
    [currentJy]
  )
  const [jy, setJy] = React.useState<number>(currentJy)

  // Initial months load from the mock API; year switches recompute locally.
  const { data: fetchedMonths } = useSuspenseQuery({
    queryKey: ["finance", "tax-report", "list"],
    queryFn: () => financeTaxReportService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const months = React.useMemo(
    () => (fetchedMonths[0]?.jy === jy ? fetchedMonths : buildTaxYear(jy)),
    [fetchedMonths, jy]
  )

  const exportCsv = React.useCallback(() => {
    exportRowsToCsv(
      `tax-report-${jy}.csv`,
      [
        "ماه",
        "فروش ناخالص",
        "بازگشتی",
        "کارمزد درگاه",
        "خالص مشمول",
        "مالیات",
        "خالص نهایی",
      ],
      months.map((m) => [
        m.label,
        m.gross,
        m.refunds,
        m.gatewayFees,
        m.netTaxable,
        m.vat,
        m.netFinal,
      ])
    )
  }, [months, jy])

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={String(jy)} onValueChange={(v) => setJy(Number(v))}>
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger>
            {years.map((y) => (
              <SelectItem key={y} value={String(y)}>
                سال {toFa(y)}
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

      <div className="overflow-x-auto">
        <Table variant="card" className="min-w-240">
          <TableHeader>
            <TableRow>
              <TableHead>ماه</TableHead>
              <TableHead>فروش ناخالص</TableHead>
              <TableHead>بازگشتی</TableHead>
              <TableHead>کارمزد درگاه</TableHead>
              <TableHead>خالص مشمول</TableHead>
              <TableHead>مالیات</TableHead>
              <TableHead>خالص نهایی</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {months.map((m) => (
              <TableRow key={`${m.jy}-${m.jm}`}>
                <TableCell className="font-medium">{m.label}</TableCell>
                <TableCell>
                  <Money value={m.gross} />
                </TableCell>
                <TableCell>
                  <Money value={m.refunds} />
                </TableCell>
                <TableCell>
                  <Money value={m.gatewayFees} />
                </TableCell>
                <TableCell>
                  <Money value={m.netTaxable} />
                </TableCell>
                <TableCell>
                  <Money value={m.vat} />
                </TableCell>
                <TableCell>
                  <Money value={m.netFinal} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>{" "}
        </Table>
      </div>
    </div>
  )
}
