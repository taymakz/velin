"use client"

import { CARRIER_LABELS, type DeliveryCarrier } from "@/lib/delivery-settings"

import { CARRIER_ICONS } from "@/components/carrier-icons"

export function CarrierOption({ carrier }: { carrier: DeliveryCarrier }) {
  const Icon = CARRIER_ICONS[carrier]
  return (
    <span className="flex items-center gap-2">
      <Icon className="size-5 shrink-0" />
      {CARRIER_LABELS[carrier]}
    </span>
  )
}
