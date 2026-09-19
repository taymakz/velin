// Mock finance dataset for the حسابداری و مالی section - generated with a
// seeded PRNG so every reload sees the same rows (no hydration drift).
// Amounts are plain numbers in **Toman** (render with toFaNumber +
// TomanIcon, never the literal text). Users are referenced by index into
// the shared users mock (`usr-0001…`).

import {
  formatCardNumber,
  formatShaba,
  getIranianBankByCardNumber,
  iranianBanks,
} from "@workspace/ui/lib/iranian-bank"
import { formatDate, fromShamsi } from "@workspace/ui/lib/persian-date"

import { users } from "../../users/_data/users"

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

function pick<T>(rand: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rand() * arr.length)]!
}

function randomDate(rand: () => number, daysBack = 120): Date {
  return new Date(Date.now() - Math.floor(rand() * daysBack * 24 * 3600_000))
}

function randomAmount(rand: () => number, min: number, max: number): number {
  return Math.round((min + rand() * (max - min)) / 1000) * 1000
}

/** Display owner of a finance row (avatar initial + name + phone). */
export function financeUser(userIndex: number) {
  return users[userIndex % users.length]!
}

// ── Banks ────────────────────────────────────────────────────────────────────

export function bankName(bankId: string | null): string {
  if (!bankId) return "نامشخص"
  return iranianBanks.find((b) => b.id === bankId)?.name ?? "نامشخص"
}

function randomCardNumber(rand: () => number): string {
  const bank = pick(rand, iranianBanks)
  const prefix = pick(rand, bank.cardPrefixes)
  let rest = ""
  while (prefix.length + rest.length < 16) {
    rest += String(Math.floor(rand() * 10))
  }
  return (prefix + rest).slice(0, 16)
}

function detectBankId(cardNumber: string): string | null {
  return getIranianBankByCardNumber(cardNumber)?.id ?? null
}

function randomShaba(rand: () => number): string {
  let digits = ""
  for (let i = 0; i < 24; i++) digits += String(Math.floor(rand() * 10))
  return `IR${digits}`
}

/** `1234-****-****-5678` (Latin digits, render dir="ltr"). */
export function maskCard(cardNumber: string): string {
  const d = cardNumber.replace(/\D/g, "")
  return `${d.slice(0, 4)}-****-****-${d.slice(-4)}`
}

export { formatCardNumber, formatShaba }

// ── Transactions ─────────────────────────────────────────────────────────────

export type TxType =
  "deposit" | "order_payment" | "refund" | "gift" | "adjustment" | "withdrawal"

export type TxStatus = "completed" | "pending" | "failed" | "reversed"

export type FinanceTransaction = {
  id: string
  userIndex: number
  type: TxType
  /** Signed Toman: +credit, −debit. */
  amount: number
  balanceAfter: number
  status: TxStatus
  description: string
  /** Bank/gateway fee charged on the row, when one exists (Toman). */
  fee: number | null
  createdAt: Date
}

export const txTypeLabels: Record<TxType, string> = {
  deposit: "واریز",
  order_payment: "پرداخت سفارش",
  refund: "بازگشت وجه",
  gift: "هدیه",
  adjustment: "تنظیم دستی",
  withdrawal: "برداشت",
}

export const txTypeDotClass: Record<TxType, string> = {
  deposit: "bg-emerald-500",
  order_payment: "bg-sky-500",
  refund: "bg-amber-500",
  gift: "bg-violet-500",
  adjustment: "bg-muted-foreground/50",
  withdrawal: "bg-orange-500",
}

export const txStatusLabels: Record<TxStatus, string> = {
  completed: "تکمیل‌شده",
  pending: "در انتظار",
  failed: "ناموفق",
  reversed: "برگشت‌خورده",
}

export const txStatusDotClass: Record<TxStatus, string> = {
  completed: "bg-emerald-500",
  pending: "bg-amber-500",
  failed: "bg-destructive",
  reversed: "bg-muted-foreground/50",
}

