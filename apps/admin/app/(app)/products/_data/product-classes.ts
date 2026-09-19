// Product classes + variant option-type registry.
//
// A product CLASS is a product FAMILY (پوشاک، موبایل، کامپیوتر، …) - it is never
// named after how the product is fulfilled. It decides which variant OPTION
// GROUPS a product can have; HOW the class is shipped (physical, digital or
// both) is a separate `fulfilment` field, shown as a badge and never part of
// the class name. The table below is the single source of truth: the create/
// detail UIs, the list filters and the mock generator all read from it.
//
// ── HOW TO EXTEND ────────────────────────────────────────────────────────────
//
// Add a new OPTION TYPE (e.g. «وزن»):
//   1. add its id to `OptionTypeId`,
//   2. add its Persian label to `OPTION_TYPE_LABELS`.
//   That's it - `OptionGroup`s referencing the new type render as text chips.
//   Types that need a visual control (like `color` → swatch circles) are the
//   only ones that also touch the renderer, keyed off `type`.
//
// Add a new CLASS (e.g. «کتاب»):
//   push one entry into `PRODUCT_CLASSES` with its `name`, `fulfilment` and
//   its `optionGroups`. Nothing else in the app needs to change: the class
//   filter, the class badge, the variant generator and the option summary all
//   derive from this array.
//
// A class with `optionGroups: []` is a single-SKU product (no variants).

/** Every kind of option a product variant can be built from. */
export type OptionTypeId =
  | "color"
  | "size"
  | "material"
  | "storage"
  | "ram"
  | "capacity"
  | "license"
  | "duration"
  | "pack"
  | "flavor"

/** One selectable value of an option group. `swatch` is a hex color and is
    only meaningful for the `color` type. */
export type OptionValue = { id: string; label: string; swatch?: string }

/** One variant axis of a class, with its selectable values. */
export type OptionGroup = {
  id: string
  type: OptionTypeId
  label: string
  values: OptionValue[]
}

export type ProductClassId =
  | "clothing"
  | "mobile"
  | "computer"
  | "accessory"
  | "audio"
  | "consumable"
  | "software"
  | "subscription"
  | "bundle"

export type ProductClass = {
  id: ProductClassId
  /** Persian family noun, e.g. «پوشاک» - never a fulfilment word. */
  name: string
  /** Shipping (physical) vs. download/licence (digital). */
  fulfilment: "physical" | "digital" | "both"
  /** Empty = the class has no variants. */
  optionGroups: OptionGroup[]
  description: string
}

/** Persian label per option type - used by chips, badges and the filter UI. */
export const OPTION_TYPE_LABELS: Record<OptionTypeId, string> = {
  color: "رنگ",
  size: "سایز",
  material: "جنس",
  storage: "حافظه",
  ram: "رم",
  capacity: "ظرفیت",
  license: "لایسنس",
  duration: "مدت",
  pack: "بسته‌بندی",
  flavor: "طعم",
}

/** How a variant's values are picked on the storefront and the admin product
    detail page - the control the customer actually interacts with. */
export type VariantControl = "color" | "select" | "checkbox"

export const VARIANT_CONTROL_LABELS: Record<VariantControl, string> = {
  color: "انتخاب رنگ",
  select: "انتخاب از فهرست",
  checkbox: "چک‌باکس کارتی",
}

export const CLASS_FULFILMENT_LABELS: Record<
  ProductClass["fulfilment"],
  string
> = {
  physical: "فیزیکی",
  digital: "دیجیتال",
  both: "فیزیکی + دیجیتال",
}

// ── shared option value pools ────────────────────────────────────────────────

/** Six swatches - apparel and accessories. */
const APPAREL_COLORS: OptionValue[] = [
  { id: "black", label: "مشکی", swatch: "#18181b" },
  { id: "white", label: "سفید", swatch: "#fafafa" },
  { id: "blue", label: "آبی", swatch: "#2563eb" },
  { id: "green", label: "سبز", swatch: "#16a34a" },
  { id: "red", label: "قرمز", swatch: "#dc2626" },
  { id: "sand", label: "شنی", swatch: "#d6bfa3" },
]

