// Mock products for the products listing - 140 rows generated with a seeded
// PRNG so every reload/table mount sees the same dataset (no hydration
// drift). Prices are in Toman, images are seeded picsum placeholders.
//
// Every row comes out of one entry of `PRODUCT_CATALOG`, so its name, category,
// brand and class always belong together (a «شلوار جین» is «پوشاک», wears an
// apparel brand and is never sized by a gadget class).
//
// Every product belongs to a product CLASS (see `product-classes.ts`) which
// decides the variant OPTION GROUPS it can have: color, size, storage, … Each
// product carries the cartesian product of its class's option groups as
// `variants` (capped at MAX_VARIANTS), and every combination has its own price
// and stock. The row-level `price`/`stock` stay derived so sorting, filtering
// and the metrics band keep working on a single number per product.

import {
  findProductClass,
  OPTION_TYPE_LABELS,
  PRODUCT_CLASS_IDS,
  type OptionTypeId,
  type OptionValue,
  type OptionGroup,
  type ProductClassId,
} from "./product-classes"
import { toFaNumber } from "@workspace/ui/lib/format"
import type { Value } from "platejs"

export type ProductStatus = "draft" | "published" | "archived"

/** One buyable combination of the product's option groups. */
export type ProductVariant = {
  id: string
  sku: string
  /** GTIN/EAN printed on the barcode label for this combination. */
  barcode: string | null
  /** groupId → valueId of the class option groups this variant picks. */
  optionValueIds: Record<string, string>
  /** Toman, always a round number. The pure (regular) price. */
  price: number
  /** Discounted (off) price for this combination, or null when not on sale. */
  salePrice: number | null
  /** Toman purchase (cost) price; 0 means "inherit the product cost". */
  cost: number
  stock: number
  /** Own picture; null means "use the product image". */
  image: string | null
  /** Own shipping weight in grams; null means "inherit the product weight". */
  weightGrams: number | null
}

export type Product = {
  id: string
  sku: string
  /** Parent GTIN (e.g. the shelf carton); combination labels live on the
      variants. Null when nothing has been scanned. */
  barcode: string | null
  slug: string
  name: string
  /** English title the slug is derived from; empty on legacy seeds. */
  nameEn: string
  image: string
  category: string
  brand: string
  /** Which product class decides the available variant options. */
  classId: ProductClassId
  /** Simple = one price for the whole product; variable = per-combination. */
  pricingMode: "simple" | "variable"
  /** Seller-created option values per group - appended to the class values
      in the builder, e.g. a new «آبی روشن» for رنگ. */
  customValues: Record<string, OptionValue[]>
  /** When false, stock is not tracked and the product reads as unlimited. */
  trackStock: boolean
  /** Empty for classes without option groups (single-SKU products). */
  variants: ProductVariant[]
  /** Toman, always a round number. Lowest variant regular price (pure). */
  price: number
  /** Best (lowest) effective sale price, or null when nothing is on sale. */
  salePrice: number | null
  /** Toman purchase (cost) price. 0 means "not tracked" - the margin readout
      stays hidden rather than showing a fake 100% profit. */
  cost: number
  /** Sum of the variant stocks (see `productStock`). */
  stock: number
  status: ProductStatus
  /** Rich-text description (platejs document), edited on the detail page. */
  description: Value | null
  /** One-line excerpt for cards and listings. */
  shortDescription: string
  /** SEO meta + social preview (OG falls back to the gallery cover). */
  seo: ProductSeo
  /** Recent customer reviews awaiting moderation. */
  reviewList: ProductReview[]
  /** Cross-sell picks, by product id. */
  relatedIds: string[]
  upsellIds: string[]
  /** Packing weight, dimensions and the carrier band this product ships in. */
  shipping: ProductShipping
  /** VAT band this product is sold under. */
  taxClass: TaxClassId
  /** Whether the listed price already includes VAT (Iranian retail default). */
  taxInclusive: boolean
  /** Cart quantity rules - min/max/step, enforced at checkout. */
  orderRules: OrderRules
  /** How the shop behaves when the last unit is sold. */
  stockPolicy: ProductStockPolicy
  /** Free-form seller tags, e.g. «ارسال رایگان» - searchable, not curated. */
  tags: string[]
  /** Curated collections this product belongs to (see `PRODUCT_COLLECTIONS`). */
  collections: string[]
  /** Merchandising badges shown on cards and the storefront grid. */
  badges: ProductBadge[]
  /** When the draft should go live by itself; null disables scheduling. */
  publishAt: Date | null
  /** Marketplaces this product is listed on (the site itself follows status). */
  channels: SalesChannel[]
  /** Class-specific data (licence prefix, download URL, duration…). */
  classFields: Record<string, string>
  /** Buyer-supplied fields required at purchase (email, password…). */
  purchaseFields: PurchaseField[]
  /** Who changed what and when - newest last. */
  history: ProductHistoryEvent[]
  /** Key-value spec rows shown beside the title and edited in General. */
  features: ProductFeature[]
  /** Installment sale: master switch plus enabled BNPL providers. */
  installmentEnabled: boolean
  installmentProviders: InstallmentProvider[]
  /** Gallery media - the cover is always the first entry. */
  gallery: ProductMedia[]
  /** 0–5, one decimal. */
  rating: number
  reviews: number
  sales: number
  views: number
  createdAt: Date
  updatedAt: Date
}

export type ProductMediaKind = "image" | "video"

export type ProductMedia = {
  id: string
  kind: ProductMediaKind
  /** Image URL, or the video file URL. */
  src: string
  /** Poster frame for videos; unused for images. */
  poster: string | null
  /** Alt text for search engines and screen readers; null = not written yet. */
  alt: string | null
}

export type ProductFeature = {
  id: string
  label: string
  value: string
}

export type ProductSeo = {
  metaTitle: string
  metaDescription: string
  /** Null means "use the gallery cover". */
  ogImage: string | null
  /** Preferred URL; null means "derive it from the slug". */
  canonical: string | null
  /** Keep the page out of search results (archived / discontinued items). */
  noindex: boolean
  /** The one phrase the page should rank for. */
  focusKeyword: string
  /** English-locale overrides; empty means "fall back to the Persian pair". */
  enTitle: string
  enDescription: string
}

/** Blank SEO block - also the shape old snapshots are revived against. */
export const EMPTY_SEO: ProductSeo = {
  metaTitle: "",
  metaDescription: "",
  ogImage: null,
  canonical: null,
  noindex: false,
  focusKeyword: "",
  enTitle: "",
  enDescription: "",
}

/** Shop-wide defaults for the selling setup, shared by new products and the
    revive path for snapshots written before these fields existed. */
export const DEFAULT_SHIPPING: ProductShipping = {
  weightGrams: null,
  lengthCm: null,
  widthCm: null,
  heightCm: null,
  classId: "standard",
}

export const DEFAULT_ORDER_RULES: OrderRules = { min: 1, max: null, step: 1 }

export const DEFAULT_STOCK_POLICY: ProductStockPolicy = {
  allowBackorder: false,
  hideWhenOutOfStock: false,
  lowStockThreshold: null,
  restockNotify: false,
}

export type ReviewStatus = "pending" | "approved" | "hidden"

export type ProductReview = {
  id: string
  author: string
  rating: number
  text: string
  createdAt: Date
  status: ReviewStatus
  reply: string | null
}

export type PurchaseFieldType =
  "text" | "password" | "email" | "phone" | "national-id" | "number"

export type PurchaseField = {
  id: string
  label: string
  type: PurchaseFieldType
  required: boolean
}

export const PURCHASE_FIELD_TYPES: { id: PurchaseFieldType; label: string }[] =
  [
    { id: "text", label: "متن" },
    { id: "password", label: "رمز عبور" },
    { id: "email", label: "ایمیل" },
    { id: "phone", label: "موبایل" },
    { id: "national-id", label: "کد ملی" },
    { id: "number", label: "عدد" },
  ]

