/** Shared template-purchase pricing: list price + discount come from the
    environment (NEXT_PUBLIC_*, build-time); the sale price is derived, never
    hardcoded. Used by the sidebar promo banner and the /buy page. */

export const TEMPLATE_URL = "https://t.me/velintemplate?direct"

// NOTE: env keys must stay literal member expressions
// (process.env.NEXT_PUBLIC_*) - Next inlines them at build time for the
// client bundle (the sidebar banner). Dynamic process.env[name] access
// would not be replaced and crashes in the browser.
function toNumber(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === "") return fallback
  const value = Number(raw)
  return Number.isFinite(value) ? value : fallback
}

export interface PromoPricing {
  basePrice: number
  offPercentage: number
  salePrice: number
}

export function getPromoPricing(): PromoPricing {
  const basePrice = Math.max(
    0,
    toNumber(process.env.NEXT_PUBLIC_SALE_PRICE, 1_000_000)
  )
  const offPercentage = Math.min(
    100,
    Math.max(0, toNumber(process.env.NEXT_PUBLIC_OFF_PERCENTAGE, 55))
  )
  return {
    basePrice,
    offPercentage,
    salePrice: Math.round((basePrice * (100 - offPercentage)) / 100),
  }
}
