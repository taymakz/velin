"use client"

import { Box, Package, TickCircle, TruckFast } from "reicon-react"

import { Badge } from "@workspace/ui/components/badge"
import { Tip } from "@workspace/ui/components/tooltip"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { useTimeAgo } from "@workspace/ui/hooks/use-time-ago"
import { CARRIER_LABELS } from "@/lib/delivery-settings"
import { CarrierIcon } from "@/components/carrier-icon"
import { cn } from "@workspace/ui/lib/utils"

import {
  PIPELINE_STAGES,
  stageLabels,
  stageRank,
  type Order,
} from "../_data/orders"

const STAGE_ICONS = {
  ordered: Box,
  packed: Package,
  shipped: TruckFast,
  delivered: TickCircle,
} as const

function StageNode({
  stageKey,
  state,
  compact = false,
  children,
}: {
  stageKey: (typeof PIPELINE_STAGES)[number]
  state: "current" | "reached" | "upcoming"
  compact?: boolean
  children?: React.ReactNode
}) {
  return (
    <Tip label={stageLabels[stageKey]} delay={200}>
      <span
        aria-label={stageLabels[stageKey]}
        className={cn(
          "flex cursor-default items-center justify-center rounded-full border",
          compact ? "size-5" : "size-7",
          state === "upcoming"
            ? "border-border bg-muted text-muted-foreground/60"
            : "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        )}
      >
        {children}
      </span>
    </Tip>
  )
}

/**
 * Carrier detail for the shipped-node tooltip: logo + name, then the two
 * dates with their relative times. A component (not inline JSX) so the
 * time-ago hooks have a home.
 */
/**
 * Carrier detail for the shipped-node tooltip: logo + name, then the two
 * dates with their relative times. A component (not inline JSX) so the
 * time-ago hooks have a home.
 */
function CarrierTooltipBody({ order }: { order: Order }) {
  const carrierCode = order.carrier || null
  // No `max`: old dates must read relative ("2 سال پیش"), never a second
  // absolute date next to the formatted one.
  const createdAgo = useTimeAgo(order.createdAt, {
    updateInterval: 60_000,
  })
  const updatedAgo = useTimeAgo(order.updatedAt, {
    updateInterval: 60_000,
  })
  return (
    <span className="flex w-full flex-col gap-2">
      <span className="flex items-center gap-2">
        <CarrierIcon carrier={carrierCode} className="size-6 shrink-0" />
        <span className="text-sm font-medium">
          {carrierCode ? CARRIER_LABELS[carrierCode] : stageLabels.shipped}
        </span>
      </span>
      <span className="flex w-full flex-col gap-1.5 text-xs text-muted-foreground">
        <span className="flex w-full flex-col gap-0.5">
          <span>تاریخ ثبت</span>
          <span className="tabular-nums">
            {formatDate(order.createdAt, "yyyy/MM/dd")}
            {createdAgo ? ` (${createdAgo})` : ""}
          </span>
        </span>
        <span className="flex w-full flex-col gap-0.5">
          <span>بروزرسانی</span>
          <span className="tabular-nums">
            {formatDate(order.updatedAt, "yyyy/MM/dd")}
            {updatedAgo ? ` (${updatedAgo})` : ""}
          </span>
        </span>
      </span>
    </span>
  )
}

/**
 * Pipeline progress for shippable stages; cancelled/returned leave the
 * pipeline and render as badges instead. The shipped node is the order's
 * carrier logo on its own (no circle, border or background), with the
 * carrier detail on hover.
 *
 * `size="sm"` shrinks the nodes for dense rows (dashboard recents).
 */
export function StageTrack({
  order,
  size = "md",
}: {
  order: Order
  size?: "md" | "sm"
}) {
  const stage = order.stage
  if (stage === "cancelled") {
    return (
      <span className="flex items-center justify-center">
        <Badge variant="destructive">{stageLabels.cancelled}</Badge>
      </span>
    )
  }
  if (stage === "returned") {
    return (
      <span className="flex items-center justify-center">
        <Badge variant="warning">{stageLabels.returned}</Badge>
      </span>
    )
  }

  const compact = size === "sm"
  const idx = stageRank(stage)
  const carrierCode = order.carrier || null
  // No direction override: the flex row mirrors in RTL so the pipeline
  // flows in reading direction (right to left).
  return (
    <span className="flex items-center justify-center gap-2">
      {PIPELINE_STAGES.map((key, i) => {
        const state = i === idx ? "current" : i < idx ? "reached" : "upcoming"
        const isShipped = key === "shipped"
        const Icon = isShipped && carrierCode ? null : STAGE_ICONS[key]
        return (
          <span key={key} className="flex items-center gap-2">
            {isShipped && carrierCode ? (
              <Tip
                delay={200}
                side="top"
                contentClassName="w-60"
                label={<CarrierTooltipBody order={order} />}
              >
                <span
                  aria-label={`${stageLabels[key]} - ${CARRIER_LABELS[carrierCode]}`}
                  className={cn(
                    "flex cursor-default items-center justify-center",
                    compact ? "size-5" : "size-7"
                  )}
                >
                  <CarrierIcon
                    carrier={carrierCode}
                    className={compact ? "size-5" : "size-7"}
                  />
                </span>
              </Tip>
            ) : (
              <StageNode stageKey={key} state={state} compact={compact}>
                {Icon ? <Icon size={compact ? 12 : 16} /> : null}
              </StageNode>
            )}
            {i < PIPELINE_STAGES.length - 1 ? (
              <span
                aria-hidden="true"
                className={cn(
                  "h-px w-4",
                  i < idx ? "bg-emerald-500/40" : "bg-border"
                )}
              />
            ) : null}
          </span>
        )
      })}
    </span>
  )
}