/** One field-level difference an event produced, ready to render as
    «قیمت: ۱۰۰٬۰۰۰ → ۱۵۰٬۰۰۰» in the history list. */
export type ProductFieldChange = {
  /** Dotted path on the product, e.g. `shipping.weightGrams`. */
  path: string
  /** Persian label for that path. */
  label: string
  /** Formatted value before the edit. */
  before: string
  /** Formatted value after the edit. */
  after: string
}

export type ProductHistoryEvent = {
  id: string
  at: Date
  actor: string
  action: string
  detail?: string
  /** Every field this event touched - the event's diff. */
  changes?: ProductFieldChange[]
  /** Previous top-level values, replayed by «بازگردانی». Absent when this
      event cannot be undone (no diff, or a payload too big to keep). */
  restore?: Record<string, unknown>
}

/** Extra per-class data fields rendered on the detail page. */
export const CLASS_EXTRA_FIELDS: Record<
  string,
  { key: string; label: string; placeholder: string }[]
> = {
  software: [
    {
      key: "licensePrefix",
      label: "پیشوند کلید لایسنس",
      placeholder: "VLN-PRO-",
    },
    { key: "downloadUrl", label: "نشانی دانلود", placeholder: "https://…" },
  ],
  subscription: [
    { key: "durationMonths", label: "مدت (ماه)", placeholder: "۱۲" },
    { key: "trialDays", label: "دوره آزمایشی (روز)", placeholder: "۷" },
  ],
}

export type ShippingClassId = "standard" | "heavy" | "fragile" | "digital"

/** Carrier bands the shop packs into - a digital licence never needs a box. */
export const SHIPPING_CLASSES: {
  id: ShippingClassId
  label: string
  description: string
}[] = [
  { id: "standard", label: "استاندارد", description: "بسته‌بندی معمولی پست" },
  { id: "heavy", label: "سنگین", description: "بالای ۳ کیلوگرم، باربری" },
  {
    id: "fragile",
    label: "شکستنی",
    description: "بسته‌بندی ضربه‌گیر و بیمه",
  },
  { id: "digital", label: "دیجیتال", description: "بدون ارسال فیزیکی" },
]

export type TaxClassId = "standard" | "reduced" | "exempt"

/** VAT bands - Iranian retail prices are normally quoted tax-inclusive. */
export const TAX_CLASSES: {
  id: TaxClassId
  label: string
  rate: number
  description: string
}[] = [
  {
    id: "standard",
    label: "استاندارد (۱۰٪)",
    rate: 10,
    description: "نرخ عمومی ارزش افزوده",
  },
  {
    id: "reduced",
    label: "کاهش‌یافته (۵٪)",
    rate: 5,
    description: "کالاهای مشمول نرخ ترجیحی",
  },
  {
    id: "exempt",
    label: "معاف از مالیات",
    rate: 0,
    description: "کالای دیجیتال و اقلام معاف",
  },
]

export type ProductShipping = {
  /** Packed weight in grams; null = unknown. */
  weightGrams: number | null
  /** Packed dimensions in centimetres; null = unmeasured. */
  lengthCm: number | null
  widthCm: number | null
  heightCm: number | null
  classId: ShippingClassId
}

/** Cart quantity rules - «فقط بسته‌های ۵ تایی» and the like. */
export type OrderRules = {
  min: number
  max: number | null
  step: number
}

export type ProductStockPolicy = {
  /** Sell past zero and fulfil later. */
  allowBackorder: boolean
  /** Drop the product from the storefront grid once it sells out. */
  hideWhenOutOfStock: boolean
  /** Units left when the low-stock warning fires; null = the shop default. */
  lowStockThreshold: number | null
  /** Collect a restock waitlist and mail it when the product is back. */
  restockNotify: boolean
}

export type ProductBadge = "new" | "bestseller" | "featured" | "limited"

export const PRODUCT_BADGES: {
  id: ProductBadge
  label: string
  description: string
}[] = [
  { id: "new", label: "جدید", description: "نشان «تازه رسیده» روی کارت" },
  {
    id: "bestseller",
    label: "پرفروش",
    description: "نشان «پرفروش‌ترین» روی کارت",
  },
  { id: "featured", label: "ویژه", description: "نمایش در ویترین پیشنهادی" },
  {
    id: "limited",
    label: "محدود",
    description: "موجودی محدود، شمارش معکوس",
  },
]

/** Curated collections a product can be filed into (see the merchandising
    registry for the storefront's own shelves). */
export const PRODUCT_COLLECTIONS = [
  "پیشنهاد ویژه",
  "تازه‌های هفته",
  "هدیه زیر ۱ میلیون",
  "پرفروش‌های ماه",
  "ست دانشجویی",
  "ست دورکاری",
] as const

export type SalesChannel = "torob" | "basalam" | "digikala"

/** Marketplaces the shop syndicates its catalog to. */
export const SALES_CHANNELS: {
  id: SalesChannel
  label: string
  description: string
}[] = [
  {
    id: "torob",
    label: "ترب",
    description: "مقایسه قیمت - فقط فید عنوان و قیمت",
  },
  {
    id: "basalam",
    label: "باسلام",
    description: "فروشگاه غرفه با موجودی هم‌زمان",
  },
  {
    id: "digikala",
    label: "دیجی‌کالا",
    description: "مارکت‌پلیس - نیازمند تأیید کاتالوگ",
  },
]

export type InstallmentProvider = "snappay" | "digipay" | "azkipay" | "blupay"

export const INSTALLMENT_PROVIDERS: {
  id: InstallmentProvider
  label: string
}[] = [
  { id: "snappay", label: "اسنپ‌پی" },
  { id: "digipay", label: "دیجی‌پی" },
  { id: "azkipay", label: "ازکی‌پی" },
  { id: "blupay", label: "بلوپی" },
]

export const productStatusLabels: Record<ProductStatus, string> = {
  draft: "پیش‌نویس",
  published: "منتشر شده",
  archived: "بایگانی",
}

export const productStatusDotClass: Record<ProductStatus, string> = {
  draft: "bg-zinc-400",
  published: "bg-emerald-500",
  archived: "bg-orange-500",
}

/** Pipeline order - archived leaves the pipeline. */
export const PRODUCT_STATUSES: ProductStatus[] = [
  "draft",
  "published",
  "archived",
]

export const statusRank = (status: ProductStatus): number =>
  PRODUCT_STATUSES.indexOf(status)

/** At or below this many units a product counts as low on stock. */
export const LOW_STOCK_THRESHOLD = 5

/** Public storefront base - the template ships the admin only, so the demo
    host stands in and `NEXT_PUBLIC_STOREFRONT_URL` overrides it. */
export function storefrontBase(): string {
  const configured = process.env.NEXT_PUBLIC_STOREFRONT_URL
  return (
    configured && configured.trim() ? configured : "https://velin.shop"
  ).replace(/\/+$/, "")
}

/** Public URL of one product, used by «مشاهده در فروشگاه» and the canonical
    hint in the SEO section. */
export function storefrontProductUrl(slug: string): string {
  return `${storefrontBase()}/products/${slug}`
}

/** Low-stock cut-off for one product: its own policy, else the shop default. */
export function lowStockThreshold(product: Product): number {
  const own = product.stockPolicy?.lowStockThreshold
  return own != null && own > 0 ? own : LOW_STOCK_THRESHOLD
}

/** Cost of one combination: its own, else the product's. 0 = not tracked. */
export function effectiveCost(
  product: Product,
  variant?: ProductVariant
): number {
  return (variant?.cost ?? 0) > 0 ? variant!.cost : (product.cost ?? 0)
}

/** Margin on one combination, or null when no cost is recorded. */
export function variantMargin(
  product: Product,
  variant?: ProductVariant
): { amount: number; percent: number } | null {
  const cost = effectiveCost(product, variant)
  if (cost <= 0) return null
  const price =
    variant != null
      ? effectivePrice(variant.price, variant.salePrice)
      : effectivePrice(product.price, product.salePrice)
  if (price <= 0) return null
  return {
    amount: price - cost,
    percent: Math.round(((price - cost) / price) * 100),
  }
}

