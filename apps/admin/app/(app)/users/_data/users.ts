// Mock users for the users page - 1,000 rows generated with a seeded PRNG so
// every reload/table mount sees the same dataset (no hydration drift).

export type UserStatus = "active" | "inactive" | "blocked"

export type UserRole = "owner" | "support" | "viewer"

export type User = {
  id: string
  name: string
  phone: string
  email: string
  status: UserStatus
  role: UserRole
  orders: number
  totalSpent: number // Toman
  createdAt: Date
  hasPassword: boolean // usable (non-OIDC/OTP-only) password set
  twoFactorEnabled: boolean
  telegramLinked: boolean
  openTickets: number
}

export type Ticket = {
  id: string // encodes the owner: tkt-<userIndex>-<seq>
  title: string
  status: "open" | "pending"
  createdAt: Date
}

const TICKET_TITLES = [
  "مشکل در پرداخت سفارش",
  "سفارش تحویل داده نشده است",
  "درخواست مرجاعی کالا",
  "تخفیف روی قیمت اعمال نشده است",
  "تغییر شماره موبایل حساب",
  "کد تخفیف کار نمی‌کند",
  "مرجوعی سفارش تکراری",
  "مشکل در ورود به حساب",
  "به‌روزرسانی آدرس ارسال",
  "سوال درباره گارانتی محصول",
  "دوبار کسر مبلغ از کارت",
  "ارسال به آدرس اشتباه",
]

// Deterministic per-ticket RNG - same seq always yields the same ticket,
// regardless of which page or code path generated it.
function ticketRng(userIndex: number, seq: number) {
  return mulberry32(9901 + userIndex * 131 + seq * 17)
}

function buildTicket(id: string, userIndex: number, seq: number): Ticket {
  const rand = ticketRng(userIndex, seq)
  const title = TICKET_TITLES[Math.floor(rand() * TICKET_TITLES.length)]!
  const status: Ticket["status"] = rand() < 0.7 ? "open" : "pending"
  const createdAt = new Date(
    Date.now() - Math.floor(rand() * 30 + 1) * 24 * 60 * 60 * 1000
  )
  return { id, title, status, createdAt }
}

/** Synchronous page slice - deterministic like the fetch, without the
    simulated latency. Tab first-paints render from this so no skeleton
    stage exists; the async fetch below stays for hover cards. */
export function listUserTickets(
  index: number,
  openTickets: number,
  page: number,
  pageSize = 5
): { items: Ticket[]; hasMore: boolean } {
  const start = page * pageSize
  const count = Math.max(0, Math.min(openTickets - start, pageSize))
  const items: Ticket[] = []
  for (let i = 0; i < count; i++) {
    const seq = start + i
    items.push(buildTicket(`tkt-${index}-${seq}`, index, seq))
  }
  return { items, hasMore: start + count < openTickets }
}

export async function fetchUserTickets(
  userIndex: number,
  openTickets: number,
  page: number,
  pageSize = 5
): Promise<{ items: Ticket[]; hasMore: boolean }> {
  // Simulate network latency for the hover-card fetch.
  await new Promise((resolve) => setTimeout(resolve, 700))
  return listUserTickets(userIndex, openTickets, page, pageSize)
}

export function findUserById(id: string): User | undefined {
  return users.find((u) => u.id === id)
}

export function userIndex(id: string): number {
  return Number(id.replace("usr-", "")) - 1
}

export function findTicketById(id: string): Ticket | undefined {
  const [, rawUser, rawSeq] = id.split("-")
  const idx = Number(rawUser) - 1
  const user = users[idx]
  if (!user) return undefined
  const seq = Number(rawSeq)
  if (Number.isNaN(seq) || seq >= user.openTickets) return undefined
  return buildTicket(id, idx, seq)
}

export const statusLabels: Record<UserStatus, string> = {
  active: "فعال",
  inactive: "غیرفعال",
  blocked: "مسدود",
}

export const roleLabels: Record<UserRole, string> = {
  owner: "مدیر ارشد",
  support: "پشتیبانی",
  viewer: "ناظر",
}

export const statusDotClass: Record<UserStatus, string> = {
  active: "bg-emerald-500",
  inactive: "bg-muted-foreground/50",
  blocked: "bg-destructive",
}

