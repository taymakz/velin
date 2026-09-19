// Mock orders for the orders page - 600 rows generated with a seeded PRNG so
// every reload/table mount sees the same dataset (no hydration drift).
// Customers link into the users mock via userId.

import { users, type User } from "../../users/_data/users"
import { findStoredUserById } from "../../users/_data/user-store"
import type { DeliveryCarrier } from "@/lib/delivery-settings"

export type OrderStage =
  "ordered" | "packed" | "shipped" | "delivered" | "cancelled" | "returned"

export type OrderPayment = "online" | "wallet" | "cod"

export type OrderPaymentStatus = "paid" | "unpaid" | "refunded"

export const paymentStatusLabels: Record<OrderPaymentStatus, string> = {
  paid: "پرداخت شده",
  unpaid: "پرداخت نشده",
  refunded: "بازگشت وجه",
}

/** One stage transition with its timestamp - powers the detail timeline. */
export type OrderStatusEvent = {
  stage: OrderStage
  at: Date
}

/** Value-added tax applied to (subtotal − discount) on invoices. */
export const TAX_RATE = 0.1

export function calcOrderTotals(
  subtotal: number,
  discount: number,
  shippingCost: number
) {
  const taxable = Math.max(0, subtotal - discount)
  const tax = Math.round(taxable * TAX_RATE)
  return {
    subtotal,
    discount,
    shippingCost,
    taxable,
    tax,
    total: taxable + shippingCost + tax,
  }
}

export type Order = {
  id: string
  userId: string
  items: number
  total: number // Toman - grand total (taxable + shipping + tax)
  discount: number // Toman
  shippingCost: number // Toman
  stage: OrderStage
  carrier: DeliveryCarrier | ""
  trackingCode: string
  payment: OrderPayment
  paymentStatus: OrderPaymentStatus
  customerNote: string
  adminNote: string
  statusHistory: OrderStatusEvent[]
  createdAt: Date
  updatedAt: Date
  /** Concrete line items. Seeded orders only carry a count; this fills in
      the first time the detail view reads or edits the items. */
  lineItems?: OrderProduct[]
  /** Label of the selected cancel reason (or the custom text). */
  cancelReason?: string
  /**
   * Optional shipping-province override (ISO 3166-2, e.g. "IR-23") saved
   * from the order detail's city selector. Null/undefined falls back to the
   * deterministic assignment in `_data/provinces.ts`.
   */
  province?: string | null
  /** Optional shipping-city override (Persian display name). */
  city?: string | null
}

export const stageLabels: Record<OrderStage, string> = {
  ordered: "ثبت شد",
  packed: "بسته‌بندی",
  shipped: "ارسال شد",
  delivered: "تحویل شد",
  cancelled: "لغو شد",
  returned: "مرجوع شد",
}

/** Pipeline order - cancelled/returned leave the pipeline (shown as badges). */
export const PIPELINE_STAGES = [
  "ordered",
  "packed",
  "shipped",
  "delivered",
] as const

export type PipelineStage = (typeof PIPELINE_STAGES)[number]

export const stageRank = (stage: OrderStage): number =>
  (PIPELINE_STAGES as readonly OrderStage[]).indexOf(stage)

export const CARRIERS = [
  "velinpost",
  "tipax",
  "post",
  "alopeik",
  "snap",
  "tapsi",
] as const satisfies readonly DeliveryCarrier[]

export const paymentLabels: Record<OrderPayment, string> = {
  online: "آنلاین",
  wallet: "کیف پول",
  cod: "پرداخت در محل",
}

/** Reasons offered when cancelling an order from the detail page. */
export const ORDER_CANCEL_REASONS = [
  {
    value: "customer",
    label: "انصراف مشتری",
    desc: "مشتری درخواست لغو سفارش را داده است",
  },
  {
    value: "out-of-stock",
    label: "ناموجود شدن کالا",
    desc: "یک یا چند کالای سفارش موجود نیست",
  },
  {
    value: "duplicate",
    label: "سفارش تکراری",
    desc: "این سفارش دوبار ثبت شده است",
  },
  {
    value: "payment",
    label: "مشکل پرداخت",
    desc: "پرداخت ناموفق یا مشکوک بوده است",
  },
  {
    value: "other",
    label: "دلیل دیگر",
    desc: "توضیح دلخواه خود را وارد کنید",
  },
] as const

export type OrderCancelReason = (typeof ORDER_CANCEL_REASONS)[number]["value"]

export const orderCancelReasonLabels: Record<OrderCancelReason, string> =
  Object.fromEntries(
    ORDER_CANCEL_REASONS.map((r) => [r.value, r.label])
  ) as Record<OrderCancelReason, string>

// mulberry32 - small deterministic PRNG, enough for mock data.
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function getOrderCustomer(order: Order): User {
  // Customers created on the fly in the new-order flow live in the local
  // user store; they resolve here so their detail pages show them.
  return findStoredUserById(order.userId) ?? users[0]!
}

