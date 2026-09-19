// Mock blog posts for the blog listing - 120 rows generated with a seeded
// PRNG so every reload/table mount sees the same dataset (no hydration
// drift). Authors link into the users mock via authorId.

import { findUserById, users, type User } from "../../users/_data/users"

export type PostStatus = "draft" | "scheduled" | "published" | "archived"

export type Post = {
  id: string
  slug: string
  title: string
  excerpt: string
  cover: string
  authorId: string
  category: string
  status: PostStatus
  views: number
  comments: number
  readingMinutes: number
  createdAt: Date
  publishedAt: Date | null
}

export const postStatusLabels: Record<PostStatus, string> = {
  draft: "پیش‌نویس",
  scheduled: "زمان‌بندی‌شده",
  published: "منتشر شده",
  archived: "بایگانی",
}

export const postStatusDotClass: Record<PostStatus, string> = {
  draft: "bg-zinc-400",
  scheduled: "bg-sky-500",
  published: "bg-emerald-500",
  archived: "bg-orange-500",
}

/** Pipeline order - archived leaves the pipeline. */
export const POST_STATUSES: PostStatus[] = [
  "draft",
  "scheduled",
  "published",
  "archived",
]

export const statusRank = (status: PostStatus): number =>
  POST_STATUSES.indexOf(status)

export const POST_CATEGORIES = [
  "آموزشی",
  "اخبار محصول",
  "طراحی رابط کاربری",
  "بازاریابی",
  "توسعه وب",
] as const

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

export function getPostAuthor(post: Post): User {
  return findUserById(post.authorId) ?? users[0]!
}

const TITLES = [
  "راهنمای کامل سئو برای فروشگاه‌های اینترنتی",
  "چگونه نرخ تبدیل فروشگاه خود را دوبرابر کنیم",
  "معرفی نسخه جدید پنل مدیریت",
  "ده اشتباه رایج در طراحی رابط کاربری",
  "بهینه‌سازی سرعت بارگذاری صفحات محصول",
  "تاریخچه طراحی متریال و تأثیر آن بر وب",
  "استراتژی‌های بازاریابی محتوایی در ۲۰۲۶",
  "چطور با ایمیل مارکتینگ مشتری وفادار بسازیم",
  "آشنایی با معماری مونورپو و ابزارهای آن",
  "رنگ‌ها در برندینگ: راهنمای انتخاب پالت",
  "مهاجرت از جاوااسکریپت به تایپ‌اسکریپت",
  "تحلیل رفتار کاربران با نقشه حرارتی",
  "طراحی واکنش‌گرا در دنیای موبایل‌محور",
  "پنج روش افزایش میانگین سبد خرید",
  "مستندسازی کد: چرا و چگونه",
  "معیارهای کلیدی ارزیابی پشتیبانی مشتریان",
  "به‌کارگیری هوش مصنوعی در خدمات مشتریان",
  "راهنمای شروع کار با گیت برای تیم‌ها",
  "چگونه بازخورد کاربران را اولویت‌بندی کنیم",
  "طراحی فرم‌هایی که کاربر رها نمی‌کند",
  "آینده تجارت الکترونیک در ایران",
  "اصول نوشتن محتوای خواندنی برای وب",
  "بهینه‌سازی تصاویر برای وب: راهنمای عملی",
  "مدیریت انبار برای فروشگاه‌های کوچک",
  "شبکه‌های اجتماعی و فروش آنلاین",
  "آشنایی با دسترس‌پذیری وب و استانداردهای WCAG",
  "چگونه لندینگ‌پیج اثربخش طراحی کنیم",
  "درس‌هایی از بازطراحی پنل کاربری",
  "معرفی کامپوننت‌های جدید کتابخانه رابط",
  "بهینه‌سازی درگاه‌های پرداخت برای نرخ موفقیت",
]

const EXCERPTS = [
  "در این نوشته گام‌به‌گام بررسی می‌کنیم که از کجا شروع کنید، به چه ابزارهایی نیاز دارید و از کدام اشتباهات پرهیز کنید.",
  "تجربه نشان داده تمرکز روی همین چند نکته ساده بیشترین تأثیر را بر نتایج نهایی دارد؛ با مثال‌های واقعی همراه شوید.",
  "فهرست بررسی کاربردی این نوشته به شما کمک می‌کند وضعیت فعلی‌تان را بسنجید و برنامه بهبود مشخصی بچینید.",
  "پیش از هر تغییری بهتر است معیارهای سنجش را مشخص کنید؛ در ادامه چارچوبی ساده برای همین کار پیشنهاد می‌دهیم.",
  "خلاصه‌ای از تجربه تیم ما در شش ماه گذشته، همراه با اعداد و نتایج قابل اندازه‌گیری.",
]

function buildPosts(count = 120): Post[] {
  const rand = mulberry32(20260913)
  // Fixed base so the dataset is identical on server and client.
  const base = new Date("2026-09-12T09:30:00Z").getTime()
  const day = 24 * 60 * 60 * 1000
  const out: Post[] = []
  for (let i = 0; i < count; i++) {
    const statusRoll = rand()
    const status: PostStatus =
      statusRoll < 0.6
        ? "published"
        : statusRoll < 0.78
          ? "draft"
          : statusRoll < 0.88
            ? "scheduled"
            : "archived"
    const createdAt = new Date(base - rand() * 365 * day)
    const publishedAt =
      status === "draft"
        ? null
        : status === "scheduled"
          ? new Date(base + (1 + rand() * 30) * day)
          : new Date(createdAt.getTime() + rand() * 3 * day)
    const views = status === "published" ? Math.floor(rand() ** 2 * 48000) : 0
    const title = TITLES[i % TITLES.length]!
    out.push({
      id: `post-${i + 1}`,
      slug: `blog/velin-${i + 1}`,
      title,
      excerpt: EXCERPTS[Math.floor(rand() * EXCERPTS.length)]!,
      cover: `https://picsum.photos/seed/velin-post-${i + 1}/640/360`,
      authorId: users[Math.floor(rand() * users.length)]!.id,
      category: POST_CATEGORIES[Math.floor(rand() * POST_CATEGORIES.length)]!,
      status,
      views,
      comments: views > 0 ? Math.floor((views * rand()) / 120) : 0,
      readingMinutes: 3 + Math.floor(rand() * 12),
      createdAt,
      publishedAt,
    })
  }
  return out
}

export const posts = buildPosts()

export function findPostById(id: string): Post | undefined {
  return posts.find((p) => p.id === id)
}
