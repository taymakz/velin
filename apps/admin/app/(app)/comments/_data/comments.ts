// Mock comments & questions for the نظرات و پرسش‌ها page - one unified list
// across blog posts and products, generated with a seeded PRNG so every
// reload sees the same dataset (no hydration drift). The target (blog /
// product) and kind (comment / question) are enums carried in the URL, so
// the same list page serves every combination.

import { findUserById, users, type User } from "../../users/_data/users"
import { findPostById, type Post } from "../../blogs/_data/posts"

/** What the comment/question is attached to. */
export const COMMENT_TARGETS = ["blog", "product"] as const
export type CommentTarget = (typeof COMMENT_TARGETS)[number]

/** comment = نظر، question = پرسش. */
export const COMMENT_KINDS = ["comment", "question"] as const
export type CommentKind = (typeof COMMENT_KINDS)[number]

export type CommentStatus = "pending" | "accepted" | "rejected"

export const commentTargetLabels: Record<CommentTarget, string> = {
  blog: "بلاگ",
  product: "محصول",
}

export const commentKindLabels: Record<CommentKind, string> = {
  comment: "نظر",
  question: "پرسش",
}

export const commentStatusLabels: Record<CommentStatus, string> = {
  pending: "در انتظار",
  accepted: "تأیید شده",
  rejected: "رد شده",
}

export const commentStatusDotClass: Record<CommentStatus, string> = {
  pending: "bg-amber-500",
  accepted: "bg-emerald-500",
  rejected: "bg-rose-500",
}

export const COMMENT_STATUSES: CommentStatus[] = [
  "pending",
  "accepted",
  "rejected",
]

export type ContentComment = {
  id: string
  target: CommentTarget
  /** post-N for blog, prod-N for product. */
  targetId: string
  kind: CommentKind
  status: CommentStatus
  authorId: string
  body: string
  /** 1–5, only on product comments. */
  rating: number | null
  /** نقاط قوت / ضعف - short phrases extracted from the review. */
  pros: string[]
  cons: string[]
  createdAt: Date
}

const PROS = [
  "کیفیت ساخت خوب",
  "قیمت مناسب",
  "باتری قوی",
  "ارسال سریع",
  "پشتیبانی پاسخ‌گو",
  "مثال‌های کاربردی",
  "رابط کاربری ساده",
  "بسته‌بندی حرفه‌ای",
  "عملکرد روان",
  "دقت بالا",
  "نصب آسان",
  "هماهنگی با دستگاه‌های مختلف",
  "تحویل زودتر از موعد",
  "ارزش خرید بالا",
]

const CONS = [
  "وزن زیاد",
  "گرم شدن زیر فشار",
  "بسته‌بندی ضعیف",
  "قیمت بالا",
  "مستندات ناکافی",
  "تأخیر در ارسال",
  "سیم کوتاه",
  "صدای نویز در حداکثر صدا",
  "نبود لوازم جانبی",
  "دسته‌بندی مبهم در سایت",
  "کیف نگهدارنده بی‌کیفیت",
  "مصرف بالای باتری",
]

/* ------------------------------- products -------------------------------- */
/* Standalone product mock - orders embed products per order, but comments
   need a product directory to resolve targetId against. */

export type Product = {
  id: string
  name: string
  image: string
  price: number // Toman
}

const PRODUCT_NAMES = [
  "هدفون بی‌سیم",
  "ماوس گیمینگ",
  "کیبورد مکانیکی",
  "اسپیکر بلوتوثی",
  "پاوربانک ۲۰۰۰۰",
  "ساعت هوشمند",
  "لامپ هوشمند",
  "فلش مموری ۱۲۸",
  "وب‌کم استودیویی",
  "میکروفون برداری",
  "مانیتور ۲۷ اینچ",
  "پایه نگهدارنده گوشی",
]

export const products: Product[] = PRODUCT_NAMES.map((name, i) => ({
  id: `prod-${i + 1}`,
  name,
  image: `https://picsum.photos/seed/velin-product-${i + 1}/64/64`,
  price: (2 + (i % 9)) * 500_000 + 90_000,
}))

export function findProductById(id: string): Product | undefined {
  return products.find((p) => p.id === id)
}

/* ------------------------------ resolution ------------------------------- */

export type CommentTargetInfo =
  { target: "blog"; post: Post } | { target: "product"; product: Product }

/** Null when the attached post/product no longer exists - the cell renders
    a muted placeholder in that case. */