export const roleDotClass: Record<UserRole, string> = {
  owner: "bg-rose-500",
  support: "bg-amber-500",
  viewer: "bg-blue-500",
}

// Highest permission reads strongest (filled primary); the rest stay muted.
export const roleBadgeVariant: Record<
  UserRole,
  "default" | "info" | "secondary"
> = {
  owner: "default",
  support: "info",
  viewer: "secondary",
}

// Custom per-role badge chips - each role keeps its own tint everywhere.
export const roleBadgeClass: Record<UserRole, string> = {
  owner: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  support: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  viewer: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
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

const FIRST_NAMES: [string, string, "m" | "f"][] = [
  ["علی", "ali", "m"],
  ["محمد", "mohammad", "m"],
  ["رضا", "reza", "m"],
  ["امیر", "amir", "m"],
  ["حسین", "hossein", "m"],
  ["مهدی", "mehdi", "m"],
  ["سارا", "sara", "f"],
  ["مریم", "maryam", "f"],
  ["زهرا", "zahra", "f"],
  ["فاطمه", "fateme", "f"],
  ["نگار", "negar", "f"],
  ["الهام", "elham", "f"],
  ["آرش", "arash", "m"],
  ["کیان", "kian", "m"],
  ["نیما", "nima", "m"],
  ["پریا", "paria", "f"],
  ["شیرین", "shirin", "f"],
  ["بابک", "babak", "m"],
]

const LAST_NAMES: [string, string][] = [
  ["احمدی", "ahmadi"],
  ["محمدی", "mohammadi"],
  ["حسینی", "hosseini"],
  ["کریمی", "karimi"],
  ["موسوی", "mousavi"],
  ["رضایی", "rezaei"],
  ["جعفری", "jafari"],
  ["نجفی", "nejafi"],
  ["صادقی", "sadeghi"],
  ["قاسمی", "ghasemi"],
  ["مرادی", "moradi"],
  ["حیدری", "heidari"],
  ["عباسی", "abbasi"],
  ["شریفی", "sharifi"],
  ["امینی", "amini"],
  ["توکلی", "tavakoli"],
  ["زمانی", "zamani"],
  ["نوری", "noori"],
]

const EMAIL_DOMAINS = ["gmail.com", "yahoo.com", "outlook.com", "example.com"]

export function generateUsers(count = 1000): User[] {
  const rand = mulberry32(20260909)
  const pick = <T>(arr: T[]) => arr[Math.floor(rand() * arr.length)]!

  const users: User[] = []
  for (let i = 0; i < count; i++) {
    const [first, firstEn] = pick(FIRST_NAMES)
    const [last, lastEn] = pick(LAST_NAMES)
    const statusRoll = rand()
    const roleRoll = rand()
    const createdAt = new Date(
      Date.UTC(2024, 0, 1) + rand() * (Date.now() - Date.UTC(2024, 0, 1))
    )

    users.push({
      id: `usr-${String(i + 1).padStart(4, "0")}`,
      name: `${first} ${last}`,
      phone: `09${String(Math.floor(rand() * 9_00000000) + 1_00000000)}${String(
        Math.floor(rand() * 10)
      )}`,
      email: `${firstEn}.${lastEn}${Math.floor(rand() * 900 + 100)}@${pick(
        EMAIL_DOMAINS
      )}`,
      status:
        statusRoll < 0.78
          ? "active"
          : statusRoll < 0.93
            ? "inactive"
            : "blocked",
      role: roleRoll < 0.04 ? "owner" : roleRoll < 0.2 ? "support" : "viewer",
      orders: Math.floor(rand() * 47),
      totalSpent: Math.floor(rand() * 48_000_000 + 120_000),
      createdAt,
      hasPassword: rand() < 0.85,
      twoFactorEnabled: rand() < 0.32,
      telegramLinked: rand() < 0.45,
      openTickets: rand() < 0.4 ? Math.floor(rand() * 12) + 1 : 0,
    })
  }
  return users
}

// Hand-written example users - recent signups pinned to the top of the
// dashboard's "کاربران اخیر" list.
const exampleUsers: User[] = [
  {
    id: "usr-9001",
    name: "محمدرضا کریمی",
    phone: "09121234567",
    email: "mohammadreza.karimi137@gmail.com",
    status: "active",
    role: "viewer",
    orders: 3,
    totalSpent: 4_850_000,
    createdAt: new Date(Date.now() - 2 * 3600_000),
    hasPassword: true,
    twoFactorEnabled: false,
    telegramLinked: true,
    openTickets: 1,
  },
  {
    id: "usr-9002",
    name: "نگار سلطانی",
    phone: "09331239876",
    email: "negar.soltani@outlook.com",
    status: "active",
    role: "support",
    orders: 1,
    totalSpent: 920_000,
    createdAt: new Date(Date.now() - 26 * 3600_000),
    hasPassword: false,
    twoFactorEnabled: true,
    telegramLinked: false,
    openTickets: 0,
  },
]

export const users = [...generateUsers(), ...exampleUsers]

// ── Sessions (deterministic mock per user) ───────────────────────────────

export type UserSession = {
  id: string
  device: string
  browser: string
  ip: string
  location: string
  lastActive: Date
  current: boolean
}

const SESSION_DEVICES = [
  "گوشی اندروید",
  "آیفون",
  "کروم دسکتاپ",
  "فایرفاکس دسکتاپ",
  "تبلت اندروید",
]

const SESSION_BROWSERS = ["کروم", "فایرفاکس", "سافاری", "اج"]

const SESSION_CITIES = ["تهران", "مشهد", "اصفهان", "شیراز", "تبریز", "کرج"]

/** Deterministic sessions for one user - first entry is always current. */
export function buildUserSessions(userIndexValue: number): UserSession[] {
  const rand = mulberry32(4100 + userIndexValue * 37)
  const pick = <T>(arr: T[]) => arr[Math.floor(rand() * arr.length)]!
  const count = 1 + Math.floor(rand() * 3)
  const now = Date.now()
  return Array.from({ length: count }, (_, seq) => ({
    id: `ses-${userIndexValue}-${seq}`,
    device: pick(SESSION_DEVICES),
    browser: pick(SESSION_BROWSERS),
    ip: `185.${Math.floor(rand() * 200 + 10)}.${Math.floor(rand() * 200 + 10)}.${Math.floor(rand() * 200 + 10)}`,
    location: pick(SESSION_CITIES),
    lastActive: new Date(
      now - Math.floor(rand() * (seq === 0 ? 5 : 1400) + 1) * 60_000
    ),
    current: seq === 0,
  }))
}

// ── Role permissions (mock matrix for the detail security tab) ──────────

export type PermissionEntry = { key: string; label: string }

export const PERMISSION_GROUPS: { group: string; items: PermissionEntry[] }[] =
  [
    {
      group: "کاربران",
      items: [
        { key: "user.view", label: "مشاهده کاربران" },
        { key: "user.manage", label: "مدیریت کاربران" },
      ],
    },
    {
      group: "سفارش‌ها",
      items: [
        { key: "order.view", label: "مشاهده سفارش‌ها" },
        { key: "order.manage", label: "مدیریت سفارش‌ها" },
      ],
    },
    {
      group: "محصولات",
      items: [
        { key: "product.view", label: "مشاهده محصولات" },
        { key: "product.manage", label: "مدیریت محصولات" },
      ],
    },
    {
      group: "مالی",
      items: [
        { key: "finance.view", label: "مشاهده مالی" },
        { key: "finance.manage", label: "مدیریت مالی" },
      ],
    },
    {
      group: "پشتیبانی",
      items: [
        { key: "ticket.view", label: "مشاهده تیکت‌ها" },
        { key: "ticket.manage", label: "پاسخ به تیکت‌ها" },
      ],
    },
    {
      group: "تنظیمات",
      items: [
        { key: "setting.view", label: "مشاهده تنظیمات" },
        { key: "setting.manage", label: "مدیریت تنظیمات" },
      ],
    },
  ]

/** Granted permission keys per role - swaps for the RBAC backend on
    production (see services/rbac.service.ts). */
export const ROLE_PERMISSION_KEYS: Record<UserRole, string[]> = {
  owner: PERMISSION_GROUPS.flatMap((g) => g.items.map((i) => i.key)),
  support: [
    "user.view",
    "order.view",
    "order.manage",
    "product.view",
    "ticket.view",
    "ticket.manage",
  ],
  viewer: ["user.view", "order.view", "product.view", "ticket.view"],
}

// ── Telegram identity (deterministic mock per user) ──────────────────────

export type TelegramInfo = {
  fullName: string
  username: string
  chatId: string
}

/** Handle derived from the stored email local-part; falls back to the
    user id when the account has no email. */
export function buildTelegramInfo(user: User): TelegramInfo {
  const idx = userIndex(user.id)
  const seed = Number.isNaN(idx) ? 0 : idx
  const rand = mulberry32(7200 + seed * 53)
  const handle = user.email
    .split("@")[0]!
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 24)
  return {
    fullName: user.name,
    username: `@${handle || `user${seed}`}`,
    chatId: String(100_000_000 + Math.floor(rand() * 899_999_999)),
  }
}