const ADDRESS_CITIES = ["تهران", "مشهد", "اصفهان", "شیراز", "تبریز", "کرج"]
const ADDRESS_STREETS = [
  "خیابان ولیعصر",
  "خیابان انقلاب",
  "بلوار فردوسی",
  "خیابان شریعتی",
  "بلوار مدرس",
  "خیابان آزادی",
]

/** Deterministic mock shipping address for one order (no address data in the
    user mock yet - swaps for a real lookup when the backend lands). */
export function orderShippingAddress(order: Order): {
  city: string
  line: string
  postalCode: string
} {
  const index = Math.abs(orderIndex(order))
  // An explicit override from the detail page wins; otherwise the
  // deterministic mock city (kept in sync with `_data/provinces.ts`).
  const city = order.city ?? ADDRESS_CITIES[index % ADDRESS_CITIES.length]!
  const street = ADDRESS_STREETS[index % ADDRESS_STREETS.length]!
  const fa = (n: number) =>
    String(n).replace(/\d/g, (d) => String.fromCharCode(0x06f0 + Number(d)))
  const plaque = fa((index % 40) + 1)
  const unit = fa((index % 8) + 1)
  return {
    city,
    line: `${city}، ${street}، پلاک ${plaque}، واحد ${unit}`,
    postalCode: String(10_000_0000 + ((index * 7_654_321) % 89_999_9999)),
  }
}

export function findOrderById(id: string): Order | undefined {
  return orders.find((o) => o.id === id)
}

/** Stable per-order seed, independent of sort/page position. */
export function orderIndex(order: Order): number {
  return Number(order.id.replace("ord-", "")) - 1
}

export type OrderProduct = {
  id: string
  name: string
  variant: string
  price: number // Toman, unit price
  qty: number
  image: string
}

const PRODUCT_NAMES = [
  "هدفون بی‌سیم",
  "ماوس گیمینگ",
  "کیبورد مکانیکی",
  "اسپیکر بلوتوثی",
  "شارژر فندکی",
  "کاور گوشی",
  "پاوربانک",
  "ساعت هوشمند",
  "لامپ هوشمند",
  "هولدر موبایل",
  "کیف لپ‌تاپ",
  "فلش مموری",
  "وب‌کم",
  "میکروفون استودیویی",
  "مانیتور خمیده",
  "صندلی گیمینگ",
]

const PRODUCT_VARIANTS = [
  "مشکی",
  "سفید",
  "خاکستری",
  "آبی",
  "قرمز",
  "md",
  "lg",
  "xl",
]

// Deterministic per-product RNG - same order+seq always yields the same
// product, regardless of which page or code path generated it.
function productRng(orderIndexValue: number, seq: number) {
  return mulberry32(7703 + orderIndexValue * 131 + seq * 17)
}

/** Synchronous builder - used for instant avatar previews without a fetch. */
export function buildProduct(
  orderIndexValue: number,
  seq: number
): OrderProduct {
  const rand = productRng(orderIndexValue, seq)
  const pick = <T>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)]!
  return {
    id: `prd-${orderIndexValue}-${seq}`,
    name: pick(PRODUCT_NAMES),
    variant: pick(PRODUCT_VARIANTS),
    price: Math.floor(rand() * 2_400_000 + 180_000),
    qty: Math.floor(rand() * 3) + 1,
    image: `https://picsum.photos/seed/velin-order-${orderIndexValue}-${seq}/64/64`,
  }
}

export async function fetchOrderProducts(
  orderIndexValue: number,
  itemCount: number
): Promise<{ items: OrderProduct[] }> {
  // Simulate network latency for the hover-card fetch.
  await new Promise((resolve) => setTimeout(resolve, 700))
  const items: OrderProduct[] = []
  for (let i = 0; i < itemCount; i++) {
    items.push(buildProduct(orderIndexValue, i))
  }
  return { items }
}

const CUSTOMER_NOTES = [
  "لطفاً قبل از ارسال هماهنگ شود.",
  "بسته‌بندی ضدضربه باشد.",
  "تحویل فقط به خودم انجام شود.",
  "با پیک موتوری ارسال شود.",
]

const ADMIN_NOTES = [
  "مشتری ویژه - اولویت ارسال.",
  "فاکتور رسمی صادر شود.",
  "هماهنگی انبار انجام شد.",
]

const SHIPPING_OPTIONS = [25000, 35000, 45000]

/** Deterministic per-order financials + history inputs, so the detail page,
    the invoice and the list all agree with each other. */
function mockFinancials(
  orderSeed: number,
  itemCount: number,
  rand: () => number
) {
  let subtotal = 0
  for (let seq = 0; seq < itemCount; seq++) {
    const product = buildProduct(orderSeed, seq)
    subtotal += product.price * product.qty
  }
  const discount =
    rand() < 0.3
      ? Math.round((subtotal * (0.05 + rand() * 0.15)) / 1000) * 1000
      : 0
  const shippingCost =
    rand() < 0.2
      ? 0
      : SHIPPING_OPTIONS[Math.floor(rand() * SHIPPING_OPTIONS.length)]!
  return calcOrderTotals(subtotal, discount, shippingCost)
}