export function getCommentTarget(
  comment: ContentComment
): CommentTargetInfo | null {
  if (comment.target === "blog") {
    const post = findPostById(comment.targetId)
    return post ? { target: "blog", post } : null
  }
  const product = findProductById(comment.targetId)
  return product ? { target: "product", product } : null
}

export function getCommentAuthor(comment: ContentComment): User {
  return findUserById(comment.authorId) ?? users[0]!
}

/* --------------------------------- data ---------------------------------- */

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

const COMMENT_BODIES = [
  "خیلی مفید بود، ممنون از تیم خوبتون.",
  "لطفاً درباره قسمت دوم هم توضیح بدید.",
  "برای من همین مشکل پیش اومد، راه حل چیه؟",
  "قیمت نسبت به کیفیت مناسبه، پیشنهاد می‌کنم.",
  "آیا این محصول گارانتی داره؟",
  "بعد از دو هفته استفاده، هنوز راضی‌ام.",
  "متن کمی گنگ بود، مثال بیشتری بزنید.",
  "ارسال سریع بود ولی بسته‌بندی آسیب دیده بود.",
  "آیا با نسخه قبلی هم سازگاره؟",
  "دقیقاً دنبال همین بودم، تشکر!",
  "پیشنهاد می‌کنم بخش نصب رو با ویدیو تکمیل کنید.",
  "رنگ محصول با تصویر سایت کمی متفاوت بود.",
  "کسی می‌دونه مصرف برقش چقدره؟",
  "بهترین خریدی بود که این ماه انجام دادم.",
  "لطفاً موجودی رو اعلام کنید، منتظریم.",
  "برای شروع کار عالیه ولی مستندات کم داره.",
]

const QUESTION_BODIES = [
  "این محصول مدل جدیدش کی میاد؟",
  "امکان مرجوعی تا چند روز هست؟",
  "با گوشی آیفون هم همگام میشه؟",
  "برای استفاده حرفه‌ای مناسبه یا فقط مبتدی؟",
  "هزینه ارسال به شهرستان چقدره؟",
  "آیا باتری جدا قابل خریداره؟",
  "دوره آموزشی پیش‌نیاز این مطلب کدومه؟",
  "تفاوتش با مدل پایین‌تر چی هست؟",
]

function buildComments(count = 96): ContentComment[] {
  const rand = mulberry32(20260914)
  const base = new Date("2026-09-12T09:30:00Z").getTime()
  const day = 24 * 60 * 60 * 1000
  const out: ContentComment[] = []
  for (let i = 0; i < count; i++) {
    const target: CommentTarget = rand() < 0.45 ? "blog" : "product"
    const kind: CommentKind =
      target === "blog"
        ? rand() < 0.8
          ? "comment"
          : "question"
        : rand() < 0.7
          ? "comment"
          : "question"
    const statusRoll = rand()
    const status: CommentStatus =
      statusRoll < 0.45
        ? "pending"
        : statusRoll < 0.85
          ? "accepted"
          : "rejected"
    const targetId =
      target === "blog"
        ? `post-${1 + Math.floor(rand() * 30)}` // 30 seeded posts
        : `prod-${1 + Math.floor(rand() * products.length)}`
    const picked = new Set<string>()
    out.push({
      id: `cmt-${i + 1}`,
      target,
      targetId,
      kind,
      status,
      authorId: users[Math.floor(rand() * users.length)]!.id,
      body: (kind === "question" ? QUESTION_BODIES : COMMENT_BODIES)[
        Math.floor(
          rand() *
            (kind === "question"
              ? QUESTION_BODIES.length
              : COMMENT_BODIES.length)
        )
      ]!,
      rating:
        target === "product" && kind === "comment"
          ? 1 + Math.floor(rand() * 5)
          : null,
      // Vary 0–3 pros / 0–2 cons so the chips wrap and the popover list shows
      // its real shape with multiple items.
      pros:
        kind === "comment" && rand() < 0.7
          ? Array.from({ length: 1 + Math.floor(rand() * 3) }, () => {
              const pool = PROS.filter((p) => !picked.has(p))
              const item = pool[Math.floor(rand() * pool.length)] ?? PROS[0]!
              picked.add(item)
              return item
            })
          : [],
      cons:
        kind === "comment" && rand() < 0.5
          ? Array.from({ length: 1 + Math.floor(rand() * 2) }, () => {
              const pool = CONS.filter((c) => !picked.has(c))
              const item = pool[Math.floor(rand() * pool.length)] ?? CONS[0]!
              picked.add(item)
              return item
            })
          : [],
      createdAt: new Date(base - rand() * 90 * day),
    })
  }
  return out
}

export const comments = buildComments()