/** Average margin across the combinations that record a cost, or null. */
export function productMargin(product: Product): {
  percent: number
  amount: number
  variants: number
} | null {
  const priced = product.variants.length > 0 ? product.variants : [undefined]
  let percent = 0
  let amount = 0
  let counted = 0
  for (const variant of priced) {
    const margin = variantMargin(product, variant)
    if (!margin) continue
    percent += margin.percent
    amount += margin.amount
    counted += 1
  }
  if (counted === 0) return null
  return {
    percent: Math.round(percent / counted),
    amount: Math.round(amount / counted),
    variants: counted,
  }
}

/** A product smaller than this can only be packed as its own box. */
export function packedVolumeCm3(shipping: ProductShipping): number | null {
  const { lengthCm, widthCm, heightCm } = shipping
  if (lengthCm == null || widthCm == null || heightCm == null) return null
  return lengthCm * widthCm * heightCm
}

/** Upper bound on the generated combinations per product. */
export const MAX_VARIANTS = 12

export function isOutOfStock(product: Product): boolean {
  if (!product.trackStock) return false
  return productStock(product) <= 0
}

export function isLowStock(product: Product): boolean {
  const stock = productStock(product)
  return stock > 0 && stock <= lowStockThreshold(product)
}

/** Draft whose publish time is still ahead. */
export function isScheduled(product: Product): boolean {
  return product.publishAt != null && product.publishAt.getTime() > Date.now()
}

/** Percentage saved on the best deal against the pure price, or null. */
export function discountPercent(product: Product): number | null {
  if (product.salePrice == null || product.salePrice >= product.price)
    return null
  return Math.round(((product.price - product.salePrice) / product.price) * 100)
}

// ── variant-derived views ────────────────────────────────────────────────────

/** Effective (selling) price of one row or combination. */
export function effectivePrice(
  price: number,
  salePrice: number | null
): number {
  return salePrice ?? price
}

/** Cheapest effective combination (the product `salePrice ?? price` when it
    has no variants). */
export function productMinPrice(product: Product): number {
  let min = effectivePrice(product.price, product.salePrice)
  for (const variant of product.variants) {
    const deal = effectivePrice(variant.price, variant.salePrice)
    if (deal < min) min = deal
  }
  return min
}

/** Dearest effective combination. */
export function productMaxPrice(product: Product): number {
  let max = effectivePrice(product.price, product.salePrice)
  for (const variant of product.variants) {
    const deal = effectivePrice(variant.price, variant.salePrice)
    if (deal > max) max = deal
  }
  return max
}

/** Whether the combinations span more than one price. */
export function productHasPriceRange(product: Product): boolean {
  return (
    productHasVariants(product) &&
    productMaxPrice(product) > productMinPrice(product)
  )
}

export function productHasVariants(product: Product): boolean {
  return product.variants.length > 0
}

export function productVariantCount(product: Product): number {
  return product.variants.length
}

/** Total units across every combination (falls back to the row stock). */
export function productStock(product: Product): number {
  if (product.variants.length === 0) return product.stock
  let total = 0
  for (const variant of product.variants) total += variant.stock
  return total
}

/** Option values of one type that this product's variants actually use. */
function productOptionValues(
  product: Product,
  type: OptionTypeId
): OptionValue[] {
  const productClass = findProductClass(product.classId)
  if (!productClass || product.variants.length === 0) return []
  const seen = new Set<string>()
  const out: OptionValue[] = []
  for (const group of productClass.optionGroups) {
    if (group.type !== type) continue
    for (const value of group.values) {
      if (seen.has(value.id)) continue
      const used = product.variants.some(
        (variant) => variant.optionValueIds[group.id] === value.id
      )
      if (!used) continue
      seen.add(value.id)
      out.push(value)
    }
  }
  return out
}

/** Colors the product is available in, in registry order. */
export function productColorValues(product: Product): OptionValue[] {
  return productOptionValues(product, "color")
}

/** Sizes the product is available in, in registry order. */
export function productSizeValues(product: Product): OptionValue[] {
  return productOptionValues(product, "size")
}

/** Every used value of one option group, in registry order. */
export function productGroupValues(
  product: Product,
  group: OptionGroup
): OptionValue[] {
  if (product.variants.length === 0) return []
  return group.values.filter((value) =>
    product.variants.some(
      (variant) => variant.optionValueIds[group.id] === value.id
    )
  )
}

/** The product's class, or undefined for an unknown id. */
export function productClass(product: Product) {
  return findProductClass(product.classId)
}

/**
 * Short Persian summary of the used option groups, e.g. «۳ رنگ · ۵ سایز».
 * Empty for products without variants.
 */
export function productOptionSummary(product: Product): string {
  const productClass = findProductClass(product.classId)
  if (!productClass || product.variants.length === 0) return ""
  const parts: string[] = []
  for (const group of productClass.optionGroups) {
    const count = productGroupValues(product, group).length
    if (count > 0) {
      parts.push(`${toFaNumber(count)} ${OPTION_TYPE_LABELS[group.type]}`)
    }
  }
  return parts.join(" · ")
}

export const PRODUCT_CATEGORIES = [
  "لپ‌تاپ و کامپیوتر",
  "موبایل و تبلت",
  "هدفون و صدا",
  "ساعت و مچ‌بند هوشمند",
  "لوازم جانبی",
  "کنسول و بازی",
  "پوشاک",
  "لوازم مصرفی",
  "نرم‌افزار",
  "اشتراک",
] as const

export const PRODUCT_BRANDS = [
  // Devices and computer hardware.
  "اپل",
  "سامسونگ",
  "شیائومی",
  "سونی",
  "ایسوس",
  "لنوو",
  "Anker",
  "Logitech",
  // Software publishers (the `software` class).
  "مایکروسافت",
  "ادوبی",
  "کسپرسکی",
  // Subscription services (the `subscription` class).
  "نتفلیکس",
  "اسپاتیفای",
  "گوگل",
  // Apparel houses (the `clothing` class).
  "نایک",
  "آدیداس",
  "پوما",
  "لیوایز",
  "زارا",
  // Consumable suppliers (the `consumable` class).
  "انرژایزر",
  "دوراسل",
  "اچ‌پی",
  "کانن",
] as const

/** Every category and brand the catalog is allowed to draw from. */
type Category = (typeof PRODUCT_CATEGORIES)[number]
type Brand = (typeof PRODUCT_BRANDS)[number]

/**
 * One entry of the mock catalog: a product TYPE bundled with everything that
 * has to agree with it - the category it is filed under, the brands that
 * plausibly make it and the classes it plausibly ships as. The generator pulls
 * a type out of the class's own pool and then a brand out of that same entry,
 * so a «تی‌شرت نخی» can never end up branded «اپل», filed under «هدفون و صدا»
 * or sized like a shirt by a gadget class.
 */
type ProductType = {
  name: string
  category: Category
  /** Brands that realistically make this product. */
  brands: readonly Brand[]
  /** Classes that realistically apply. Every class owns at least one type. */
  classes: readonly ProductClassId[]
}

