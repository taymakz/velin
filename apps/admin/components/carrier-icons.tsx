import type * as React from "react"
import {
  OrganizationPostColor,
  WebsiteAlopeikColor,
  WebsiteSnapColor,
  WebsiteTapsiColor,
  WebsiteTipaxColor,
} from "@persianlabs/icons/react"

import AppLogo from "@workspace/ui/components/app-logo"

import type { DeliveryCarrier } from "@/lib/delivery-settings"

/** Pure module (no component exports) mapping each carrier to its logo, so
    component files stay Fast-Refresh-safe. */
export const CARRIER_ICONS: Record<
  DeliveryCarrier,
  React.ComponentType<{ className?: string }>
> = {
  velinpost: ({ className }: { className?: string }) => (
    <AppLogo variant="icon" className={className} />
  ),
  tipax: WebsiteTipaxColor,
  post: OrganizationPostColor,
  alopeik: WebsiteAlopeikColor,
  snap: WebsiteSnapColor,
  tapsi: WebsiteTapsiColor,
}
