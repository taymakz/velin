"use client"

import * as React from "react"
import Link from "next/link"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@workspace/ui/components/hover-card"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { useIsMobile } from "@workspace/ui/hooks/use-mobile"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"

import {
  buildProduct,
  orderIndex,
  stageLabels,
  type Order,
  type OrderStage,
} from "../../../orders/_data/orders"

const numberFormatter = new Intl.NumberFormat("fa-IR")

const orderStageBadge: Record<
  OrderStage,
  "success" | "info" | "secondary" | "outline" | "destructive" | "warning"
> = {
  delivered: "success",
  shipped: "info",
  packed: "secondary",
  ordered: "outline",
  cancelled: "destructive",
  returned: "warning",
}
/** One user order row - hover previews the line items. Products build
    synchronously from the deterministic mock builder, so the preview never
    shows a skeleton stage. On touch devices the row is a plain link since
    a tap should navigate to the order detail. */
export function OrderRow({ order }: { order: Order }) {
  const isMobile = useIsMobile()

  const index = orderIndex(order)
  const products = React.useMemo(
    () =>
      Array.from({ length: order.items }, (_, seq) => buildProduct(index, seq)),
    [index, order.items]
  )

  const row = (
    <Link
      href={`/orders/${order.id}`}
      className="flex flex-wrap items-center gap-x-3 gap-y-1 p-4 transition-colors outline-none hover:bg-muted/50 focus-visible:bg-muted/50"
    >
      <span
        dir="ltr"
        className="shrink-0 font-mono text-xs text-muted-foreground"
      >
        {order.id}
      </span>
      <Badge variant={orderStageBadge[order.stage]}>
        {stageLabels[order.stage]}
      </Badge>
      <span className="text-xs text-muted-foreground tabular-nums">
        {formatDate(order.createdAt, "yyyy/MM/dd")}
      </span>
      <span className="ms-auto flex items-center gap-1 text-sm tabular-nums">
        {toFaNumber(order.items)} قلم
        <span className="text-muted-foreground">·</span>
        {numberFormatter.format(order.total)}
        <TomanIcon className="size-3.5 text-muted-foreground" />
      </span>
    </Link>
  )

  const content = (
    <>
      <div className="border-b px-3 py-2 text-xs font-medium text-muted-foreground">
        اقلام سفارش - {toFaNumber(order.items)} قلم
      </div>
      <ScrollArea className="max-h-64 overflow-hidden rounded-b-[inherit] **:data-[slot=scroll-area-content]:w-full! **:data-[slot=scroll-area-content]:min-w-0!">
        <div className="flex w-full min-w-0 flex-col pe-2">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex items-center gap-2.5 border-b px-3 py-2 last:border-b-0"
            >
              <Avatar className="size-9 shrink-0 ring-1 ring-border after:hidden">
                <AvatarImage src={product.image} alt={product.name} />
                <AvatarFallback className="text-xs">
                  {product.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">
                  {product.name}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {product.variant} · {toFaNumber(product.qty)} عدد
                </span>
              </div>
              <span className="flex shrink-0 items-center gap-1 text-xs tabular-nums">
                {numberFormatter.format(product.price * product.qty)}
                <TomanIcon className="size-3 text-muted-foreground" />
              </span>
            </div>
          ))}
        </div>
      </ScrollArea>
    </>
  )

  if (isMobile) return row

  return (
    <HoverCard>
      <HoverCardTrigger render={row} />
      <HoverCardContent align="start" className="w-80 p-0">
        {content}
      </HoverCardContent>
    </HoverCard>
  )
}