const PRODUCT_CATALOG: ProductType[] = [
  // ── لپ‌تاپ و کامپیوتر ────────────────────────────────────
  {
    name: "لپ‌تاپ اولترابوک",
    category: "لپ‌تاپ و کامپیوتر",
    brands: ["اپل", "ایسوس", "لنوو"],
    classes: ["computer"],
  },
  {
    name: "لپ‌تاپ گیمینگ",
    category: "لپ‌تاپ و کامپیوتر",
    brands: ["ایسوس", "لنوو"],
    classes: ["computer"],
  },
  {
    name: "مک‌بوک ایر",
    category: "لپ‌تاپ و کامپیوتر",
    brands: ["اپل"],
    classes: ["computer"],
  },
  {
    name: "حافظه اکسترنال SSD",
    category: "لپ‌تاپ و کامپیوتر",
    brands: ["سامسونگ", "لنوو"],
    classes: ["computer"],
  },
  {
    name: "فلش مموری پرسرعت",
    category: "لپ‌تاپ و کامپیوتر",
    brands: ["سامسونگ", "شیائومی", "Anker"],
    classes: ["computer"],
  },
  {
    name: "مانیتور ۲۷ اینچ",
    category: "لپ‌تاپ و کامپیوتر",
    brands: ["سامسونگ", "ایسوس"],
    classes: ["computer"],
  },
  {
    name: "مانیتور گیمینگ منحنی",
    category: "لپ‌تاپ و کامپیوتر",
    brands: ["سامسونگ", "ایسوس"],
    classes: ["computer"],
  },
  {
    name: "کارت گرافیک میان‌رده",
    category: "لپ‌تاپ و کامپیوتر",
    brands: ["ایسوس"],
    classes: ["computer"],
  },
  {
    name: "رم DDR5 کیت دوکاناله",
    category: "لپ‌تاپ و کامپیوتر",
    brands: ["ایسوس", "لنوو"],
    classes: ["computer"],
  },
  {
    name: "روتر بی‌سیم دوبانده",
    category: "لپ‌تاپ و کامپیوتر",
    brands: ["ایسوس", "شیائومی"],
    classes: ["computer"],
  },
  {
    name: "وب‌کم ۴K",
    category: "لپ‌تاپ و کامپیوتر",
    brands: ["Logitech"],
    classes: ["accessory"],
  },
  {
    name: "بسته لپ‌تاپ + لایسنس",
    category: "لپ‌تاپ و کامپیوتر",
    brands: ["اپل", "ایسوس", "لنوو"],
    classes: ["bundle"],
  },

  // ── موبایل و تبلت ────────────────────────────────────────
  {
    name: "گوشی هوشمند",
    category: "موبایل و تبلت",
    brands: ["سامسونگ", "شیائومی"],
    classes: ["mobile"],
  },
  {
    name: "گوشی پرچمدار",
    category: "موبایل و تبلت",
    brands: ["اپل", "سامسونگ"],
    classes: ["mobile"],
  },
  {
    name: "گوشی هوشمند تاشو",
    category: "موبایل و تبلت",
    brands: ["سامسونگ"],
    classes: ["mobile"],
  },
  {
    name: "تبلت اندرویدی",
    category: "موبایل و تبلت",
    brands: ["سامسونگ", "شیائومی", "لنوو"],
    classes: ["mobile"],
  },
  {
    name: "آیپد ایر",
    category: "موبایل و تبلت",
    brands: ["اپل"],
    classes: ["mobile"],
  },
  {
    name: "بسته گوشی + لایسنس",
    category: "موبایل و تبلت",
    brands: ["اپل", "سامسونگ"],
    classes: ["bundle"],
  },

  // ── هدفون و صدا ──────────────────────────────────────────
  {
    name: "هدفون بی‌سیم نویزکنسلینگ",
    category: "هدفون و صدا",
    brands: ["سونی", "اپل", "سامسونگ"],
    classes: ["audio"],
  },
  {
    name: "هدفون استودیویی",
    category: "هدفون و صدا",
    brands: ["سونی"],
    classes: ["audio"],
  },
  {
    name: "ایرباد ورزشی",
    category: "هدفون و صدا",
    brands: ["اپل", "سامسونگ", "شیائومی"],
    classes: ["audio"],
  },
  {
    name: "هندزفری سیمی",
    category: "هدفون و صدا",
    brands: ["سونی", "Anker"],
    classes: ["audio"],
  },
  {
    name: "اسپیکر بلوتوثی قابل حمل",
    category: "هدفون و صدا",
    brands: ["Anker", "سونی", "شیائومی"],
    classes: ["audio"],
  },
  {
    name: "ساندبار خانگی",
    category: "هدفون و صدا",
    brands: ["سونی", "سامسونگ"],
    classes: ["audio"],
  },
  {
    name: "میکروفون یواس‌بی",
    category: "هدفون و صدا",
    brands: ["Logitech", "سونی"],
    classes: ["audio"],
  },

  // ── ساعت و مچ‌بند هوشمند ─────────────────────────────────
  {
    name: "ساعت هوشمند",
    category: "ساعت و مچ‌بند هوشمند",
    brands: ["اپل", "سامسونگ", "شیائومی"],
    classes: ["accessory"],
  },
  {
    name: "مچ‌بند سلامتی",
    category: "ساعت و مچ‌بند هوشمند",
    brands: ["شیائومی", "سامسونگ"],
    classes: ["accessory"],
  },

  // ── لوازم جانبی ──────────────────────────────────────────
  {
    name: "پاوربانک فست‌شارژ",
    category: "لوازم جانبی",
    brands: ["Anker", "شیائومی"],
    classes: ["accessory"],
  },
  {
    name: "شارژر دیواری چند پورت",
    category: "لوازم جانبی",
    brands: ["Anker", "سامسونگ"],
    classes: ["accessory"],
  },
  {
    name: "کابل تایپ-سی بافته",
    category: "لوازم جانبی",
    brands: ["Anker"],
    classes: ["accessory"],
  },
  {
    name: "هاب USB چندکاره",
    category: "لوازم جانبی",
    brands: ["Anker"],
    classes: ["accessory"],
  },
  {
    name: "ماوس بی‌سیم ارگونومیک",
    category: "لوازم جانبی",
    brands: ["Logitech"],
    classes: ["accessory"],
  },
  {
    name: "کیبورد مکانیکال",
    category: "لوازم جانبی",
    brands: ["Logitech", "ایسوس"],
    classes: ["accessory"],
  },
  {
    name: "کیبورد بی‌سیم کم‌پروفایل",
    category: "لوازم جانبی",
    brands: ["Logitech", "اپل"],
    classes: ["accessory"],
  },
  {
    name: "قاب ژله‌ای مقاوم",
    category: "لوازم جانبی",
    brands: ["Anker", "شیائومی"],
    classes: ["accessory"],
  },
  {
    name: "محافظ صفحه شیشه‌ای",
    category: "لوازم جانبی",
    brands: ["Anker", "سامسونگ"],
    classes: ["accessory"],
  },
  {
    name: "پایه نگهدارنده تبلت",
    category: "لوازم جانبی",
    brands: ["Anker"],
    classes: ["accessory"],
  },
  {
    name: "پایه لپ‌تاپ آلومینیومی",
    category: "لوازم جانبی",
    brands: ["Anker"],
    classes: ["accessory"],
  },
  {
    name: "کول‌پد خنک‌کننده",
    category: "لوازم جانبی",
    brands: ["Anker", "Logitech"],
    classes: ["accessory"],
  },
  {
    name: "رینگ لایت استودیویی",
    category: "لوازم جانبی",
    brands: ["Anker", "Logitech"],
    classes: ["accessory"],
  },
  {
    name: "کیف لپ‌تاپ ضدآب",
    category: "لوازم جانبی",
    brands: ["Anker", "لنوو"],
    classes: ["accessory"],
  },
  {
    name: "کوله‌پشتی لپ‌تاپ",
    category: "لوازم جانبی",
    brands: ["Anker", "لنوو"],
    classes: ["accessory"],
  },

  // ── کنسول و بازی ─────────────────────────────────────────
  {
    name: "کنسول بازی خانگی",
    category: "کنسول و بازی",
    brands: ["سونی"],
    classes: ["bundle"],
  },
  {
    name: "دسته بازی بی‌سیم",
    category: "کنسول و بازی",
    brands: ["سونی", "Logitech"],
    classes: ["accessory"],
  },
  {
    name: "هدست گیمینگ",
    category: "کنسول و بازی",
    brands: ["سونی", "Logitech"],
    classes: ["audio"],
  },
  {
    name: "لایسنس بازی دیجیتال",
    category: "کنسول و بازی",
    brands: ["سونی"],
    classes: ["software"],
  },
  {
    name: "بسته کنسول + لایسنس",
    category: "کنسول و بازی",
    brands: ["سونی"],
    classes: ["bundle"],
  },

  // ── پوشاک ────────────────────────────────────────────────
  {
    name: "تی‌شرت نخی",
    category: "پوشاک",
    brands: ["نایک", "آدیداس", "پوما", "زارا"],
    classes: ["clothing"],
  },
  {
    name: "هودی کلاه‌دار",
    category: "پوشاک",
    brands: ["نایک", "آدیداس", "زارا"],
    classes: ["clothing"],
  },
  {
    name: "شلوار جین",
    category: "پوشاک",
    brands: ["لیوایز", "زارا"],
    classes: ["clothing"],
  },
  {
    name: "کاپشن بادگیر",
    category: "پوشاک",
    brands: ["نایک", "آدیداس", "پوما"],
    classes: ["clothing"],
  },
  {
    name: "پیراهن آستین‌بلند",
    category: "پوشاک",
    brands: ["زارا", "لیوایز"],
    classes: ["clothing"],
  },
  {
    name: "کفش ورزشی",
    category: "پوشاک",
    brands: ["نایک", "آدیداس", "پوما"],
    classes: ["clothing"],
  },
  {
    name: "جوراب ساق‌دار",
    category: "پوشاک",
    brands: ["نایک", "پوما", "آدیداس"],
    classes: ["clothing"],
  },
  {
    name: "کلاه کپ",
    category: "پوشاک",
    brands: ["نایک", "آدیداس", "زارا"],
    classes: ["clothing"],
  },

  // ── لوازم مصرفی ──────────────────────────────────────────
  {
    name: "باتری قلمی",
    category: "لوازم مصرفی",
    brands: ["انرژایزر", "دوراسل"],
    classes: ["consumable"],
  },
  {
    name: "باتری سکه‌ای",
    category: "لوازم مصرفی",
    brands: ["انرژایزر", "دوراسل"],
    classes: ["consumable"],
  },
  {
    name: "کاغذ چاپ A4",
    category: "لوازم مصرفی",
    brands: ["اچ‌پی", "کانن"],
    classes: ["consumable"],
  },
  {
    name: "جوهر کارتریج",
    category: "لوازم مصرفی",
    brands: ["اچ‌پی", "کانن"],
    classes: ["consumable"],
  },
  {
    name: "دستمال الکلی",
    category: "لوازم مصرفی",
    brands: ["Anker", "شیائومی"],
    classes: ["consumable"],
  },

  // ── نرم‌افزار ────────────────────────────────────────────
  {
    name: "لایسنس سیستم‌عامل",
    category: "نرم‌افزار",
    brands: ["مایکروسافت"],
    classes: ["software"],
  },
  {
    name: "لایسنس نرم‌افزار اداری",
    category: "نرم‌افزار",
    brands: ["مایکروسافت"],
    classes: ["software"],
  },
  {
    name: "لایسنس آنتی‌ویروس",
    category: "نرم‌افزار",
    brands: ["کسپرسکی", "مایکروسافت"],
    classes: ["software"],
  },
  {
    name: "لایسنس نرم‌افزار ویرایش عکس",
    category: "نرم‌افزار",
    brands: ["ادوبی"],
    classes: ["software"],
  },
  {
    name: "لایسنس نرم‌افزار ویرایش ویدیو",
    category: "نرم‌افزار",
    brands: ["ادوبی"],
    classes: ["software"],
  },
  {
    name: "لایسنس نرم‌افزار حسابداری",
    category: "نرم‌افزار",
    brands: ["مایکروسافت"],
    classes: ["software"],
  },

  // ── اشتراک ───────────────────────────────────────────────
  {
    name: "اشتراک پخش موسیقی",
    category: "اشتراک",
    brands: ["اسپاتیفای", "اپل", "سونی"],
    classes: ["subscription"],
  },
  {
    name: "اشتراک کتاب صوتی",
    category: "اشتراک",
    brands: ["اپل", "سونی"],
    classes: ["subscription"],
  },
  {
    name: "اشتراک فیلم و سریال",
    category: "اشتراک",
    brands: ["نتفلیکس", "اپل"],
    classes: ["subscription"],
  },
  {
    name: "اشتراک تناسب اندام",
    category: "اشتراک",
    brands: ["اپل", "سامسونگ"],
    classes: ["subscription"],
  },
  {
    name: "اشتراک فضای ابری",
    category: "اشتراک",
    brands: ["گوگل", "اپل", "مایکروسافت"],
    classes: ["subscription"],
  },
  {
    name: "اشتراک سرویس آنلاین بازی",
    category: "اشتراک",
    brands: ["سونی"],
    classes: ["subscription"],
  },
  {
    name: "اشتراک پشتیبانی نرم‌افزار",
    category: "اشتراک",
    brands: ["مایکروسافت", "ادوبی"],
    classes: ["subscription"],
  },
]

