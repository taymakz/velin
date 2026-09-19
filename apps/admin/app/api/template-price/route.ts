import { connection } from "next/server"

import { TEMPLATE_URL, getPromoPricing } from "@/components/layout/promo"

/** Public GET endpoint for the template's current pricing, so other projects
    (landing pages, bots, …) can read the same numbers as the /buy page and
    the sidebar promo banner without duplicating them.

    Prices come from NEXT_PUBLIC_SALE_PRICE / NEXT_PUBLIC_OFF_PERCENTAGE -
    the same env vars the client banner uses. `connection()` opts the handler
    into request-time rendering (this Next runs with cacheComponents, where
    route segment config like `dynamic` is unavailable), so env changes picked
    up by a redeploy are served without stale prerendering.

    GET /api/template-price
    → { "currency": "IRT", "basePrice": 1000000, "offPercentage": 55,
        "salePrice": 450000, "buyUrl": "https://t.me/velintemplate?direct" } */
export async function GET() {
  await connection()
  const { basePrice, offPercentage, salePrice } = getPromoPricing()

  return Response.json(
    {
      currency: "IRT",
      basePrice,
      offPercentage,
      salePrice,
      buyUrl: TEMPLATE_URL,
    },
    { headers: { "cache-control": "public, max-age=300" } }
  )
}
