"use client"

import * as React from "react"
import { useSuspenseQuery } from "@tanstack/react-query"

import { MetricsCard } from "@/components/metrics-card"
import { queryStaleTimes } from "@/lib/query-config"
import { productsService } from "@/services/products.service"

import { Bar } from "@workspace/ui/components/charts/bar"
import { BarChart } from "@workspace/ui/components/charts/bar-chart"
import { BarXAxis } from "@workspace/ui/components/charts/bar-x-axis"
import Grid from "@workspace/ui/components/charts/grid"
import { ChartTooltip } from "@workspace/ui/components/charts/tooltip"

import {
  isLowStock,
  isOutOfStock,
  PRODUCT_CATEGORIES,
  type Product,
} from "../_data/products"

function buildStats(products: Product[]) {
  return [
    { label: "کل محصولات", change: 11.2, value: products.length },
    {
      label: "منتشر شده",
      change: 7.4,
      value: products.filter((p) => p.status === "published").length,
    },
    {
      label: "ناموجود",
      change: -2.6,
      value: products.filter(isOutOfStock).length,
    },
    {
      label: "موجودی کم",
      change: 4.1,
      value: products.filter(isLowStock).length,
    },
  ]
}

export function ProductsMetrics() {
  const { data: products } = useSuspenseQuery({
    queryKey: ["products", "list"],
    queryFn: () => productsService.list(),
    staleTime: queryStaleTimes.frequent,
  })

  const stats = React.useMemo(() => buildStats(products), [products])

  const series = React.useMemo(
    () =>
      PRODUCT_CATEGORIES.map((category) => ({
        label: category as string,
        products: products.filter((p) => p.category === category).length,
      })),
    [products]
  )

  return (
    <div>
      <MetricsCard
        // The products band reads as one block - no rule under the KPIs.
        divider={false}
        stats={stats}
      >
        <BarChart
          className="h-full w-full"
          data={series as unknown as Record<string, unknown>[]}
          margin={{ top: 16, right: 16, bottom: 40, left: 16 }}
          xDataKey="label"
          aspectRatio="auto"
        >
          <Grid horizontal stroke="var(--chart-grid)" />
          <Bar dataKey="products" />
          <BarXAxis />
          <ChartTooltip
            rows={(point) => [
              {
                label: "محصول",
                value: point.products as number,
                color: "var(--chart-line-primary)",
              },
            ]}
          />
        </BarChart>
      </MetricsCard>
    </div>
  )
}