/**
 * Plausible price band per category (Toman). One flat 0.45M…95M distribution
 * would price a t-shirt like a laptop, so the band narrows with the category
 * and the squared roll below keeps the cheap end of each band denser.
 */
const PRICE_BAND_BY_CATEGORY: Record<Category, { min: number; max: number }> = {
  "لپ‌تاپ و کامپیوتر": { min: 1_800_000, max: 92_000_000 },
  "موبایل و تبلت": { min: 4_500_000, max: 88_000_000 },
  "هدفون و صدا": { min: 700_000, max: 42_000_000 },
  "ساعت و مچ‌بند هوشمند": { min: 900_000, max: 38_000_000 },
  "لوازم جانبی": { min: 150_000, max: 9_000_000 },
  "کنسول و بازی": { min: 1_200_000, max: 62_000_000 },
  پوشاک: { min: 250_000, max: 5_500_000 },
  "لوازم مصرفی": { min: 80_000, max: 2_400_000 },
  نرم‌افزار: { min: 200_000, max: 9_000_000 },
  اشتراک: { min: 120_000, max: 4_500_000 },
}

/**
 * Software and subscriptions are filed under their own category, but they are
 * priced like digital goods - a «لایسنس آنتی‌ویروس» must not inherit the laptop
 * band.
 */
const DIGITAL_PRICE_BAND = { min: 200_000, max: 9_000_000 }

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

const VARIANTS = [
  "",
  "پرو",
  "لایت",
  "مکس",
  "نسخه ۲۰۲۶",
  "ویژه",
  "استاندارد",
  "پلاس",
  "نسل جدید",
]

/**
 * Types that can be sold as a given class, derived from `type.classes` so the
 * catalog and this index can never drift apart. Every class owns at least one
 * type, which is what gives each class a healthy slice of the 140 rows.
 */
function buildTypesByClass(): Record<ProductClassId, ProductType[]> {
  const byClass = {} as Record<ProductClassId, ProductType[]>
  for (const classId of PRODUCT_CLASS_IDS) byClass[classId] = []
  for (const type of PRODUCT_CATALOG) {
    for (const classId of type.classes) byClass[classId].push(type)
  }
  return byClass
}

const TYPES_BY_CLASS = buildTypesByClass()

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step
}

/** Cartesian product of the class option groups, capped at `MAX_VARIANTS`. */
function combinations(groups: OptionGroup[]): Record<string, string>[] {
  let combos: Record<string, string>[] = [{}]
  for (const group of groups) {
    const next: Record<string, string>[] = []
    outer: for (const combo of combos) {
      for (const value of group.values) {
        next.push({ ...combo, [group.id]: value.id })
        if (next.length >= MAX_VARIANTS) break outer
      }
    }
    combos = next
  }
  return combos
}

/** Stable identity for one combination - used to dedupe generated sets
    and to highlight duplicates in the pricing table. */
export function comboKey(optionValueIds: Record<string, string>): string {
  return Object.entries(optionValueIds)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([groupId, valueId]) => `${groupId}:${valueId}`)
    .join("|")
}

/** Cartesian product of the *selected* groups/values for the detail
    combination builder - same cap as the generator. */