/** Four swatches - devices (mobiles, computers, bundles). */
const DEVICE_COLORS: OptionValue[] = [
  { id: "black", label: "مشکی", swatch: "#18181b" },
  { id: "silver", label: "نقره‌ای", swatch: "#cbd5e1" },
  { id: "graphite", label: "گرافیتی", swatch: "#4b5563" },
  { id: "blue", label: "آبی", swatch: "#2563eb" },
]

/** Three swatches - audio gear. */
const AUDIO_COLORS: OptionValue[] = [
  { id: "black", label: "مشکی", swatch: "#18181b" },
  { id: "white", label: "سفید", swatch: "#fafafa" },
  { id: "beige", label: "بژ", swatch: "#d8cbb6" },
]

const CLOTHING_SIZES: OptionValue[] = ["S", "M", "L", "XL", "XXL"].map(
  (size) => ({ id: size.toLowerCase(), label: size })
)

const STORAGE_VALUES: OptionValue[] = [
  { id: "64", label: "۶۴ گیگابایت" },
  { id: "128", label: "۱۲۸ گیگابایت" },
  { id: "256", label: "۲۵۶ گیگابایت" },
  { id: "512", label: "۵۱۲ گیگابایت" },
]

const MATERIAL_VALUES: OptionValue[] = [
  { id: "leather", label: "چرم" },
  { id: "fabric", label: "پارچه" },
  { id: "silicone", label: "سیلیکون" },
]

const LICENSE_VALUES: OptionValue[] = [
  { id: "standard", label: "استاندارد" },
  { id: "pro", label: "حرفه‌ای" },
  { id: "premium", label: "پریمیوم" },
  { id: "enterprise", label: "سازمانی" },
]

const DURATION_VALUES: OptionValue[] = [
  { id: "1m", label: "۱ ماهه" },
  { id: "3m", label: "۳ ماهه" },
  { id: "6m", label: "۶ ماهه" },
  { id: "1y", label: "۱ ساله" },
]

const PACK_VALUES: OptionValue[] = [
  { id: "1", label: "بسته ۱ عددی" },
  { id: "2", label: "بسته ۲ عددی" },
  { id: "5", label: "بسته ۵ عددی" },
]

const RAM_VALUES: OptionValue[] = [
  { id: "4", label: "۴ گیگابایت" },
  { id: "8", label: "۸ گیگابایت" },
  { id: "16", label: "۱۶ گیگابایت" },
  { id: "32", label: "۳۲ گیگابایت" },
]

/** The preset axes the class/variant create dialogs offer as checkbox cards -
    the mock `PRODUCT_CLASSES` above is built from exactly these pools. */
export const DEFAULT_OPTION_VALUES: Record<
  OptionTypeId,
  { type: OptionTypeId; label: string; values: OptionValue[] }
> = {
  color: { type: "color", label: "رنگ", values: APPAREL_COLORS },
  size: { type: "size", label: "سایز", values: CLOTHING_SIZES },
  material: { type: "material", label: "جنس", values: MATERIAL_VALUES },
  storage: { type: "storage", label: "حافظه", values: STORAGE_VALUES },
  ram: { type: "ram", label: "رم", values: RAM_VALUES },
  capacity: {
    type: "capacity",
    label: "ظرفیت",
    values: STORAGE_VALUES,
  },
  license: { type: "license", label: "لایسنس", values: LICENSE_VALUES },
  duration: { type: "duration", label: "مدت", values: DURATION_VALUES },
  pack: { type: "pack", label: "بسته‌بندی", values: PACK_VALUES },
  flavor: {
    type: "flavor",
    label: "طعم",
    values: [
      { id: "plain", label: "ساده" },
      { id: "mint", label: "نعنایی" },
      { id: "citrus", label: "مرکباتی" },
    ],
  },
}

// ── classes ──────────────────────────────────────────────────────────────────

