import { Document, Page, View } from "@workspace/ui/lib/pdf-primitives"
import { PdfcnThemeProvider } from "@workspace/ui/components/pdf/theme-provider"
import { professionalTheme } from "@workspace/ui/components/pdf/theme-professional"
import { DataTable } from "@workspace/ui/components/pdf/data-table/data-table"
import { KeyValue } from "@workspace/ui/components/pdf/key-value/key-value"
import { PageFooter } from "@workspace/ui/components/pdf/page-footer/page-footer"
import { Text } from "@workspace/ui/components/pdf/text/text"

export interface OrderInvoiceItem {
  name: string
  variant: string
  qty: number
  price: number
}

export interface OrderInvoicePayload {
  id: string
  customerName: string
  customerPhone: string
  addressLine: string
  postalCode: string
  stage: string
  payment: string
  paymentStatus: string
  trackingCode: string
  createdAt: string
  total: number
  discount: number
  shippingCost: number
  items: OrderInvoiceItem[]
}

const numberFormatter = new Intl.NumberFormat("fa-IR")
const dateFormatter = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "short",
  timeStyle: "short",
})

const faNumber = (value: number) => numberFormatter.format(value)
const toFa = (value: string) =>
  value.replace(/\d/g, (d) => String.fromCharCode(0x06f0 + Number(d)))
const faDate = (iso: string) => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return dateFormatter.format(date)
}

/** Persian order invoice - rendered to PDF by the invoice-pdf route with
    pdfcn (Takumi) components, Vazirmatn registered so Persian text shapes
    correctly. Mirrors the backup-report document structure. */
export function OrderInvoiceDocument({
  payload,
}: {
  payload: OrderInvoicePayload
}) {
  // VAT matches the finance mock (VAT_RATE = 0.1) and the platform default
  // taxPercent ("10") - per-line tax keeps the printed invoice consistent.
  // Totals mirror calcOrderTotals in the orders mock: tax applies to
  // (subtotal − discount), shipping is untaxed.
  const VAT_RATE = 0.1
  const rows = payload.items.map((item, index) => {
    const line = item.price * item.qty
    return {
      key: String(index + 1),
      name: item.name,
      variant: item.variant || "-",
      qty: faNumber(item.qty),
      price: faNumber(item.price),
      tax: faNumber(Math.round(line * VAT_RATE)),
      line: faNumber(line),
    }
  })
  const subtotal = payload.items.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  )
  const discount = payload.discount || 0
  const shippingCost = payload.shippingCost || 0
  const taxTotal = Math.round(Math.max(0, subtotal - discount) * VAT_RATE)

  return (
    <Document title={`فاکتور سفارش ${payload.id}`}>
      <Page
        size="A4"
        style={{
          direction: "rtl",
          fontFamily: "Vazirmatn, sans-serif",
          padding: 48,
        }}
      >
        <PdfcnThemeProvider theme={professionalTheme}>
          <View style={{ marginBottom: 8 }}>
            <Text
              variant="xl"
              noMargin
              weight="bold"
              align="right"
              style={{ fontFamily: "Vazirmatn, sans-serif" }}
            >
              فاکتور سفارش
            </Text>
            <Text
              variant="xs"
              noMargin
              color="mutedForeground"
              align="right"
              style={{ fontFamily: "Vazirmatn, sans-serif" }}
            >
              سفارش {payload.id} - {faDate(payload.createdAt)}
            </Text>
          </View>

          <View style={{ marginBottom: 16 }}>
            <Text
              variant="lg"
              weight="bold"
              align="right"
              style={{ fontFamily: "Vazirmatn, sans-serif" }}
            >
              اطلاعات سفارش
            </Text>
            <KeyValue
              direction="vertical"
              divided
              size="sm"
              items={[
                { key: "مشتری", value: payload.customerName },
                { key: "شماره تماس", value: payload.customerPhone },
                { key: "نشانی", value: payload.addressLine },
                { key: "کد پستی", value: toFa(payload.postalCode) },
                { key: "وضعیت", value: payload.stage },
                { key: "پرداخت", value: payload.payment },
                { key: "وضعیت پرداخت", value: payload.paymentStatus || "-" },
                ...(payload.trackingCode
                  ? [{ key: "کد رهگیری", value: payload.trackingCode }]
                  : []),
              ]}
            />
          </View>

          <View style={{ marginBottom: 16 }}>
            <Text
              variant="lg"
              weight="bold"
              align="right"
              style={{ fontFamily: "Vazirmatn, sans-serif" }}
            >
              اقلام سفارش
            </Text>
            <DataTable
              columns={[
                { key: "key", header: "#", align: "right" as const },
                { key: "name", header: "کالا", align: "right" as const },
                { key: "variant", header: "تنوع", align: "right" as const },
                { key: "qty", header: "تعداد", align: "right" as const },
                { key: "price", header: "قیمت واحد", align: "right" as const },
                { key: "tax", header: "مالیات", align: "right" as const },
                { key: "line", header: "جمع", align: "right" as const },
              ]}
              data={rows}
              variant="grid"
              stripe
              size="compact"
            />
          </View>

          <View style={{ marginBottom: 24 }}>
            <KeyValue
              size="md"
              boldValue
              items={[
                {
                  key: "جمع اقلام",
                  value: `${faNumber(subtotal)} تومان`,
                },
                ...(discount > 0
                  ? [
                      {
                        key: "تخفیف",
                        value: `${faNumber(discount)} تومان`,
                      },
                    ]
                  : []),
                {
                  key: "هزینه ارسال",
                  value:
                    shippingCost > 0
                      ? `${faNumber(shippingCost)} تومان`
                      : "رایگان",
                },
                {
                  key: "مالیات (۱۰٪)",
                  value: `${faNumber(taxTotal)} تومان`,
                },
                {
                  key: "جمع کل",
                  value: `${faNumber(payload.total)} تومان`,
                },
              ]}
            />
          </View>

          <PageFooter
            leftText="ولین - فاکتور سفارش"
            rightText={`${faNumber(payload.items.length)} قلم کالا`}
          />
        </PdfcnThemeProvider>
      </Page>
    </Document>
  )
}

/** Element factory for the route handler (route.ts cannot contain JSX). */
// eslint-disable-next-line react-doctor/only-export-components -- factory required: route handlers cannot contain JSX
export function buildOrderInvoiceElement(payload: OrderInvoicePayload) {
  return <OrderInvoiceDocument payload={payload} />
}