// ── Cart, refunds, coupons (deterministic mocks per user) ────────────────

export type CartItem = {
  id: string
  name: string
  variant: string
  price: number // Toman, unit
  qty: number
  image: string
}

const CART_PRODUCTS: [string, string][] = [
  ["هدفون بی‌سیم", "مشکی"],
  ["ماوس گیمینگ", "سفید"],
  ["کیبورد مکانیکی", "خاکستری"],
  ["اسپیکر بلوتوثی", "آبی"],
  ["پاوربانک", "سفید"],
  ["ساعت هوشمند", "مشکی"],
  ["کاور گوشی", "قرمز"],
  ["فلش مموری", "md"],
]

/** Current open cart - empty for roughly half the users. */
export function buildUserCart(userIndexValue: number): CartItem[] {
  const rand = mulberry32(9300 + userIndexValue * 91)
  const count = Math.floor(rand() * 4)
  return Array.from({ length: count }, (_, seq) => {
    const [name, variant] =
      CART_PRODUCTS[Math.floor(rand() * CART_PRODUCTS.length)]!
    return {
      id: `cart-${userIndexValue}-${seq}`,
      name,
      variant,
      price: Math.floor(rand() * 2_400_000 + 180_000),
      qty: Math.floor(rand() * 2) + 1,
      image: `https://picsum.photos/seed/velin-cart-${userIndexValue}-${seq}/64/64`,
    }
  })
}

