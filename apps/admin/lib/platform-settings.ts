/* Platform (shop) settings for the ecommerce dashboard: store info,
   currency/tax, orders, shipping and the payment gateway. No backend yet,
   so this sits on lib/local-store.ts - localStorage-backed with pub-sub
   and cross-tab sync so cards read through useSyncExternalStore and
   re-render when any card saves (in any tab). Amounts stay strings
   (digits-only) to keep the inputs controlled without NaN juggling. */

import { createLocalStore } from "./local-store"

export const CURRENCIES = ["IRT", "IRR"] as const
export type Currency = (typeof CURRENCIES)[number]

export const CURRENCY_LABELS: Record<Currency, string> = {
  IRT: "تومان",
  IRR: "ریال",
}

export const PAYMENT_GATEWAYS = [
  "zarinpal",
  "zibal",
  "sep",
  "digipay",
  "snappay",
] as const
export type PaymentGateway = (typeof PAYMENT_GATEWAYS)[number]

export const GATEWAY_LABELS: Record<PaymentGateway, string> = {
  zarinpal: "زرین‌پال",
  zibal: "زیبال",
  sep: "سپ",
  digipay: "دیجی‌پی",
  snappay: "اسنپ‌پی",
}

export const AUTO_CANCELS = ["off", "30m", "2h", "24h"] as const
export type AutoCancel = (typeof AUTO_CANCELS)[number]

export type GatewayStatus = "untested" | "connected" | "failed"

export interface PlatformSettings {
  storeName: string
  supportPhone: string
  supportEmail: string
  address: string
  storeOpen: boolean
  currency: Currency
  taxPercent: string
  pricesIncludeTax: boolean
  minOrderAmount: string
  shippingFee: string
  freeShippingEnabled: boolean
  freeShippingThreshold: string
  guestCheckout: boolean
  autoCancel: AutoCancel
  lowStockThreshold: string
  orderSmsEnabled: boolean
  gateway: PaymentGateway
  gatewayStatus: GatewayStatus
  /** ISO timestamp of the last gateway test, or null. */
  gatewayLastTested: string | null
}

export const defaultPlatformSettings: PlatformSettings = {
  storeName: "",
  supportPhone: "",
  supportEmail: "",
  address: "",
  storeOpen: true,
  currency: "IRT",
  taxPercent: "10",
  pricesIncludeTax: true,
  minOrderAmount: "0",
  shippingFee: "45000",
  freeShippingEnabled: true,
  freeShippingThreshold: "500000",
  guestCheckout: true,
  autoCancel: "2h",
  lowStockThreshold: "5",
  orderSmsEnabled: true,
  gateway: "zarinpal",
  gatewayStatus: "untested",
  gatewayLastTested: null,
}

const STORAGE_KEY = "platform-settings"

const platformStore = createLocalStore<PlatformSettings>({
  storageKey: STORAGE_KEY,
  fallback: defaultPlatformSettings,
  parse: (raw) => {
    if (typeof raw !== "object" || raw === null) return null
    const parsed = raw as Partial<PlatformSettings>
    const d = defaultPlatformSettings
    return {
      storeName: asText(parsed.storeName, d.storeName),
      supportPhone: asText(parsed.supportPhone, d.supportPhone),
      supportEmail: asText(parsed.supportEmail, d.supportEmail),
      address: asText(parsed.address, d.address),
      storeOpen: asBool(parsed.storeOpen, d.storeOpen),
      currency: isCurrency(parsed.currency) ? parsed.currency : d.currency,
      taxPercent: asText(parsed.taxPercent, d.taxPercent),
      pricesIncludeTax: asBool(parsed.pricesIncludeTax, d.pricesIncludeTax),
      minOrderAmount: asText(parsed.minOrderAmount, d.minOrderAmount),
      shippingFee: asText(parsed.shippingFee, d.shippingFee),
      freeShippingEnabled: asBool(
        parsed.freeShippingEnabled,
        d.freeShippingEnabled
      ),
      freeShippingThreshold: asText(
        parsed.freeShippingThreshold,
        d.freeShippingThreshold
      ),
      guestCheckout: asBool(parsed.guestCheckout, d.guestCheckout),
      autoCancel: isAutoCancel(parsed.autoCancel)
        ? parsed.autoCancel
        : d.autoCancel,
      lowStockThreshold: asText(parsed.lowStockThreshold, d.lowStockThreshold),
      orderSmsEnabled: asBool(parsed.orderSmsEnabled, d.orderSmsEnabled),
      gateway: isGateway(parsed.gateway) ? parsed.gateway : d.gateway,
      gatewayStatus: isGatewayStatus(parsed.gatewayStatus)
        ? parsed.gatewayStatus
        : d.gatewayStatus,
      gatewayLastTested: asText(parsed.gatewayLastTested, "") || null,
    }
  },
})

export const subscribePlatformSettings = platformStore.subscribe
export const getPlatformSettingsSnapshot = platformStore.getSnapshot
export const getServerPlatformSettingsSnapshot = platformStore.getServerSnapshot

function isCurrency(value: unknown): value is Currency {
  return (
    typeof value === "string" &&
    (CURRENCIES as readonly string[]).includes(value)
  )
}

function isGateway(value: unknown): value is PaymentGateway {
  return (
    typeof value === "string" &&
    (PAYMENT_GATEWAYS as readonly string[]).includes(value)
  )
}

function isAutoCancel(value: unknown): value is AutoCancel {
  return (
    typeof value === "string" &&
    (AUTO_CANCELS as readonly string[]).includes(value)
  )
}

function isGatewayStatus(value: unknown): value is GatewayStatus {
  return value === "untested" || value === "connected" || value === "failed"
}

function asText(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback
}

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback
}

export function readPlatformSettings(): PlatformSettings {
  return platformStore.read()
}

export function savePlatformSettings(patch: Partial<PlatformSettings>) {
  platformStore.write({ ...platformStore.read(), ...patch })
}
