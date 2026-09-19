// Mock status data for the health page - replace with a real /api feed once
// the backend exposes component uptime and incidents.

export type IncidentState =
  "investigating" | "identified" | "monitoring" | "resolved"
export type IncidentSeverity = "minor" | "major" | "critical"

export interface StatusUpdate {
  state: IncidentState
  at: string
  text: string
}

export interface Incident {
  title: string
  affected: string[]
  severity: IncidentSeverity
  state: "ongoing" | "resolved"
  duration: string
  updates: StatusUpdate[]
}

export interface ServiceComponent {
  name: string
  uptime: string
  status: "operational" | "degraded"
}

export const COMPONENTS: ServiceComponent[] = [
  { name: "رابط برنامه‌نویسی (API)", uptime: "99.984%", status: "operational" },
  { name: "پیشخوان", uptime: "99.972%", status: "operational" },
  { name: "وب‌هوک‌ها", uptime: "99.812%", status: "degraded" },
  { name: "ارسال ایمیل", uptime: "99.999%", status: "operational" },
]

export const INCIDENTS: Incident[] = [
  {
    title: "تأخیر در ارسال وب‌هوک‌ها در ناحیه اروپا",
    affected: ["وب‌هوک‌ها"],
    severity: "minor",
    state: "ongoing",
    duration: "42 دقیقه در جریان",
    updates: [
      {
        state: "monitoring",
        at: "14:54 به وقت UTC",
        text: "صف عقب‌افتاده تخلیه شد. تأخیر انتهایی تا 30 دقیقه آینده تحت نظر است.",
      },
      {
        state: "identified",
        at: "14:31 به وقت UTC",
        text: "علت ریشه‌ای اشباع مخزن ورکر در ناحیه fra1 است. در حال افزایش ظرفیت.",
      },
      {
        state: "investigating",
        at: "14:12 به وقت UTC",
        text: "مشتریان اروپا ممکن است تا 4 دقیقه تأخیر در دریافت وب‌هوک تجربه کنند.",
      },
    ],
  },
  {
    title: "خطای کوتاه 502 در /v3/auth",
    affected: ["رابط برنامه‌نویسی (API)"],
    severity: "minor",
    state: "resolved",
    duration: "مدت 16 دقیقه",
    updates: [
      {
        state: "resolved",
        at: "5 اردیبهشت · 09:18",
        text: "همه مسیرها به وضعیت عادی برگشتند. گزارش پس از حادثه به‌زودی منتشر می‌شود.",
      },
      {
        state: "investigating",
        at: "5 اردیبهشت · 09:02",
        text: "برخی درخواست‌های /v3/auth حدود 3 دقیقه خطای 502 برگرداندند.",
      },
    ],
  },
]

export const SEVERITY_LABELS: Record<IncidentSeverity, string> = {
  minor: "جزئی",
  major: "شدید",
  critical: "بحرانی",
}

export const STATE_LABELS: Record<IncidentState, string> = {
  investigating: "در حال بررسی",
  identified: "شناسایی شد",
  monitoring: "تحت نظر",
  resolved: "رفع شد",
}

export const SEVERITY_TONE: Record<IncidentSeverity, string> = {
  minor: "bg-amber-500/15 text-amber-700 dark:text-amber-400 ring-amber-500/20",
  major: "bg-rose-500/15 text-rose-700 dark:text-rose-400 ring-rose-500/20",
  critical: "bg-rose-500/15 text-rose-700 dark:text-rose-400 ring-rose-500/20",
}

export const STATE_DOT: Record<IncidentState, string> = {
  investigating: "bg-rose-500",
  identified: "bg-amber-500",
  monitoring: "bg-sky-500",
  resolved: "bg-emerald-500",
}
