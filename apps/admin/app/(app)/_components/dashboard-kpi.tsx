"use client"

import type { ReactNode } from "react"
import {
  BanknoteIcon,
  ShoppingBagIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  Undo2Icon,
  UsersIcon,
} from "lucide-react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { KpiGrid } from "@workspace/ui/components/kpi-grid"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { toFaNumber } from "@workspace/ui/lib/format"

import { queryStaleTimes } from "@/lib/query-config"
import { dashboardService } from "@/services/dashboard.service"

import { DashboardSectionError } from "./dashboard-section-error"
import { SectionErrorBoundary } from "./section-error-boundary"

const numberFormatter = new Intl.NumberFormat("fa-IR")

const ICONS: Record<string, { icon: ReactNode; className: string }> = {
  revenue: {
    icon: <BanknoteIcon aria-hidden="true" />,
    className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  orders: {
    icon: <ShoppingBagIcon aria-hidden="true" />,
    className: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  users: {
    icon: <UsersIcon aria-hidden="true" />,
    className: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  },
  returns: {
    icon: <Undo2Icon aria-hidden="true" />,
    className: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
}

/** Row 1: the four headline numbers - label + tinted icon, the value,
    then a footer row with the 30-day delta chip. The suspense query holds
    the (app) layout boundary until the numbers exist, so the section only
    ever renders with data; the boundary isolates a failed endpoint to this
    section's error line. */
export function DashboardKpi() {
  return (
    <SectionErrorBoundary
      fallback={
        <KpiGrid variant="widgets">
          <DashboardSectionError label="آمار کلی" />
        </KpiGrid>
      }
    >
      <DashboardKpiContent />
    </SectionErrorBoundary>
  )
}

function DashboardKpiContent() {
  const { data } = useSuspenseQuery({
    queryKey: ["dashboard", "kpis"],
    queryFn: () => dashboardService.kpis(),
    staleTime: queryStaleTimes.realtime,
  })

  return (
    <KpiGrid variant="widgets">
      {data.map((kpi) => {
        const up = (kpi.delta ?? 0) >= 0
        const good = kpi.invertDelta ? !up : up
        const { icon, className: iconClassName } = ICONS[kpi.key] ?? {}
        return (
          <div
            key={kpi.key}
            className="flex min-w-0 flex-col gap-2 bg-card px-4 py-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xss text-muted-foreground">
                {kpi.label}
              </span>
              {icon ? (
                <span
                  className={`inline-flex size-6 shrink-0 items-center justify-center rounded-md [&>svg]:size-3.5 ${iconClassName}`}
                >
                  {icon}
                </span>
              ) : null}
            </div>
            <span className="flex min-w-0 items-center gap-1.5">
              {kpi.format === "toman" ? (
                <span className="inline-flex min-w-0 items-center gap-1 text-xl leading-none font-semibold tabular-nums">
                  <span className="truncate">
                    {numberFormatter.format(kpi.value)}
                  </span>
                  <TomanIcon className="size-4 shrink-0 text-muted-foreground" />
                </span>
              ) : (
                <span className="truncate text-xl leading-none font-semibold tabular-nums">
                  {toFaNumber(kpi.value)}
                </span>
              )}
            </span>
            {kpi.delta !== null ? (
              <span className="flex items-center">
                <span
                  className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xss font-medium tabular-nums ${
                    good
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "bg-destructive/10 text-destructive"
                  }`}
                >
                  {up ? (
                    <TrendingUpIcon className="size-3" aria-hidden="true" />
                  ) : (
                    <TrendingDownIcon className="size-3" aria-hidden="true" />
                  )}
                  {toFaNumber(Math.abs(Math.round(kpi.delta)))}٪
                </span>
              </span>
            ) : null}
          </div>
        )
      })}
    </KpiGrid>
  )
}