const TX_DESCRIPTIONS = [
  "شارژ کیف‌پول از درگاه",
  "پرداخت سفارش",
  "بازگشت وجه سفارش لغوشده",
  "هدیه خوش‌آمدگویی",
  "اصلاح مانده توسط پشتیبانی",
  "برداشت به کارت بانکی",
  "کارمزد تراکنش",
]

function generateTransactions(count = 600): FinanceTransaction[] {
  const rand = mulberry32(770131)
  const types: TxType[] = [
    "deposit",
    "order_payment",
    "refund",
    "gift",
    "adjustment",
    "withdrawal",
  ]
  const rows: FinanceTransaction[] = []
  let balance = 2_400_000
  for (let i = 0; i < count; i++) {
    const type = pick(rand, types)
    const magnitude = randomAmount(rand, 50_000, 8_500_000)
    const credit = type === "deposit" || type === "refund" || type === "gift"
    const amount = credit ? magnitude : -magnitude
    balance = Math.max(0, balance + amount)
    const roll = rand()
    rows.push({
      id: `txn-${String(i + 1).padStart(5, "0")}`,
      userIndex: Math.floor(rand() * users.length),
      type,
      amount,
      balanceAfter: balance,
      status:
        roll < 0.86
          ? "completed"
          : roll < 0.93
            ? "pending"
            : roll < 0.97
              ? "failed"
              : "reversed",
      description: pick(rand, TX_DESCRIPTIONS),
      fee:
        type === "withdrawal" || type === "order_payment"
          ? randomAmount(rand, 1_000, 25_000)
          : null,
      createdAt: randomDate(rand),
    })
  }
  return rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

export const transactions = generateTransactions()

// ── Withdrawals ──────────────────────────────────────────────────────────────

export type WithdrawalStatus =
  "pending" | "processing" | "completed" | "failed" | "cancelled" | "rejected"

export type Withdrawal = {
  id: string
  userIndex: number
  /** Toman. */
  amount: number
  cardNumber: string
  cardHolderName: string
  bankId: string | null
  shaba: string
  status: WithdrawalStatus
  bankTransactionId: string | null
  /** Toman. */
  bankFee: number | null
  rejectReason: string | null
  adminNote: string | null
  completedAt: Date | null
  createdAt: Date
}

export const withdrawalStatusLabels: Record<WithdrawalStatus, string> = {
  pending: "در انتظار",
  processing: "در حال پردازش",
  completed: "تکمیل‌شده",
  failed: "ناموفق",
  cancelled: "لغو شده",
  rejected: "رد شده",
}

export const withdrawalStatusDotClass: Record<WithdrawalStatus, string> = {
  pending: "bg-amber-500",
  processing: "bg-sky-500",
  completed: "bg-emerald-500",
  failed: "bg-destructive",
  cancelled: "bg-muted-foreground/50",
  rejected: "bg-destructive",
}

const REJECT_REASONS = [
  "عدم تطابق نام صاحب کارت با مالک حساب",
  "شماره شبا نامعتبر است",
  "موجودی کیف‌پول کافی نیست",
]

function generateWithdrawals(count = 120): Withdrawal[] {
  const rand = mulberry32(550207)
  const rows: Withdrawal[] = []
  for (let i = 0; i < count; i++) {
    const userIndex = Math.floor(rand() * users.length)
    const user = users[userIndex]!
    const cardNumber = randomCardNumber(rand)
    const roll = rand()
    const status: WithdrawalStatus =
      roll < 0.34
        ? "pending"
        : roll < 0.48
          ? "processing"
          : roll < 0.78
            ? "completed"
            : roll < 0.84
              ? "failed"
              : roll < 0.9
                ? "cancelled"
                : "rejected"
    const done = status === "completed" || status === "failed"
    rows.push({
      id: `wdr-${String(i + 1).padStart(4, "0")}`,
      userIndex,
      amount: randomAmount(rand, 200_000, 25_000_000),
      cardNumber,
      cardHolderName: user.name,
      bankId: detectBankId(cardNumber),
      shaba: randomShaba(rand),
      status,
      bankTransactionId: done
        ? String(1_000_000_000 + Math.floor(rand() * 9_000_000_000))
        : null,
      bankFee: done ? randomAmount(rand, 0, 25_000) : null,
      rejectReason: status === "rejected" ? pick(rand, REJECT_REASONS) : null,
      adminNote: null,
      completedAt: done ? randomDate(rand, 90) : null,
      createdAt: randomDate(rand),
    })
  }
  return rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

export const withdrawals = generateWithdrawals()

// ── Bank cards ───────────────────────────────────────────────────────────────

export type BankCardStatus = "pending" | "verified" | "rejected"

export type BankCard = {
  id: string
  userIndex: number
  cardNumber: string
  cardHolderName: string
  bankId: string | null
  shaba: string | null
  status: BankCardStatus
  rejectReason: string | null
  reviewedAt: Date | null
  createdAt: Date
}

export const bankCardStatusLabels: Record<BankCardStatus, string> = {
  pending: "در انتظار بررسی",
  verified: "تأیید شده",
  rejected: "رد شده",
}

export const bankCardStatusDotClass: Record<BankCardStatus, string> = {
  pending: "bg-amber-500",
  verified: "bg-emerald-500",
  rejected: "bg-destructive",
}

function generateBankCards(count = 80): BankCard[] {
  const rand = mulberry32(310077)
  const rows: BankCard[] = []
  for (let i = 0; i < count; i++) {
    const userIndex = Math.floor(rand() * users.length)
    const user = users[userIndex]!
    const cardNumber = randomCardNumber(rand)
    const roll = rand()
    const status: BankCardStatus =
      roll < 0.5 ? "pending" : roll < 0.82 ? "verified" : "rejected"
    rows.push({
      id: `card-${String(i + 1).padStart(4, "0")}`,
      userIndex,
      cardNumber,
      cardHolderName: rand() < 0.9 ? user.name : pick(rand, TX_DESCRIPTIONS),
      bankId: detectBankId(cardNumber),
      shaba: rand() < 0.75 ? randomShaba(rand) : null,
      status,
      rejectReason: status === "rejected" ? pick(rand, REJECT_REASONS) : null,
      reviewedAt: status === "pending" ? null : randomDate(rand, 60),
      createdAt: randomDate(rand),
    })
  }
  return rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

export const bankCards = generateBankCards()

// ── Payment requests ─────────────────────────────────────────────────────────

export type PaymentRequestStatus =
  "pending" | "completed" | "failed" | "cancelled"

export type PaymentRequest = {
  id: string
  userIndex: number
  /** Toman. */
  amount: number
  description: string | null
  refId: string | null
  status: PaymentRequestStatus
  completedAt: Date | null
  createdAt: Date
}

export const paymentRequestStatusLabels: Record<PaymentRequestStatus, string> =
  {
    pending: "در انتظار",
    completed: "تکمیل‌شده",
    failed: "ناموفق",
    cancelled: "لغو شده",
  }

export const paymentRequestStatusDotClass: Record<
  PaymentRequestStatus,
  string
> = {
  pending: "bg-amber-500",
  completed: "bg-emerald-500",
  failed: "bg-destructive",
  cancelled: "bg-muted-foreground/50",
}

const PAYMENT_DESCRIPTIONS: (string | null)[] = [
  "شارژ کیف‌پول",
  "پرداخت فاکتور اشتراک",
  "تسویه سفارش",
  null,
  "پرداخت دستی",
]

function generatePaymentRequests(count = 150): PaymentRequest[] {
  const rand = mulberry32(90412)
  const rows: PaymentRequest[] = []
  for (let i = 0; i < count; i++) {
    const roll = rand()
    const status: PaymentRequestStatus =
      roll < 0.62
        ? "completed"
        : roll < 0.8
          ? "pending"
          : roll < 0.92
            ? "failed"
            : "cancelled"
    const done = status === "completed"
    rows.push({
      id: `pay-${String(i + 1).padStart(4, "0")}`,
      userIndex: Math.floor(rand() * users.length),
      amount: randomAmount(rand, 100_000, 15_000_000),
      description: pick(rand, PAYMENT_DESCRIPTIONS),
      refId: done
        ? `RF${String(Math.floor(rand() * 90_000_000) + 10_000_000)}`
        : null,
      status,
      completedAt: done ? randomDate(rand, 90) : null,
      createdAt: randomDate(rand),
    })
  }
  return rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

export const paymentRequests = generatePaymentRequests()

// ── Reconciliation ───────────────────────────────────────────────────────────

export type ReconStatus = "open" | "investigating" | "resolved" | "written_off"

export type ReconCase = {
  id: string
  title: string
  reasonCode: string
  reasonLabel: string
  entityType: string
  entityId: string
  /** Toman requested by the internal record. */
  requestedAmount: number
  /** Toman verified at the gateway, null when unknown. */
  verifiedAmount: number | null
  refNum: string | null
  rrn: string | null
  traceNumber: string | null
  status: ReconStatus
  details: string | null
  resolution: string | null
  createdAt: Date
  updatedAt: Date
}

export const reconStatusLabels: Record<ReconStatus, string> = {
  open: "باز",
  investigating: "در حال بررسی",
  resolved: "حل‌شده",
  written_off: "تعدیل‌شده",
}

export const reconStatusDotClass: Record<ReconStatus, string> = {
  open: "bg-destructive",
  investigating: "bg-amber-500",
  resolved: "bg-emerald-500",
  written_off: "bg-muted-foreground/50",
}

const RECON_REASONS = [
  {
    code: "GATEWAY_AMOUNT_MISMATCH",
    label: "مغایرت مبلغ درگاه",
    title: "مبلغ وریفای‌شده درگاه با رکورد داخلی نمی‌خواند",
  },
  {
    code: "GATEWAY_REVERSE_FAILED",
    label: "خطای برگشت وجه",
    title: "برگشت وجه در درگاه ناموفق بود",
  },
  {
    code: "DUPLICATE_CAPTURE",
    label: "برداشت تکراری",
    title: "دو برداشت هم‌مبلغ برای یک سفارش ثبت شد",
  },
  {
    code: "MISSING_RECEIPT",
    label: "رسید بانکی نامشخص",
    title: "رسید بانکی بدون تراکنش متناظر داخلی",
  },
] as const

function generateReconCases(count = 40): ReconCase[] {
  const rand = mulberry32(660043)
  const rows: ReconCase[] = []
  for (let i = 0; i < count; i++) {
    const reason = pick(rand, RECON_REASONS)
    const requestedAmount = randomAmount(rand, 200_000, 12_000_000)
    const mismatch = rand() < 0.55
    const roll = rand()
    const createdAt = randomDate(rand, 60)
    rows.push({
      id: `rcn-${String(i + 1).padStart(4, "0")}`,
      title: reason.title,
      reasonCode: reason.code,
      reasonLabel: reason.label,
      entityType: rand() < 0.6 ? "ORDER" : "PAYMENT",
      entityId:
        rand() < 0.6
          ? `ord-${String(Math.floor(rand() * 600) + 1).padStart(4, "0")}`
          : `pay-${String(Math.floor(rand() * 150) + 1).padStart(4, "0")}`,
      requestedAmount,
      verifiedAmount: mismatch
        ? requestedAmount +
          (rand() < 0.5 ? -1 : 1) * randomAmount(rand, 1_000, 200_000)
        : requestedAmount,
      refNum: String(1_000_000 + Math.floor(rand() * 9_000_000)),
      rrn: String(1_000_000_000_000 + Math.floor(rand() * 9_000_000_000_000)),
      traceNumber: String(100_000 + Math.floor(rand() * 899_999)),
      status:
        roll < 0.4
          ? "open"
          : roll < 0.62
            ? "investigating"
            : roll < 0.88
              ? "resolved"
              : "written_off",
      details: mismatch ? "اختلاف در رقم وریفای درگاه ثبت شد." : null,
      resolution:
        roll >= 0.62 ? "پس از بررسی رسید بانکی، پرونده بسته شد." : null,
      createdAt,
      updatedAt: new Date(
        createdAt.getTime() + Math.floor(rand() * 5 * 24 * 3600_000)
      ),
    })
  }
  return rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

export const reconCases = generateReconCases()

// ── Tax report ───────────────────────────────────────────────────────────────

export type TaxMonth = {
  jy: number
  jm: number
  label: string
  gross: number
  refunds: number
  gatewayFees: number
  netTaxable: number
  vat: number
  netFinal: number
}

const VAT_RATE = 0.1

function taxMonthSeed(jy: number, jm: number): number {
  return jy * 100 + jm * 7 + 13
}

/** Deterministic monthly buckets for a Jalali year (Toman). */
export function buildTaxYear(jy: number): TaxMonth[] {
  const months: TaxMonth[] = []
  for (let jm = 1; jm <= 12; jm++) {
    const rand = mulberry32(taxMonthSeed(jy, jm))
    const gross = randomAmount(rand, 40_000_000, 140_000_000)
    const refunds = Math.round(gross * (0.02 + rand() * 0.06))
    const gatewayFees = Math.round(gross * 0.01)
    const netTaxable = gross - refunds
    const vat = Math.round(netTaxable * VAT_RATE)
    months.push({
      jy,
      jm,
      label: formatDate(fromShamsi({ year: jy, month: jm, day: 1 }), "MMMM"),
      gross,
      refunds,
      gatewayFees,
      netTaxable,
      vat,
      netFinal: netTaxable - vat,
    })
  }
  return months
}

export type TaxTotals = {
  gross: number
  refunds: number
  gatewayFees: number
  netTaxable: number
  vat: number
  netFinal: number
}

export function sumTaxMonths(months: TaxMonth[]): TaxTotals {
  return months.reduce<TaxTotals>(
    (acc, m) => ({
      gross: acc.gross + m.gross,
      refunds: acc.refunds + m.refunds,
      gatewayFees: acc.gatewayFees + m.gatewayFees,
      netTaxable: acc.netTaxable + m.netTaxable,
      vat: acc.vat + m.vat,
      netFinal: acc.netFinal + m.netFinal,
    }),
    { gross: 0, refunds: 0, gatewayFees: 0, netTaxable: 0, vat: 0, netFinal: 0 }
  )
}

// ── Period reconciliation report ─────────────────────────────────────────────

export type ReconRangeKey = "month" | "last-month" | "days-90"

export const reconRangeLabels: Record<ReconRangeKey, string> = {
  month: "ماه جاری",
  "last-month": "ماه گذشته",
  "days-90": "90 روز اخیر",
}

export type ReconReport = {
  netInflow: number
  liability: number
  delta: number
  openCases: number
  lines: { key: string; label: string; value: number; bold?: boolean }[]
  notes: string[]
}

/** Deterministic period aggregates (Toman) for the reconciliation report. */
export function buildReconReport(range: ReconRangeKey): ReconReport {
  const rand = mulberry32(
    range === "month" ? 11 : range === "last-month" ? 22 : 33
  )
  const inflow = randomAmount(rand, 300_000_000, 900_000_000)
  const reversals = Math.round(inflow * (0.02 + rand() * 0.04))
  const payouts = Math.round(inflow * (0.1 + rand() * 0.12))
  const fees = Math.round(inflow * 0.01)
  const netInflow = inflow - reversals - payouts - fees
  const walletLiability = Math.round(netInflow * (0.3 + rand() * 0.15))
  const retained = Math.round(netInflow * (0.08 + rand() * 0.05))
  const openValue = Math.round(netInflow * (0.01 + rand() * 0.02))
  const liability = walletLiability + retained + openValue
  const openCases = reconCases.filter(
    (c) => c.status === "open" || c.status === "investigating"
  ).length
  const delta = netInflow - liability
  return {
    netInflow,
    liability,
    delta,
    openCases,
    lines: [
      { key: "inflow", label: "ورودی تأییدشده درگاه", value: inflow },
      { key: "reversals", label: "برگشتی‌ها", value: -reversals },
      { key: "payouts", label: "برداشت‌های تکمیل‌شده", value: -payouts },
      { key: "fees", label: "کارمزد بانکی", value: -fees },
      {
        key: "netInflow",
        label: "خالص ورودی تأییدشده دوره",
        value: netInflow,
        bold: true,
      },
      { key: "wallets", label: "بدهی کیف‌پول‌ها", value: walletLiability },
      { key: "retained", label: "درآمد نگه‌داشته‌شده", value: retained },
      { key: "open", label: "مغایرت باز", value: openValue },
      {
        key: "liability",
        label: "جمع بدهی‌ها و ذخایر لحظه‌ای",
        value: liability,
        bold: true,
      },
      { key: "delta", label: "اختلاف", value: delta, bold: true },
    ],
    notes: [
      "مبالغ لحظه‌ای از موجودی فعلی خوانده شده‌اند و با ورودی دوره مقایسه می‌شوند.",
      "غیرصفر بودن اختلاف در بازه‌های کوتاه طبیعی است.",
      "پرونده‌های باز مغایرت در بدهی‌ها لحاظ شده‌اند.",
    ],
  }
}

// ── Settlement batches ───────────────────────────────────────────────────────

export type SettlementStatus =
  "draft" | "sent" | "completed" | "partially_failed" | "failed"

export type SettlementBatch = {
  id: string
  bankId: string | null
  itemCount: number
  /** Total payout of the batch (Toman). */
  totalAmount: number
  failedCount: number
  status: SettlementStatus
  createdAt: Date
  settledAt: Date | null
}

export const settlementStatusLabels: Record<SettlementStatus, string> = {
  draft: "پیش‌نویس",
  sent: "ارسال‌شده به بانک",
  completed: "تسویه‌شده",
  partially_failed: "تسویه ناقص",
  failed: "ناموفق",
}

export const settlementStatusDotClass: Record<SettlementStatus, string> = {
  draft: "bg-muted-foreground/50",
  sent: "bg-sky-500",
  completed: "bg-emerald-500",
  partially_failed: "bg-amber-500",
  failed: "bg-destructive",
}

function generateSettlements(count = 45): SettlementBatch[] {
  const rand = mulberry32(770_021)
  return Array.from({ length: count }, (_, i) => {
    const createdAt = randomDate(rand, 120)
    const status = pick(rand, [
      "draft",
      "sent",
      "completed",
      "completed",
      "completed",
      "partially_failed",
      "failed",
    ] as SettlementStatus[])
    const itemCount = 3 + Math.floor(rand() * 25)
    const failedCount =
      status === "failed"
        ? itemCount
        : status === "partially_failed"
          ? 1 + Math.floor(rand() * 4)
          : 0
    const settled =
      status === "completed" || status === "partially_failed"
        ? new Date(createdAt.getTime() + Math.floor(rand() * 3 * 24 * 3600_000))
        : null
    return {
      id: `set-${String(1400 - i).padStart(4, "0")}`,
      bankId: detectBankId(randomCardNumber(rand)),
      itemCount,
      totalAmount: randomAmount(rand, 20_000_000, 600_000_000),
      failedCount,
      status,
      createdAt,
      settledAt: settled,
    }
  }).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

export const settlements = generateSettlements()

// ── Fees & commissions report ────────────────────────────────────────────────

export type FeeChannel = {
  id: string
  label: string
  ordersCount: number
  /** Gross order volume through the channel (Toman). */
  gross: number
  /** Platform commission rate, e.g. 0.06. */
  rate: number
  /** Commission earned by the platform (Toman). */
  commission: number
}

export const feeChannels: readonly string[] = [
  "پرداخت آنلاین (درگاه)",
  "کیف‌پول",
  "پرداخت در محل",
  "قسطی (BNPL)",
]

function generateFeeChannels(): FeeChannel[] {
  const rand = mulberry32(880_113)
  return feeChannels.map((label, i) => {
    const ordersCount = 400 + Math.floor(rand() * 3_800)
    const gross = randomAmount(rand, 80_000_000, 520_000_000)
    const rate = [0.06, 0.045, 0.08, 0.05][i]!
    return {
      id: `fee-ch-${i + 1}`,
      label,
      ordersCount,
      gross,
      rate,
      commission: Math.round(gross * rate),
    }
  })
}

export const feeChannelRows = generateFeeChannels()

export type FeeCategoryRow = {
  id: string
  label: string
  ordersCount: number
  gross: number
  rate: number
  commission: number
}

const FEE_CATEGORIES = [
  "کالای دیجیتال",
  "پوشاک",
  "خوراکی و سوپرمارکتی",
  "آرایشی و بهداشتی",
  "خانه و آشپزخانه",
  "کتاب و لوازم تحریر",
]

function generateFeeCategories(): FeeCategoryRow[] {
  const rand = mulberry32(990_227)
  return FEE_CATEGORIES.map((label, i) => {
    const ordersCount = 200 + Math.floor(rand() * 2_600)
    const gross = randomAmount(rand, 40_000_000, 380_000_000)
    const rate = Math.round((0.04 + rand() * 0.06) * 1000) / 1000
    return {
      id: `fee-cat-${i + 1}`,
      label,
      ordersCount,
      gross,
      rate,
      commission: Math.round(gross * rate),
    }
  })
}

export const feeCategoryRows = generateFeeCategories()

// ── Seller balances ──────────────────────────────────────────────────────────

export type BalanceStatus = "normal" | "held" | "indebted"

export type SellerBalance = {
  id: string
  userIndex: number
  /** Opening balance of the current period (Toman, signed). */
  opening: number
  credits: number
  debits: number
  /** Manual adjustments (Toman, signed). */
  adjustments: number
  status: BalanceStatus
  lastActivityAt: Date
}

export const balanceStatusLabels: Record<BalanceStatus, string> = {
  normal: "عادی",
  held: "مسدود",
  indebted: "بدهکار",
}

export const balanceStatusDotClass: Record<BalanceStatus, string> = {
  normal: "bg-emerald-500",
  held: "bg-amber-500",
  indebted: "bg-destructive",
}

function generateBalances(count = 90): SellerBalance[] {
  const rand = mulberry32(660_033)
  return Array.from({ length: count }, (_, i) => {
    const userIndex = Math.floor(rand() * 400)
    const opening =
      rand() < 0.3
        ? -randomAmount(rand, 50_000, 8_000_000)
        : randomAmount(rand, 200_000, 60_000_000)
    const credits = randomAmount(rand, 500_000, 180_000_000)
    const debits = randomAmount(rand, 300_000, 160_000_000)
    const adjustments =
      rand() < 0.15
        ? (rand() < 0.5 ? -1 : 1) * randomAmount(rand, 10_000, 3_000_000)
        : 0
    const closing = opening + credits - debits + adjustments
    return {
      id: `bal-${String(900 - i).padStart(4, "0")}`,
      userIndex,
      opening,
      credits,
      debits,
      adjustments,
      status:
        closing < 0
          ? "indebted"
          : pick<BalanceStatus>(rand, ["normal", "normal", "held"]),
      lastActivityAt: randomDate(rand, 60),
    }
  }).sort((a, b) => b.lastActivityAt.getTime() - a.lastActivityAt.getTime())
}

export const sellerBalances = generateBalances()

// ── CSV export ───────────────────────────────────────────────────────────────

/** Download rows as an Excel-compatible CSV (BOM + Persian content). */
export function exportRowsToCsv(
  filename: string,
  header: string[],
  rows: (string | number)[][]
) {
  const escape = (v: string | number) => {
    const s = String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  // \uFEFF BOM so Excel opens the Persian CSV with the right encoding.
  const csv = `\uFEFF${[header, ...rows].map((r) => r.map(escape).join(",")).join("\n")}`
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