export const PRODUCT_CLASSES: ProductClass[] = [
  {
    id: "clothing",
    name: "پوشاک",
    fulfilment: "physical",
    description:
      "کالای پوشیدنی که در رنگ‌ها و سایزهای مختلف عرضه می‌شود و هر ترکیب می‌تواند قیمت خودش را داشته باشد.",
    optionGroups: [
      { id: "color", type: "color", label: "رنگ", values: APPAREL_COLORS },
      { id: "size", type: "size", label: "سایز", values: CLOTHING_SIZES },
    ],
  },
  {
    id: "mobile",
    name: "موبایل",
    fulfilment: "physical",
    description: "گوشی موبایل و تبلت با تنوع رنگ و حافظه داخلی.",
    optionGroups: [
      { id: "color", type: "color", label: "رنگ", values: DEVICE_COLORS },
      {
        id: "storage",
        type: "storage",
        label: "حافظه",
        values: STORAGE_VALUES,
      },
    ],
  },
  {
    id: "computer",
    name: "کامپیوتر",
    fulfilment: "physical",
    description:
      "کامپیوتر، مانیتور و تجهیزات سخت‌افزاری با تنوع رنگ و حافظه داخلی.",
    optionGroups: [
      { id: "color", type: "color", label: "رنگ", values: DEVICE_COLORS },
      {
        id: "storage",
        type: "storage",
        label: "حافظه",
        values: STORAGE_VALUES,
      },
    ],
  },
  {
    id: "accessory",
    name: "لوازم جانبی",
    fulfilment: "physical",
    description: "لوازم جانبی دیجیتال با تنوع رنگ و جنس ساخت.",
    optionGroups: [
      { id: "color", type: "color", label: "رنگ", values: APPAREL_COLORS },
      {
        id: "material",
        type: "material",
        label: "جنس",
        values: MATERIAL_VALUES,
      },
    ],
  },
  {
    id: "audio",
    name: "صوتی و تصویری",
    fulfilment: "physical",
    description: "تجهیزات صوتی و تصویری با تنوع رنگ بدنه.",
    optionGroups: [
      { id: "color", type: "color", label: "رنگ", values: AUDIO_COLORS },
    ],
  },
  {
    id: "consumable",
    name: "لوازم مصرفی",
    fulfilment: "physical",
    description: "لوازم مصرفی ساده که فقط در بسته‌بندی متفاوت است.",
    optionGroups: [
      { id: "pack", type: "pack", label: "بسته‌بندی", values: PACK_VALUES },
    ],
  },
  {
    id: "software",
    name: "نرم‌افزار",
    fulfilment: "digital",
    description: "نرم‌افزار با تحویل دانلودی؛ سطح لایسنس تعیین‌کننده است.",
    optionGroups: [
      {
        id: "license",
        type: "license",
        label: "لایسنس",
        values: LICENSE_VALUES,
      },
    ],
  },
  {
    id: "subscription",
    name: "اشتراک",
    fulfilment: "digital",
    description:
      "اشتراک دیجیتال بدون ارسال فیزیکی؛ مدت اعتبار تعیین‌کننده است.",
    optionGroups: [
      {
        id: "duration",
        type: "duration",
        label: "مدت",
        values: DURATION_VALUES,
      },
    ],
  },
  {
    id: "bundle",
    name: "پکیج ترکیبی",
    fulfilment: "both",
    description:
      "هم نسخه فیزیکی ارسال می‌شود و هم لایسنس دیجیتال همراه آن فعال می‌شود.",
    optionGroups: [
      { id: "color", type: "color", label: "رنگ", values: DEVICE_COLORS },
      {
        id: "license",
        type: "license",
        label: "لایسنس",
        values: LICENSE_VALUES,
      },
    ],
  },
]

export const PRODUCT_CLASS_IDS: ProductClassId[] = PRODUCT_CLASSES.map(
  (productClass) => productClass.id
)

export function findProductClass(id: string): ProductClass | undefined {
  return PRODUCT_CLASSES.find((productClass) => productClass.id === id)
}

/** Persian class name, falling back to the raw id for unknown classes. */
export function productClassName(id: string): string {
  return findProductClass(id)?.name ?? id
}

/** Resolves one `groupId → valueId` entry of a variant to its option value. */
export function findOptionValue(
  optionGroup: OptionGroup,
  valueId: string
): OptionValue | undefined {
  return optionGroup.values.find((value) => value.id === valueId)
}
