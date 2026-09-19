// Mock feedbacks - contact-us form submissions. Deterministic like the
// other mock modules. Swap for a feedbacks service in production.

const DAY = 24 * 3600_000

export type FeedbackCategory =
  "suggestion" | "complaint" | "question" | "thanks" | "bug"

export type FeedbackStatus = "new" | "read" | "replied" | "archived"

export type Feedback = {
  id: string
  name: string
  email: string
  phone: string
  subject: string
  message: string
  category: FeedbackCategory
  status: FeedbackStatus
  createdAt: Date
}

export const feedbackCategoryLabels: Record<FeedbackCategory, string> = {
  suggestion: "پیشنهاد",
  complaint: "شکایت",
  question: "سؤال",
  thanks: "تشکر",
  bug: "گزارش اشکال",
}

export const feedbackCategoryBadgeClass: Record<FeedbackCategory, string> = {
  suggestion: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  complaint: "bg-destructive/10 text-destructive",
  question: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  thanks: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  bug: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
}

export const feedbackStatusLabels: Record<FeedbackStatus, string> = {
  new: "جدید",
  read: "خوانده‌شده",
  replied: "پاسخ داده شد",
  archived: "بایگانی",
}

export const feedbackStatusBadgeClass: Record<FeedbackStatus, string> = {
  new: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  read: "bg-muted text-muted-foreground",
  replied: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  archived: "bg-muted text-muted-foreground/70",
}

export const feedbackStatusDotClass: Record<FeedbackStatus, string> = {
  new: "bg-blue-500",
  read: "bg-muted-foreground/50",
  replied: "bg-emerald-500",
  archived: "bg-muted-foreground/30",
}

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

const NAMES = [
  "سارا محمدی",
  "امیرحسین رضایی",
  "فاطمه احمدی",
  "علی نادری",
  "مریم کاظمی",
  "حسین قاسمی",
  "نرگس ابراهیمی",
  "رضا صادقی",
  "الناز موسوی",
  "پیمان ترابی",
  "شیوا داوودی",
  "مهدی رحیمی",
  "آیدا شریفی",
  "بهنام امینی",
  "لیلا توکلی",
  "کامران زمانی",
]

const SUBJECTS: Record<FeedbackCategory, string[]> = {
  suggestion: [
    "پیشنهاد اضافه شدن پرداخت ریالی",
    "پیشنهاد: دسته‌بندی محصولات در اپلیکیشن",
    "امکان مقایسه محصولات",
  ],
  complaint: [
    "تأخیر در ارسال سفارش",
    "برخورد نامناسب پشتیبانی",
    "مرجوعی پرداخت نشده",
  ],
  question: [
    "روش‌های پرداخت برای شهرستان",
    "زمان ارسال کالا به تهران",
    "نحوه استفاده از کد تخفیف",
  ],
  thanks: ["تشکر از سرعت ارسال", "تجربه خرید عالی", "تشکر از تیم پشتیبانی"],
  bug: [
    "خطا در صفحه پرداخت",
    "مشکل در ورود به حساب",
    "تصاویر محصول لود نمی‌شوند",
  ],
}