/** Interpolated stage timeline between creation and last update. Terminal
    stages (cancelled/returned) got somewhere down the pipeline first. */
function buildStatusHistory(
  stage: OrderStage,
  createdAt: Date,
  updatedAt: Date,
  rand: () => number
): OrderStatusEvent[] {
  const terminal = stage === "cancelled" || stage === "returned"
  const depth = terminal ? 1 + Math.floor(rand() * 3) : stageRank(stage) + 1
  const reached = PIPELINE_STAGES.slice(
    0,
    Math.min(depth, PIPELINE_STAGES.length)
  )
  const span = Math.max(0, updatedAt.getTime() - createdAt.getTime())
  const events: OrderStatusEvent[] = reached.map((pipelineStage, k) => ({
    stage: pipelineStage,
    at:
      k === 0
        ? createdAt
        : new Date(
            createdAt.getTime() + Math.round((span * k) / reached.length)
          ),
  }))
  if (events.length > 1) {
    // The current stage was reached at the last update.
    events[events.length - 1]!.at = updatedAt
  }
  if (terminal) events.push({ stage, at: updatedAt })
  return events
}

export function generateOrders(count = 600): Order[] {
  const rand = mulberry32(20261010)
  const pick = <T>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)]!

  const orders: Order[] = []
  for (let i = 0; i < count; i++) {
    const user = pick(users)
    const items = Math.floor(rand() * 7) + 1
    const stageRoll = rand()
    const stage: OrderStage =
      stageRoll < 0.42
        ? "delivered"
        : stageRoll < 0.62
          ? "shipped"
          : stageRoll < 0.76
            ? "packed"
            : stageRoll < 0.87
              ? "ordered"
              : stageRoll < 0.94
                ? "cancelled"
                : "returned"
    const createdAt = new Date(
      Date.UTC(2024, 0, 1) + rand() * (Date.now() - Date.UTC(2024, 0, 1))
    )
    const updatedAt = new Date(
      createdAt.getTime() + rand() * (Date.now() - createdAt.getTime())
    )
    const payment = pick([
      "online",
      "online",
      "online",
      "wallet",
      "cod",
    ] as const)
    const { discount, shippingCost, total } = mockFinancials(i, items, rand)

    const paymentStatus: OrderPaymentStatus =
      stage === "cancelled"
        ? payment === "cod"
          ? "unpaid"
          : "refunded"
        : payment === "cod"
          ? stage === "delivered"
            ? "paid"
            : "unpaid"
          : "paid"

    orders.push({
      id: `ord-${String(i + 1).padStart(4, "0")}`,
      userId: user.id,
      items,
      total,
      discount,
      shippingCost,
      stage,
      carrier: stage === "ordered" ? "" : pick(CARRIERS),
      trackingCode:
        stage === "shipped" || stage === "delivered"
          ? String(210000000000 + Math.floor(rand() * 89999999999))
          : "",
      payment,
      paymentStatus,
      customerNote: rand() < 0.25 ? pick(CUSTOMER_NOTES) : "",
      adminNote: rand() < 0.2 ? pick(ADMIN_NOTES) : "",
      statusHistory: buildStatusHistory(stage, createdAt, updatedAt, rand),
      createdAt,
      updatedAt,
    })
  }
  return orders
}

export const orders = [
  ...generateOrders(),
  // A fresh example order - tops the dashboard's recent-orders list.
  ...((): Order[] => {
    const createdAt = new Date(Date.now() - 45 * 60_000)
    const example = mockFinancials(9000, 2, mulberry32(9001))
    return [
      {
        id: "ord-9001",
        userId: "usr-9001",
        items: 2,
        total: example.total,
        discount: example.discount,
        shippingCost: example.shippingCost,
        stage: "ordered",
        carrier: "",
        trackingCode: "",
        payment: "online",
        paymentStatus: "paid",
        customerNote: "",
        adminNote: "",
        statusHistory: [{ stage: "ordered", at: createdAt }],
        createdAt,
        updatedAt: createdAt,
      },
    ]
  })(),
] satisfies Order[]

export type UserOrderSummary = {
  orders: number
  total: number
}

/** Order count + lifetime spend for one customer (mock aggregation). */
export async function fetchUserOrderSummary(
  userId: string
): Promise<UserOrderSummary> {
  // Simulate network latency for the hover-card fetch.
  await new Promise((resolve) => setTimeout(resolve, 700))
  let count = 0
  let total = 0
  for (const o of orders) {
    if (o.userId !== userId) continue
    count++
    total += o.total
  }
  return { orders: count, total }
}
