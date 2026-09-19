import { render } from "takumi-pdf/next"
import { googleFonts } from "@takumi-rs/helpers"

import { sanitizeDownloadName } from "@/lib/download-name"
import { reportError } from "@/lib/report-error"
import {
  buildOrderInvoiceElement,
  type OrderInvoiceItem,
  type OrderInvoicePayload,
} from "./order-invoice-document"

const MAX_ITEMS = 100
const MAX_TEXT = 300

function asString(value: unknown): string {
  return typeof value === "string" ? value.slice(0, MAX_TEXT) : ""
}

function asNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0
}

/** Renders a Persian order invoice to PDF with pdfcn (Takumi) components.
    The order lives client-side (local store), so the payload is POSTed and
    sanitized here - same pattern as the backup export route. */
export async function POST(req: Request) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: "bad-request" }, { status: 400 })
  }
  const v = body as Partial<OrderInvoicePayload> & { items?: unknown }
  if (typeof v.id !== "string" || !Array.isArray(v.items)) {
    return Response.json({ error: "bad-request" }, { status: 400 })
  }

  const items: OrderInvoiceItem[] = v.items.slice(0, MAX_ITEMS).map((raw) => {
    const item = raw as Partial<OrderInvoiceItem>
    return {
      name: asString(item.name),
      variant: asString(item.variant),
      qty: asNumber(item.qty),
      price: asNumber(item.price),
    }
  })

  // Vazirmatn so Persian text shapes and embeds correctly. If the font
  // CDN is unreachable the document still renders with fallback fonts.
  let fonts: Awaited<ReturnType<typeof googleFonts>> = []
  try {
    fonts = await googleFonts(["Vazirmatn"])
  } catch {
    fonts = []
  }

  try {
    const pdf = await render(
      buildOrderInvoiceElement({
        id: v.id.slice(0, 40),
        customerName: asString(v.customerName),
        customerPhone: asString(v.customerPhone),
        addressLine: asString(v.addressLine),
        postalCode: asString(v.postalCode),
        stage: asString(v.stage),
        payment: asString(v.payment),
        paymentStatus: asString(v.paymentStatus),
        trackingCode: asString(v.trackingCode),
        createdAt: asString(v.createdAt),
        total: asNumber(v.total),
        discount: asNumber(v.discount),
        shippingCost: asNumber(v.shippingCost),
        items,
      }),
      { size: "a4", fonts }
    )
    return new Response(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="order-${sanitizeDownloadName(v.id, "order")}.pdf"`,
      },
    })
  } catch (error) {
    // Route metadata only - never the payload (see lib/report-error.ts).
    reportError(error, {
      routerKind: "route-handler",
      routePath: "/api/orders/invoice-pdf",
    })
    return Response.json({ error: "render-failed" }, { status: 500 })
  }
}
