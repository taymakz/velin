// Mock Telegram-style support chats. Deterministic per reload - swap for a
// real Telegram Bot API / business service in production.

export type ChatKind = "pv" | "group" | "channel"

export type ChatPriority = "high" | "medium" | "low"

export const chatPriorityLabels: Record<ChatPriority, string> = {
  high: "فوری",
  medium: "متوسط",
  low: "کم",
}

export const chatPriorityDotClass: Record<ChatPriority, string> = {
  high: "bg-destructive",
  medium: "bg-amber-500",
  low: "bg-sky-500",
}

export type ChatMessage = {
  id: string
  /** Sender display name - hidden for outgoing messages. */
  sender?: string
  text: string
  time: string
  outgoing: boolean
  /** Attached file names shown under the bubble text. */
  attachments?: string[]
}

/** Deterministic mock avatar (picsum, seed-stable like the media module). */
export const chatAvatarUrl = (seed: string) =>
  `https://picsum.photos/seed/velin-chat-${encodeURIComponent(seed)}/64/64`

export type Chat = {
  /** Telegram-style numeric chat id used in the URL, e.g. /tickets/-1003987634358 */
  id: string
  title: string
  kind: ChatKind
  /** Subtitle under the title in the conversation header. */
  subtitle: string
  muted: boolean
  unread: number
  priority: ChatPriority
  /** Support agent handling the ticket. `"me"` = the current admin;
   *  undefined = unassigned (lands in the «تخصیص‌نیافته» tab). */
  assignee?: "me" | (string & {})
  /** Closed tickets live only in the history tab. */
  closed?: boolean
  pinned?: boolean
  verified?: boolean
  lastMessage: string
  lastTime: string
  messages: ChatMessage[]
  /** Deterministic mock avatar image. */
  avatar: string
  /** Contact card for the info panel (people, not groups/channels). */
  contact?: {
    role: string
    email: string
    phone: string
    company: string
    location: string
  }
}