export function buildCombinations(
  groups: OptionGroup[],
  enabled: Set<string>,
  picked: Record<string, string[]>
): Record<string, string>[] {
  const active = groups.filter(
    (g) => enabled.has(g.id) && (picked[g.id]?.length ?? 0) > 0
  )
  if (active.length === 0) return []
  let combos: Record<string, string>[] = [{}]
  for (const group of active) {
    const next: Record<string, string>[] = []
    for (const combo of combos) {
      for (const valueId of picked[group.id]!) {
        next.push({ ...combo, [group.id]: valueId })
        if (next.length >= MAX_VARIANTS) return next
      }
    }
    combos = next
  }
  return combos
}

/** Human-readable combination title, e.g. «مشکی · L». Seller-created
    values resolve first so custom picks never render as raw ids. */
export function variantTitle(
  variant: ProductVariant,
  classId: ProductClassId,
  customValues?: Record<string, OptionValue[]>
): string {
  const groups = findProductClass(classId)?.optionGroups ?? []
  const lookup = new Map(
    groups.map((group) => [
      group.id,
      new Map(
        [...group.values, ...(customValues?.[group.id] ?? [])].map(
          (value) => [value.id, value.label] as const
        )
      ),
    ])
  )
  const parts = Object.entries(variant.optionValueIds).map(
    ([groupId, valueId]) => lookup.get(groupId)?.get(valueId) ?? valueId
  )
  return parts.length > 0 ? parts.join(" · ") : "تک‌مدل"
}

/** How the generated units are spread over a product's variants. */
type StockProfile = "out" | "low" | "healthy"

function buildVariants(args: {
  productId: string
  sku: string
  basePrice: number
  image: string
  classId: ProductClassId
  profile: StockProfile
  rand: () => number
}): ProductVariant[] {
  const { productId, sku, basePrice, image, classId, profile, rand } = args
  const groups = findProductClass(classId)?.optionGroups ?? []
  if (groups.length === 0) return []

  const combos = combinations(groups)
  // Low profile: spread 1…LOW_STOCK_THRESHOLD units round-robin so the row
  // total always lands in the low band; healthy profile: variant 0 is always
  // healthy so the row total can never look out of stock by accident.
  const lowTotal = 1 + Math.floor(rand() * LOW_STOCK_THRESHOLD)

  return combos.map((optionValueIds, index) => {
    // The selling number first, then the pure reference above it: when the
    // dice land on a sale, `price` is the struck-through pure price and
    // `salePrice` the deal - otherwise they are one and the same.
    const sale = Math.max(
      50_000,
      roundTo(basePrice * (1 + (rand() - 0.3) * 0.5), 50_000)
    )
    const onSale = rand() < 0.3
    const price = onSale ? roundTo(sale * (1.08 + rand() * 0.3), 50_000) : sale

    let stock: number
    if (profile === "out") {
      stock = 0
    } else if (profile === "low") {
      const base = Math.floor(lowTotal / combos.length)
      const remainder = lowTotal % combos.length
      stock = base + (index < remainder ? 1 : 0)
    } else if (index === 0) {
      stock = LOW_STOCK_THRESHOLD + 1 + Math.floor(rand() * 45)
    } else {
      const roll = rand()
      stock =
        roll < 0.1
          ? 0
          : roll < 0.22
            ? 1 + Math.floor(rand() * LOW_STOCK_THRESHOLD)
            : LOW_STOCK_THRESHOLD + 1 + Math.floor(rand() * 45)
    }

    const suffix = Object.values(optionValueIds)
      .map((valueId) => valueId.toUpperCase())
      .join("-")

    return {
      id: `${productId}-v${index + 1}`,
      sku: `${sku}-${suffix}`,
      barcode: null,
      optionValueIds,
      price,
      salePrice: onSale ? sale : null,
      cost: 0,
      stock,
      // The template ships one picture per product; `null` means "fall back
      // to `product.image`".
      image: index === 0 ? image : null,
      weightGrams: null,
    }
  })
}

const SAMPLE_VIDEO_URL =
  "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"

const FEATURE_DEFS: [string, string[]][] = [
  ["جنس", ["نخ", "پلی‌استر", "چرم طبیعی", "فلز", "پلاستیک فشرده"]],
  ["گارانتی", ["۱۸ ماهه", "۲۴ ماهه", "بدون گارانتی"]],
  ["کشور سازنده", ["ایران", "چین", "آلمان"]],
  ["وزن", ["۲۵۰ گرم", "۵۰۰ گرم", "۱ کیلوگرم"]],
  ["ابعاد", ["۲۰×۱۵×۱۰ سانتی‌متر", "۳۰×۲۰×۱۵ سانتی‌متر"]],
]

/** Deterministic spec rows for one seed product. */
function buildFeatures(seedIndex: number): ProductFeature[] {
  const rand = mulberry32(5500 + seedIndex * 29)
  const defs = [...FEATURE_DEFS].sort(() => rand() - 0.5).slice(0, 3)
  return defs.map(([label, values], k) => ({
    id: `feat-${seedIndex}-${k}`,
    label,
    value: values[Math.floor(rand() * values.length)]!,
  }))
}

/** Deterministic gallery: the cover plus two extra angles, and a short
    clip on every third product. Only the cover starts with alt text - the
    rest is the seller's job, which is what the manager's warning counts. */
function buildGallery(
  seedIndex: number,
  cover: string,
  name: string
): ProductMedia[] {
  const gallery: ProductMedia[] = [
    {
      id: `med-${seedIndex}-1`,
      kind: "image",
      src: cover,
      poster: null,
      alt: name,
    },
    {
      id: `med-${seedIndex}-2`,
      kind: "image",
      src: `https://picsum.photos/seed/velin-gallery-${seedIndex}-a/640/640`,
      poster: null,
      alt: null,
    },
    {
      id: `med-${seedIndex}-3`,
      kind: "image",
      src: `https://picsum.photos/seed/velin-gallery-${seedIndex}-b/640/640`,
      poster: null,
      alt: null,
    },
  ]
  if (seedIndex % 3 === 0) {
    gallery.push({
      id: `med-${seedIndex}-4`,
      kind: "video",
      src: SAMPLE_VIDEO_URL,
      poster: `https://picsum.photos/seed/velin-gallery-${seedIndex}-poster/640/640`,
      alt: null,
    })
  }
  return gallery
}

/** Digital goods skip packing entirely; everything else gets a plausible box. */
const DIGITAL_CLASSES = new Set<ProductClassId>(["software", "subscription"])

/** Packed-weight band per category (grams) - a keyboard does not weigh like
    a gaming laptop, and a licence weighs nothing at all. */
const WEIGHT_BAND_BY_CATEGORY: Record<Category, [number, number]> = {
  "لپ‌تاپ و کامپیوتر": [600, 4200],
  "موبایل و تبلت": [180, 900],
  "هدفون و صدا": [120, 2600],
  "ساعت و مچ‌بند هوشمند": [30, 140],
  "لوازم جانبی": [40, 900],
  "کنسول و بازی": [250, 4200],
  پوشاک: [120, 1500],
  "لوازم مصرفی": [200, 2600],
  نرم‌افزار: [0, 0],
  اشتراک: [0, 0],
}

/** GTIN-style label: 626 is Iran's GS1 member prefix, then nine digits and a
    check digit - what a real barcode label would carry. */
function buildBarcode(rand: () => number): string {
  const digits = Array.from({ length: 9 }, () => Math.floor(rand() * 10)).join(
    ""
  )
  const body = `626${digits}`
  let sum = 0
  for (let i = 0; i < body.length; i++) {
    sum += Number(body.charAt(i)) * (i % 2 === 0 ? 1 : 3)
  }
  return `${body}${(10 - (sum % 10)) % 10}`
}