const MESSAGES: Record<FeedbackCategory, string[]> = {
  suggestion: [
    "سلام، پیشنهاد می‌کنم گزینه پرداخت در محل برای سفارش‌های بالای یک میلیون تومان هم فعال شود. خیلی از مشتری‌ها به این شکل راحت‌تر خرید می‌کنند.",
    "اگر امکان فیلتر کردن محصولات بر اساس رنگ و سایز در صفحه دسته‌بندی فراهم شود جستجو خیلی سریع‌تر می‌شود. ممنون از سایت خوبتان.",
  ],
  complaint: [
    "سفارش من ده روز پیش ثبت شده و هنوز ارسال نشده است. هر بار به پشتیبانی زنگ می‌زنم وعده می‌دهند ولی اتفاقی نمی‌افتد. لطفاً رسیدگی کنید.",
    "پاسخ تیکتی که سه روز پیش ثبت کردم هنوز داده نشده. این در حالی است که بنر سایت می‌گوید پاسخ‌گویی کمتر از ۲۴ ساعت است.",
  ],
  question: [
    "سلام، برای ارسال به شهرستان چه روش‌های پرداختی فعال است؟ آیا پرداخت در محل برای تبریز هم دارید؟",
    "کد تخفیف تختهیاز در سبد خرید خطا می‌دهد. باید کد را با حروف بزرگ وارد کنم؟",
  ],
  thanks: [
    "فقط می‌خواستم بگویم که سفارش من یک روزه رسید و بسته‌بندی واقعاً حرفه‌ای بود. دستتان درد نکند.",
    "از تیم پشتیبانی تشکر می‌کنم، مشکل حساب من خیلی سریع حل شد و پیگیری‌شون عالی بود.",
  ],
  bug: [
    "در مرحله پرداخت، بعد از زدن دکمه پرداخت صفحه سفید می‌شود و خطای ۵۰۰ می‌آید. با مرورگر کروم و روی دو دستگاه مختلف تست کردم.",
    "بعد از تغییر رمز عبور، دیگر با تلگرام نمی‌توانم وارد شوم و دکمه اتصال دوباره کار نمی‌کند.",
  ],
}

function generateFeedbacks(count = 47): Feedback[] {
  const rand = mulberry32(88112003)
  const pick = <T>(arr: T[]): T => arr[Math.floor(rand() * arr.length)]!
  const categories = Object.keys(feedbackCategoryLabels) as FeedbackCategory[]
  const statuses: FeedbackStatus[] = [
    "new",
    "read",
    "read",
    "replied",
    "replied",
    "archived",
  ]

  const list: Feedback[] = []
  for (let i = 0; i < count; i++) {
    const name = pick(NAMES)
    const slug = pick(["sara", "amir", "fateme", "ali", "maryam", "hossein"])
    const category = pick(categories)
    list.push({
      id: `fdb-${String(i + 1).padStart(4, "0")}`,
      name,
      email: `${slug}.${Math.floor(rand() * 900 + 100)}@${pick(["gmail.com", "yahoo.com", "outlook.com"])}`,
      phone: `09${String(Math.floor(rand() * 9_00000000) + 1_00000000)}${String(Math.floor(rand() * 10))}`,
      subject: pick(SUBJECTS[category]),
      message: pick(MESSAGES[category]),
      category,
      status: pick(statuses),
      createdAt: new Date(Date.now() - rand() * 60 * DAY),
    })
  }
  // Three hand-written examples so the list always reads well on first load.
  list.unshift(
    {
      id: "fdb-9001",
      name: "محمدرضا کریمی",
      email: "mohammadreza.karimi137@gmail.com",
      phone: "09121234567",
      subject: "پیشنهاد: جدول زمانی مراحل سفارش",
      message:
        "سلام، اگر در صفحه پیگیری سفارش یک جدول زمانی از مراحل (ثبت، بسته‌بندی، ارسال، تحویل) با زمان تقریبی هر مرحله نمایش داده شود، دیگر نیازی به تماس با پشتیبانی نیست. پیشنهاد می‌کنم در اپلیکیشن هم اضافه شود.",
      category: "suggestion",
      status: "new",
      createdAt: new Date(Date.now() - 5 * 3600_000),
    },
    {
      id: "fdb-9002",
      name: "نگار سلطانی",
      email: "negar.soltani@outlook.com",
      phone: "09331239876",
      subject: "تشکر از پشتیبانی",
      message:
        "دیروز به‌خاطر اشتباه آدرس تماس گرفتم و خانم داوودی خیلی صبورانه پیگیری کردند و سفارش همان روز اصلاح شد. واقعاً ممنونم.",
      category: "thanks",
      status: "replied",
      createdAt: new Date(Date.now() - 30 * 3600_000),
    }
  )
  return list
}

export const feedbacks = generateFeedbacks()