function buildMessages(
  seed: number,
  counterpart: string,
  extraSenders: string[] = []
): ChatMessage[] {
  const rand = (() => {
    let s = seed
    return () => {
      s |= 0
      s = (s + 0x6d2b79f5) | 0
      let t = Math.imul(s ^ (s >>> 15), 1 | s)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  })()
  const incoming = [
    "سلام، سفارش من دو روزه ارسال نشده. می‌شه بررسی کنید؟",
    "ممنون از پیگیری، منتظر پاسخ شما هستم.",
    "کد تخفیفی که ایمیل شده در سبد خرید خطا می‌دهد.",
    "امکان تغییر آدرس سفارش تا قبل از ارسال هست؟",
    "بله دقیقاً، همین سفارش. شناسه‌اش ord-1042 است.",
    "عکس محصول دریافتی با تصویر سایت تفاوت دارد.",
  ]
  const outgoing = [
    "سلام وقت بخیر در حال بررسی سفارش شما هستیم و به‌زودی اطلاع می‌دهیم.",
    "بررسی شد؛ بله تا قبل از تحویل به شرکت پست قابل تغییر است. آدرس جدید را بفرستید.",
    "کد تخفیف را بررسی کردیم و فعال شد. دوباره تلاش کنید و اگر خطا داد همین‌جا اطلاع دهید.",
    "ممنون از اطلاع‌رسانی. کارت هدیه جبرانی به حساب شما شارژ شد.",
  ]
  const senders = [counterpart, ...extraSenders]
  const count = 6 + Math.floor(rand() * 6)
  const messages: ChatMessage[] = []
  for (let i = 0; i < count; i++) {
    const out = rand() < 0.45
    messages.push({
      id: `msg-${seed}-${i}`,
      sender: out
        ? undefined
        : senders.length > 1 && rand() < 0.5
          ? senders[Math.floor(rand() * senders.length)]!
          : counterpart,
      text: out
        ? outgoing[Math.floor(rand() * outgoing.length)]!
        : incoming[Math.floor(rand() * incoming.length)]!,
      time: `${10 + Math.floor(rand() * 10)}:${String(Math.floor(rand() * 60)).padStart(2, "0")}`,
      outgoing: out,
    })
  }
  return messages
}

function buildChats(): Omit<Chat, "avatar">[] {
  const now = Date.now()
  const t = (minsAgo: number) => {
    const d = new Date(now - minsAgo * 60_000)
    const hh = d.getHours().toString().padStart(2, "0")
    const mm = d.getMinutes().toString().padStart(2, "0")
    return `${hh}:${mm}`
  }
  return [
    {
      id: "-1003987634358",
      priority: "high",
      assignee: "me",
      title: "سارا محمدی",
      kind: "pv",
      subtitle: "آنلاین",
      contact: {
        role: "بنیان‌گذار، درید برنر",
        email: "sara@driftburner.ir",
        phone: "+98 912 345 6789",
        company: "Drift Burner",
        location: "تهران، ایران",
      },
      muted: false,
      unread: 3,
      pinned: true,
      verified: true,
      lastMessage: "سلام، سفارش من دو روزه ارسال نشده…",
      lastTime: t(2),
      messages: buildMessages(11, "سارا محمدی"),
    },
    {
      id: "-1004829137465",
      priority: "high",
      assignee: "میلاد رحیمی",
      title: "تیم فنی",
      kind: "group",
      subtitle: "۱۲ عضو، ۵ آنلاین",
      muted: false,
      unread: 12,
      lastMessage: "Shayan: api key روی سرور استیج عوض شد",
      lastTime: t(9),
      messages: buildMessages(22, "شایان", ["بردیا", "نگار", "مهران"]),
    },
    {
      id: "-1009371846202",
      priority: "low",
      title: "اعلانات فروشگاه",
      kind: "channel",
      subtitle: "۸٬۴۱۲ عضو",
      muted: true,
      unread: 2,
      lastMessage: " جشنواره پایان فصل از فردا شروع می‌شود",
      lastTime: t(35),
      messages: buildMessages(33, "ولین"),
    },
    {
      id: "-1006240917533",
      priority: "medium",
      closed: true,
      title: "مهران رضایی",
      kind: "pv",
      subtitle: "آخرین بازدید دیروز",
      contact: {
        role: "مشتری عمده",
        email: "m.rezaei@example.com",
        phone: "+98 919 555 8844",
        company: "بازرگانی رضایی",
        location: "تبریز، ایران",
      },
      muted: false,
      unread: 0,
      lastMessage: " پرداخت تسویه انجام شد",
      lastTime: t(58),
      messages: buildMessages(44, "مهران رضایی"),
    },
    {
      id: "-1007712349821",
      priority: "high",
      assignee: "میلاد رحیمی",
      title: "گزارش‌های باگ",
      kind: "group",
      subtitle: "۲۵ عضو، ۳ آنلاین",
      muted: true,
      unread: 5,
      lastMessage: "نگار: باگ صفحه پرداخت ریپورت شد ",
      lastTime: t(75),
      messages: buildMessages(55, "نگار", ["پویا", "شایان"]),
    },
    {
      id: "-1005819203471",
      priority: "medium",
      assignee: "me",
      title: "نگار سلطانی",
      kind: "pv",
      subtitle: "آنلاین",
      contact: {
        role: "مدیر فروش",
        email: "n.soltani@example.com",
        phone: "+98 935 111 2233",
        company: "فروشگاه نور",
        location: "اصفهان، ایران",
      },
      muted: false,
      unread: 1,
      lastMessage: "درخواست مرجوعی مشتری را تأیید کردم",
      lastTime: t(120),
      messages: buildMessages(66, "نگار سلطانی"),
    },
    {
      id: "-1008334729104",
      priority: "low",
      title: "انبار و ارسال",
      kind: "group",
      subtitle: "۹ عضو",
      muted: true,
      unread: 0,
      lastMessage: "محمدرضا: مرسوله‌های تبریز تحویل پست شد",
      lastTime: t(180),
      messages: buildMessages(77, "محمدرضا", ["رضا"]),
    },
    {
      id: "-1007120946385",
      priority: "low",
      closed: true,
      title: "آرشیو شده",
      kind: "pv",
      subtitle: "آرشیو",
      muted: true,
      unread: 0,
      lastMessage: "این گفتگو بایگانی شده است",
      lastTime: "شنبه",
      messages: buildMessages(88, "کاربر قدیمی"),
    },
  ]
}

export const chats: Chat[] = buildChats().map((c) => ({
  ...c,
  avatar: chatAvatarUrl(c.id),
}))

export function getChat(id: string): Chat | undefined {
  return chats.find((c) => c.id === id)
}

/** Reasons offered when closing a ticket. */
export const TICKET_CLOSE_REASONS = [
  {
    value: "completed",
    label: "بستن به عنوان تکمیل‌شده",
    desc: "مشکل کاربر حل شد",
  },
  {
    value: "no-response",
    label: "بستن به عنوان بی‌پاسخ",
    desc: "کاربر پاسخ نداد",
  },
  {
    value: "irrelevant",
    label: "بستن به عنوان نامرتبط",
    desc: "با موضوع پشتیبانی بی‌ارتباط بود",
  },
  {
    value: "spam",
    label: "بستن به عنوان هرزنامه",
    desc: "پیام‌های تبلیغاتی یا مزاحم",
  },
] as const

export type TicketCloseReason = (typeof TICKET_CLOSE_REASONS)[number]["value"]

export const ticketCloseReasonLabels: Record<TicketCloseReason, string> =
  Object.fromEntries(
    TICKET_CLOSE_REASONS.map((r) => [r.value, r.label])
  ) as Record<TicketCloseReason, string>

/** Pre-written reply templates for the composer picker. */
export const MESSAGE_TEMPLATES = [
  {
    name: "خوش‌آمدگویی",
    text: "سلام و وقت بخیر، به پشتیبانی ولین خوش آمدید. چطور می‌توانم کمکتان کنم؟",
  },
  {
    name: "پیگیری سفارش",
    text: "سفارش شما را بررسی کردم. هم‌اکنون در مرحله بسته‌بندی است و تا ۲۴ ساعت آینده به شرکت پست تحویل داده می‌شود.",
  },
  {
    name: "راهنمای مرجوعی",
    text: "برای ثبت مرجوعی، از صفحه سفارش گزینه «درخواست مرجوعی» را انتخاب کنید. پس از تأیید، مبلغ حداکثر تا ۷۲ ساعت به حساب شما بازمی‌گردد.",
  },
  {
    name: "پیگیری عدم واریز",
    text: "مسئله مالی شما به تیم حسابداری ارجاع شد و در اولین فرصت پیگیری می‌شود. نتیجه از همین گفتگو اطلاع داده می‌شود.",
  },
  {
    name: "پایان گفتگو",
    text: "خوشحالیم که مشکل حل شد. اگر مطلب دیگری بود در همین گفتگو پیام دهید. موفق باشید.",
  },
  {
    name: "تأخیر در ارسال",
    text: "از تأخیر پیش‌آمده عذرخواهی می‌کنیم. سفارش شما به دلیل حجم بالای سفارش‌ها با چند روز تأخیر ارسال می‌شود و کد تخفیف جبرانی برای خرید بعدی برایتان ارسال شد.",
  },
  {
    name: "درخواست اطلاعات بیشتر",
    text: "برای پیگیری دقیق‌تر، لطفاً شماره سفارش و یک توضیح کوتاه از مشکل را برایمان ارسال کنید تا سریع‌تر بررسی شود.",
  },
  {
    name: "اطلاع‌رسانی اشکال فنی",
    text: "مشکل گزارش‌شده به تیم فنی منتقل شد. پس از رفع اشکال نتیجه را از همین گفتگو به شما اطلاع می‌دهیم.",
  },
  {
    name: "راهنمای تغییر آدرس",
    text: "تا پیش از تحویل بسته به مأمور پست، امکان تغییر آدرس وجود دارد. آدرس جدید را همراه کد پستی برایمان بفرستید.",
  },
  {
    name: "پیگیری بازگشت وجه",
    text: "وجه مرجوعی شما تأیید شده و به حساب بانکی اعلام‌شده واریز گردید. معمولاً ۲۴ تا ۷۲ ساعت طول می‌کشد تا در حساب شما نمایان شود.",
  },
]

/** FAQ answers insertable from the composer picker. */
export const FAQ_ITEMS = [
  {
    q: "هزینه و زمان ارسال چقدر است؟",
    a: "ارسال به تهران ۲ تا ۳ روز کاری و به شهرستان‌ها ۳ تا ۵ روز کاری زمان می‌برد. هزینه ارسال در صفحه سبد خرید محاسبه می‌شود.",
  },
  {
    q: "چطور سفارشم را مرجوع کنم؟",
    a: "تا ۷ روز پس از تحویل می‌توانید از صفحه سفارش درخواست مرجوعی ثبت کنید. کالا باید در بسته‌بندی اولیه و بدون استفاده باشد.",
  },
  {
    q: "پرداخت در محل دارید؟",
    a: "بله، برای شهرهای منتخب گزینه پرداخت در محل در سبد خرید فعال می‌شود.",
  },
  {
    q: "کد تخفیف کار نمی‌کند",
    a: "کد تخفیف را با حروف بزرگ و بدون فاصله وارد کنید. اگر باز هم خطا داد، کد منقضی شده یا برای محصولات حراج قابل استفاده نیست.",
  },
  {
    q: "فاکتور رسمی چطور دریافت می‌شود؟",
    a: "پس از ثبت سفارش، از بخش «سفارش‌های من» گزینه درخواست فاکتور رسمی را انتخاب کنید و اطلاعات حقوقی را وارد نمایید.",
  },
  {
    q: "امکان تغییر یا لغو سفارش هست؟",
    a: "تا زمانی که سفارش به مرحله بسته‌بندی نرسیده، از صفحه جزئیات سفارش قابل لغو است. پس از ارسال، فقط مرجوعی امکان‌پذیر است.",
  },
  {
    q: "محصول اورجینال است؟",
    a: "تمام محصولات فروشگاه دارای ضمانت اصالت هستند و در صورت اثبات غیراصل بودن، وجه به‌طور کامل بازگردانده می‌شود.",
  },
  {
    q: "روش‌های پرداخت چیست؟",
    a: "پرداخت آنلاین با کارت‌های بانکی، کیف پول ولین و کارت‌به‌کارت (برای سفارش‌های سازمانی) پشتیبانی می‌شود.",
  },
  {
    q: "حسابم قفل شده، چه کنم؟",
    a: "پس از پنج تلاش ناموفق، حساب به‌صورت موقت قفل می‌شود. ۳۰ دقیقه صبر کنید یا از گزینه «فراموشی رمز عبور» رمز جدید بسازید.",
  },
  {
    q: "اعتبار کیف پول کی شارژ می‌شود؟",
    a: "مبلغ مرجوعی یا کارت هدیه بلافاصله پس از تأیید به کیف پول شما اضافه می‌شود و در پرداخت بعدی قابل استفاده است.",
  },
  {
    q: "ارسال بین‌المللی دارید؟",
    a: "فعلاً ارسال تنها به داخل ایران انجام می‌شود، اما برای سفارش‌های سازمانی خاص با پشتیبانی تماس بگیرید.",
  },
  {
    q: "چطور از پنل، بازخورد بدهم؟",
    a: "در پایین داشبورد مدیریت گزینه «ثبت بازخورد» وجود دارد؛ تیم محصول همه بازخوردها را بررسی می‌کند.",
  },
]
