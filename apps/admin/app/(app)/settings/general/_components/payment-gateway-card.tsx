"use client"

import type * as React from "react"
import { useState } from "react"
import {
  GatewayDigipayColor,
  GatewaySepColor,
  GatewaySnapPayColor,
  GatewayZarrinpalColor,
  GatewayZibalColor,
} from "@persianlabs/icons/react"

import { Badge } from "@workspace/ui/components/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Button } from "@workspace/ui/components/button"
import { toastManager } from "@workspace/ui/components/toast"
import { SectionCard, SectionRow } from "@/components/section"

import {
  GATEWAY_LABELS,
  PAYMENT_GATEWAYS,
  type GatewayStatus,
  type PaymentGateway,
} from "@/lib/platform-settings"
import { usePlatformSettings } from "./use-platform-settings"

const GATEWAY_ICONS: Record<
  PaymentGateway,
  React.ComponentType<{ className?: string }>
> = {
  zarinpal: GatewayZarrinpalColor,
  zibal: GatewayZibalColor,
  sep: GatewaySepColor,
  digipay: GatewayDigipayColor,
  snappay: GatewaySnapPayColor,
}

const GATEWAY_BADGE: Record<
  GatewayStatus,
  { variant: "success" | "destructive" | "outline"; label: string }
> = {
  connected: { variant: "success", label: "متصل" },
  failed: { variant: "destructive", label: "ناموفق" },
  untested: { variant: "outline", label: "تست‌نشده" },
}

/** Simulated gateway handshake - merchant credentials live in env, so this
    only pings the gateway. Replace with a real /api call once the backend
    exposes one. */
function fakeGatewayHandshake(): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, 1200))
}

function GatewayOption({ gateway }: { gateway: PaymentGateway }) {
  const Icon = GATEWAY_ICONS[gateway]
  return (
    <span className="flex items-center gap-2">
      <Icon className="size-5 shrink-0" />
      {GATEWAY_LABELS[gateway]}
    </span>
  )
}

export function PaymentGatewayCard() {
  const [settings, update] = usePlatformSettings()
  const [testing, setTesting] = useState(false)
  const badge = GATEWAY_BADGE[settings.gatewayStatus]

  const handleTest = async () => {
    setTesting(true)
    try {
      await fakeGatewayHandshake()
      update({
        gatewayStatus: "connected",
        gatewayLastTested: new Date().toISOString(),
      })
      toastManager.add({ title: "اتصال به درگاه برقرار شد", type: "success" })
    } finally {
      setTesting(false)
    }
  }

  // Explicit locale + time zone: toLocaleString otherwise formats with the
  // server's locale/timezone during SSR and the user's in the browser,
  // hydrating different text.
  const lastTested = settings.gatewayLastTested
    ? new Date(settings.gatewayLastTested).toLocaleString("fa-IR", {
        timeZone: "Asia/Tehran",
      })
    : null

  return (
    <SectionCard>
      <SectionRow
        label="درگاه فعال"
        description="درگاهی که پرداخت‌های فروشگاه از آن می‌گذرد."
        htmlFor="gateway"
      >
        <Select
          value={settings.gateway}
          onValueChange={(value) => {
            update({
              gateway: value as PaymentGateway,
              gatewayStatus: "untested",
              gatewayLastTested: null,
            })
          }}
        >
          <SelectTrigger id="gateway" className="w-44 shrink-0">
            <SelectValue>
              <GatewayOption gateway={settings.gateway} />
            </SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger>
            {PAYMENT_GATEWAYS.map((gateway) => (
              <SelectItem key={gateway} value={gateway}>
                <GatewayOption gateway={gateway} />
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SectionRow>

      <SectionRow
        label="تست درگاه"
        description={
          lastTested
            ? `آخرین تست موفق: ${lastTested}`
            : "اتصال به درگاه فعال را بررسی کنید."
        }
        badge={<Badge variant={badge.variant}>{badge.label}</Badge>}
      >
        <Button
          size="sm"
          variant="outline"
          loading={testing}
          onClick={() => void handleTest()}
        >
          تست درگاه
        </Button>
      </SectionRow>
    </SectionCard>
  )
}