/** Variant facts the pricing table edits: purchase cost (margin) and label. */
function buildVariantCommercials(
  variants: ProductVariant[],
  seedIndex: number
): ProductVariant[] {
  const rand = mulberry32(7700 + seedIndex * 53)
  let barcode = buildBarcode(rand)
  const applied = variants.map((variant) => {
    // Cost lands in a sane retail band: 55–80% of the regular price, so the
    // margin readout has something believable to show.
    const cost = roundTo(variant.price * (0.55 + rand() * 0.25), 1000)
    const labelled = rand() < 0.7
    const next = labelled ? barcode : null
    if (labelled) barcode = buildBarcode(rand)
    return {
      ...variant,
      cost,
      barcode: next,
      // A quarter of the combinations pack as their own box.
      weightGrams: rand() < 0.25 ? 50 + Math.round(rand() * 1800) : null,
    }
  })
  return applied
}

/** Weight, box and carrier band for one product. */
function buildShipping(
  seedIndex: number,
  classId: ProductClassId,
  category: Category
): ProductShipping {
  if (DIGITAL_CLASSES.has(classId)) {
    return {
      weightGrams: null,
      lengthCm: null,
      widthCm: null,
      heightCm: null,
      classId: "digital",
    }
  }
  const rand = mulberry32(7800 + seedIndex * 59)
  const band = WEIGHT_BAND_BY_CATEGORY[category]
  const weightGrams = roundTo(band[0] + rand() ** 1.6 * (band[1] - band[0]), 10)
  // A box a bit bigger than the goods: the cube root of the weight, nudged.
  const side = Math.max(6, Math.round(Math.cbrt(weightGrams / 0.25)))
  return {
    weightGrams,
    lengthCm: side + 2 + Math.round(rand() * 6),
    widthCm: Math.max(4, side - 2 + Math.round(rand() * 4)),
    heightCm: Math.max(2, side - 4 + Math.round(rand() * 4)),
    classId:
      weightGrams >= 3000 ? "heavy" : rand() < 0.22 ? "fragile" : "standard",
  }
}

const TAG_POOL = [
  "ارسال رایگان",
  "گارانتی اصالت",
  "اورجینال",
  "تحویل امروز",
  "بسته‌بندی هدیه",
  "خرید اقساطی",
  "خرید عمده",
  "تخفیف ویژه",
]

/** VAT band, cart rules, stock policy, tags, collections, badges, scheduled
    publishing and marketplace listings - the rest of the selling setup. */
function buildCommercials(args: {
  seedIndex: number
  classId: ProductClassId
  status: ProductStatus
  sales: number
  createdAt: Date
  base: number
  day: number
  /** Cheapest regular price - the anchor for a simple product's cost. */
  price: number
  hasVariants: boolean
}): {
  taxClass: TaxClassId
  taxInclusive: boolean
  barcode: string | null
  cost: number
  orderRules: OrderRules
  stockPolicy: ProductStockPolicy
  tags: string[]
  collections: string[]
  badges: ProductBadge[]
  publishAt: Date | null
  channels: SalesChannel[]
} {
  const { seedIndex, classId, status, sales, createdAt, base, day, price } =
    args
  const rand = mulberry32(7900 + seedIndex * 61)
  const digital = DIGITAL_CLASSES.has(classId)

  const taxRoll = rand()
  const taxClass: TaxClassId = digital
    ? "exempt"
    : taxRoll < 0.08
      ? "exempt"
      : taxRoll < 0.2
        ? "reduced"
        : "standard"

  // Bulk goods sell in packs: a step above one is what makes the rule matter.
  const step = rand() < 0.18 ? 5 : rand() < 0.3 ? 2 : 1
  const orderRules: OrderRules = {
    min: step > 1 ? step : rand() < 0.12 ? 2 : 1,
    max: rand() < 0.25 ? (step > 1 ? 50 : 20) : null,
    step,
  }

  const lowRoll = rand()
  const stockPolicy: ProductStockPolicy = {
    allowBackorder: rand() < 0.2,
    hideWhenOutOfStock: rand() < 0.15,
    lowStockThreshold: lowRoll < 0.22 ? (lowRoll < 0.08 ? 3 : 10) : null,
    restockNotify: rand() < 0.35,
  }

  const tagSet = new Set<string>()
  const tagCount = 1 + Math.floor(rand() * 3)
  while (tagSet.size < tagCount) {
    const tag = TAG_POOL[Math.floor(rand() * TAG_POOL.length)]!
    tagSet.add(tag)
  }
  const tags = [...tagSet]

  const collections: string[] = []
  if (rand() < 0.45) {
    const first =
      PRODUCT_COLLECTIONS[Math.floor(rand() * PRODUCT_COLLECTIONS.length)]!
    collections.push(first)
    if (rand() < 0.25) {
      const second =
        PRODUCT_COLLECTIONS[Math.floor(rand() * PRODUCT_COLLECTIONS.length)]!
      if (second !== first) collections.push(second)
    }
  }

  const badges: ProductBadge[] = []
  if (base - createdAt.getTime() < 45 * day && rand() < 0.75) badges.push("new")
  if (sales > 600) badges.push("bestseller")
  if (rand() < 0.14) badges.push("featured")
  if (rand() < 0.1) badges.push("limited")

  const publishAt =
    status === "draft" && rand() < 0.35
      ? new Date(base + (1 + Math.floor(rand() * 12)) * day)
      : null

  // Marketplaces mirror a live catalog, so a draft is never syndicated.
  const channels: SalesChannel[] = []
  if (status === "published") {
    if (rand() < 0.6) channels.push("torob")
    if (rand() < 0.35) channels.push("basalam")
    if (rand() < 0.25) channels.push("digikala")
  }

  return {
    taxClass,
    taxInclusive: taxClass === "exempt" ? rand() < 0.5 : rand() < 0.85,
    // Variable products price every combination, so the row keeps no parent
    // barcode of its own - see the per-variant labels instead.
    barcode: args.hasVariants || rand() < 0.3 ? null : buildBarcode(rand),
    cost: args.hasVariants ? 0 : roundTo(price * (0.6 + rand() * 0.2), 1000),
    orderRules,
    stockPolicy,
    tags,
    collections,
    badges,
    publishAt,
    channels,
  }
}

function stringSeed(value: string): number {
  let hash = 0
  for (let i = 0; i < value.length; i++) {
    hash = (Math.imul(hash, 31) + value.charCodeAt(i)) | 0
  }
  return hash
}

const REVIEW_AUTHORS = ["سارا م.", "امیر ر.", "نگار س.", "بابک ت.", "الهام ک."]
const REVIEW_TEXTS = [
  "کیفیتش از انتظارم بهتر بود.",
  "ارسال سریع بود ولی بسته‌بندی می‌توانست بهتر باشد.",
  "دقیقاً همون چیزی بود که توی عکس‌ها دیده بودم.",
  "برای این قیمت عالیه، پیشنهاد می‌کنم.",
  "یک ستاره کم کردم چون رنگش کمی فرق داشت.",
]

/** A few recent reviews for roughly half the seeds. */
function buildReviews(seedIndex: number): ProductReview[] {
  const rand = mulberry32(6600 + seedIndex * 41)
  if (rand() < 0.5) return []
  const count = 1 + Math.floor(rand() * 3)
  const day = 24 * 3600_000
  return Array.from({ length: count }, (_, seq) => {
    const statusRoll = rand()
    return {
      id: `rev-${seedIndex}-${seq}`,
      author: REVIEW_AUTHORS[Math.floor(rand() * REVIEW_AUTHORS.length)]!,
      rating: 3 + Math.floor(rand() * 3),
      text: REVIEW_TEXTS[Math.floor(rand() * REVIEW_TEXTS.length)]!,
      createdAt: new Date(Date.now() - Math.floor(rand() * 45 + 1) * day),
      status: (statusRoll < 0.6
        ? "approved"
        : statusRoll < 0.8
          ? "pending"
          : "hidden") as ReviewStatus,
      reply: null,
    }
  })
}

/** Buyer-supplied fields by class - subscriptions need credentials. */
function buildPurchaseFields(classId: ProductClassId): PurchaseField[] {
  if (classId === "subscription") {
    return [
      { id: "pf-email", label: "ایمیل حساب", type: "email", required: true },
      { id: "pf-pass", label: "رمز عبور", type: "password", required: true },
    ]
  }
  if (classId === "software") {
    return [
      {
        id: "pf-email",
        label: "ایمیل تحویل لایسنس",
        type: "email",
        required: true,
      },
    ]
  }
  return []
}

