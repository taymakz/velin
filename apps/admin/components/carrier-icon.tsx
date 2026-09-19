import { CARRIER_ICONS } from "./carrier-icons"

import type { DeliveryCarrier } from "@/lib/delivery-settings"

/** Carrier logo by code; renders nothing for empty codes. */
export function CarrierIcon({
  carrier,
  className,
}: {
  carrier: DeliveryCarrier | "" | null | undefined
  className?: string
}) {
  if (!carrier) return null
  const Logo = CARRIER_ICONS[carrier]
  return <Logo aria-hidden="true" className={className} />
}