export type Refund = {
  id: string
  orderId: string
  amount: number // Toman
  status: "done" | "pending"
  createdAt: Date
}

export function buildUserRefunds(
  userIndexValue: number,
  orderCount: number
): Refund[] {
  const rand = mulberry32(6100 + userIndexValue * 47)
  if (orderCount === 0 || rand() < 0.6) return []
  const count = 1 + Math.floor(rand() * 2)
  return Array.from({ length: count }, (_, seq) => ({
    id: `rfd-${userIndexValue}-${seq}`,
    orderId: `ord-${String(Math.floor(rand() * 600) + 1).padStart(4, "0")}`,
    amount: Math.floor(rand() * 3_000_000 + 200_000),
    status: rand() < 0.7 ? "done" : "pending",
    createdAt: new Date(
      Date.now() - Math.floor(rand() * 60 + 1) * 24 * 3600_000
    ),
  }))
}

export type CouponUse = {
  code: string
  title: string
  discount: number // Toman
  usedAt: Date
}

const COUPON_DEFS: [string, string][] = [
  ["WELCOME10", "خوش‌آمدگویی"],
  ["YALDA25", "یلدا"],
  ["NOROOZ", "نوروز"],
  ["CHARGE5", "شارژ کیف پول"],
]

/** Coupons this user has already redeemed. */
export function buildUserCoupons(userIndexValue: number): CouponUse[] {
  const rand = mulberry32(8400 + userIndexValue * 63)
  const count = Math.floor(rand() * 3)
  const defs = [...COUPON_DEFS].sort(() => rand() - 0.5).slice(0, count)
  return defs.map(([code, title]) => ({
    code,
    title,
    discount: Math.floor(rand() * 500_000 + 50_000),
    usedAt: new Date(Date.now() - Math.floor(rand() * 90 + 1) * 24 * 3600_000),
  }))
}