/** Deterministic cross-sell picks from the seed range. */
function buildRelated(
  seedIndex: number,
  count: number,
  rand: () => number
): string[] {
  const ids = new Set<string>()
  while (ids.size < count) {
    const n = 1 + Math.floor(rand() * 140)
    const id = `prd-${n}`
    if (id !== `prd-${seedIndex}`) ids.add(id)
  }
  return [...ids]
}

/** Seed changelog: created, published when live, one price touch. */
function buildHistory(
  createdAt: Date,
  updatedAt: Date,
  status: ProductStatus,
  rand: () => number
): ProductHistoryEvent[] {
  const events: ProductHistoryEvent[] = [
    {
      id: `h-${createdAt.getTime()}-0`,
      at: createdAt,
      actor: "مدیر فروشگاه",
      action: "ایجاد محصول",
    },
  ]
  if (status === "published") {
    events.push({
      id: `h-${createdAt.getTime()}-1`,
      at: new Date(
        createdAt.getTime() +
          Math.round((updatedAt.getTime() - createdAt.getTime()) / 2)
      ),
      actor: "مدیر فروشگاه",
      action: "انتشار",
    })
  }
  if (updatedAt.getTime() - createdAt.getTime() > 3600_000 && rand() < 0.5) {
    events.push({
      id: `h-${updatedAt.getTime()}-2`,
      at: updatedAt,
      actor: "مدیر فروشگاه",
      action: "به‌روزرسانی قیمت و موجودی",
    })
  }
  return events
}

/** Fresh default combinations for a class - used when the detail page
    (re)generates variants. Deterministic per product+class so server and
    client agree and repeated opens don't reshuffle prices. Generated rows
    start unpriced (price 0) so the seller prices each one explicitly. */
export function freshVariantsForClass(
  productId: string,
  sku: string,
  basePrice: number,
  classId: ProductClassId
): ProductVariant[] {
  return buildVariants({
    productId,
    sku,
    basePrice: Math.max(50_000, basePrice),
    image: "",
    classId,
    profile: "healthy",
    rand: mulberry32(stringSeed(`${productId}:${classId}`)),
  }).map((variant) => ({
    ...variant,
    price: 0,
    salePrice: null,
    stock: 0,
  }))
}

function buildProducts(count = 140): Product[] {
  const rand = mulberry32(20260914)
  // Fixed base so the dataset is identical on server and client.
  const base = new Date("2026-09-12T09:30:00Z").getTime()
  const day = 24 * 60 * 60 * 1000
  const out: Product[] = []
  for (let i = 0; i < count; i++) {
    const statusRoll = rand()
    const status: ProductStatus =
      statusRoll < 0.68 ? "published" : statusRoll < 0.88 ? "draft" : "archived"

    // The class is cycled (not sampled) so every class owns an equal slice of
    // the 140 rows; the product TYPE is then drawn from that class's own pool,
    // so the name, category, brand and class all come from one catalog entry
    // and cannot contradict each other.
    const classId = PRODUCT_CLASS_IDS[i % PRODUCT_CLASS_IDS.length]!
    const pool = TYPES_BY_CLASS[classId]
    const productType = pool[Math.floor(rand() * pool.length)]!
    const category = productType.category
    // Licences are priced as software, everything else by its category band.
    const band =
      classId === "software" || classId === "subscription"
        ? DIGITAL_PRICE_BAND
        : PRICE_BAND_BY_CATEGORY[category]
    const basePrice = roundTo(
      band.min + rand() ** 2 * (band.max - band.min),
      50_000
    )

    // Same 10% out / 15% low / healthy split the flat rows used to have, now
    // applied to the variant stock instead of a single number.
    const stockRoll = rand()
    const profile: StockProfile =
      stockRoll < 0.1 ? "out" : stockRoll < 0.25 ? "low" : "healthy"

    const variant = VARIANTS[Math.floor(rand() * VARIANTS.length)]!
    const name = variant ? `${productType.name} ${variant}` : productType.name
    const brand =
      productType.brands[Math.floor(rand() * productType.brands.length)]!
    const number = 1001 + i
    const sku = `VLN-${number}`
    const image = `https://picsum.photos/seed/velin-product-${i + 1}/640/640`

    const variants = buildVariantCommercials(
      buildVariants({
        productId: `prd-${i + 1}`,
        sku,
        basePrice,
        image,
        classId,
        profile,
        rand,
      }),
      i + 1
    )

    // Row price/stock are derived from the variants so sorting, the price and
    // stock filters and the metrics band keep operating on one number.
    // `price` is the pure reference (min regular), `salePrice` the best deal.
    const regulars = variants.map((v) => v.price)
    const deals = variants.map((v) => v.salePrice ?? v.price)
    const price = regulars.length > 0 ? Math.min(...regulars) : basePrice
    const bestDeal = deals.length > 0 ? Math.min(...deals) : basePrice
    const salePrice =
      variants.length > 0
        ? bestDeal < price
          ? bestDeal
          : null
        : rand() < 0.32
          ? roundTo(price * (0.7 + rand() * 0.2), 50_000)
          : null
    const stock = variants.length
      ? variants.reduce((total, v) => total + v.stock, 0)
      : profile === "out"
        ? 0
        : profile === "low"
          ? 1 + Math.floor(rand() * LOW_STOCK_THRESHOLD)
          : LOW_STOCK_THRESHOLD + 1 + Math.floor(rand() * 240)

    const createdAt = new Date(base - rand() * 420 * day)
    const updatedAt = new Date(
      createdAt.getTime() + rand() * (base - createdAt.getTime())
    )

    const installmentProviders =
      rand() < 0.4
        ? (["snappay", "digipay", "azkipay", "blupay"] as const).filter(
            () => rand() < 0.6
          )
        : []
    const installmentEnabled = installmentProviders.length > 0

    // New selling setup, generated off its own stream so the numbers above
    // stay exactly as they were.
    const salesCount = status === "draft" ? 0 : Math.floor(rand() ** 2 * 900)
    const commercials = buildCommercials({
      seedIndex: i + 1,
      classId,
      status,
      sales: salesCount,
      createdAt,
      base,
      day,
      price,
      hasVariants: variants.length > 0,
    })
    const shipping = buildShipping(i + 1, classId, category)

    out.push({
      id: `prd-${i + 1}`,
      sku,
      slug: `velin-${number}`,
      name,
      nameEn: "",
      image,
      category,
      brand,
      classId,
      pricingMode:
        (findProductClass(classId)?.optionGroups.length ?? 0) > 0
          ? "variable"
          : "simple",
      trackStock: true,
      variants,
      price,
      salePrice,
      ...commercials,
      shipping,
      seo: status === "archived" ? { ...EMPTY_SEO, noindex: true } : EMPTY_SEO,
      stock,
      status,
      description: null,
      shortDescription: `${name} با ضمانت اصالت و ارسال سریع.`,
      reviewList: buildReviews(i + 1),
      relatedIds: rand() < 0.7 ? buildRelated(i + 1, 3, rand) : [],
      upsellIds: rand() < 0.4 ? buildRelated(i + 1, 2, rand) : [],
      classFields: {},
      purchaseFields: buildPurchaseFields(classId),
      history: buildHistory(createdAt, updatedAt, status, rand),
      features: buildFeatures(i + 1),
      installmentEnabled,
      installmentProviders: [...installmentProviders],
      customValues: {},
      gallery: buildGallery(i + 1, image, name),
      rating: Math.round((2.6 + rand() * 2.4) * 10) / 10,
      reviews: Math.floor(rand() ** 2 * 480),
      sales: salesCount,
      views: status === "draft" ? 0 : Math.floor(rand() ** 2 * 26_000),
      createdAt,
      updatedAt,
    })
  }
  return out
}

export const products = buildProducts()

export function findProductById(id: string): Product | undefined {
  return products.find((p) => p.id === id)
}
