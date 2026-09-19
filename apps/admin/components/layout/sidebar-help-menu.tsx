"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowUpLeft, Keyboard, Mail, Settings, X } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  Drawer,
  DrawerHeader,
  DrawerPanel,
  DrawerPopup,
  DrawerTitle,
} from "@workspace/ui/components/drawer"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { Input } from "@workspace/ui/components/input"
import { Kbd } from "@workspace/ui/components/kbd"
import {
  ResponsiveDialog,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { Textarea } from "@workspace/ui/components/textarea"
import { toastManager } from "@workspace/ui/components/toast"

export type Release = {
  version: string
  slug: string
  title: string
  date: string
  /** One-line card summary. */
  summary: string
  /** Picsum placeholder hero (plain img, per the repo's remote-image rule). */
  image: string
  intro: string[]
  changes: string[]
}

/** Example changelog - replace with release notes from your backend. */
// Non-component export in a component file is the established pattern here;
// Fast Refresh tradeoff accepted (pure data, no hook state in this file).
// eslint-disable-next-line react-doctor/only-export-components
export const RELEASES: Release[] = [
  {
    version: "۲٫۴٫۰",
    slug: "help-menu-activity",
    title: "منوی راهنما و تاریخچه فعالیت",
    date: "۲۷ شهریور",
    summary: "منوی راهنما، تاریخچه فعالیت و کشوی میانبرها به پوسته اضافه شد.",
    image: "https://picsum.photos/seed/velin-help-menu/960/540",
    intro: [
      "دکمه‌ی راهنما با منوی تازه‌ها، تماس و میانبرها به پاورقی سایدبار آمد و تاریخچه‌ی فعالیت‌های اخیر شما در پاورقی پوسته نمایش داده می‌شود.",
      "منو قابل جست‌وجوست و هر مورد، سطح نمایشی خودش را باز می‌کند: گفت‌وگوی ساده، گفت‌وگوی واکنش‌گرا یا کشوی کناری.",
    ],
    changes: [
      "دکمه‌ی راهنما با منوی تازه‌ها، تماس و میانبرها در پاورقی سایدبار",
      "تاریخچه‌ی فعالیت‌های اخیر شما در پاورقی پوسته",
      "کشوی میانبرهای صفحه‌کلید",
      "زمان نسبی فارسی برای هر رویداد",
      "گفت‌وگوی گزارش کامل تغییرات به شکل خط زمانی",
      "نشان رنگی نتیجه برای هر رویداد در کنار عنوان اقدام",
      "حالت‌های بارگذاری، خطا و خالی برای فهرست فعالیت",
      "بستن خودکار منو با انتخاب هر مورد بدون پرش فوکوس",
      "سازگاری کامل منو و گفت‌وگوها با چیدمان راست‌به‌چپ",
      "بارگذاری تنبل فهرست فقط هنگام باز شدن منو",
    ],
  },
  {
    version: "۲٫۳٫۰",
    slug: "variant-edit",
    title: "ویرایش تنوع‌ها",
    date: "۲۰ شهریور",
    image: "https://picsum.photos/seed/velin-variant-edit/960/540",
    summary: "تنوع‌ها از منوی ردیف ویرایش می‌شوند؛ حالت ساخت قفل است.",
    intro: [
      "تنوع‌ها حالا از منوی اقدام‌های ردیف ویرایش می‌شوند؛ حالت ساخت در ویرایش قفل است تا ساختار کلاس‌ها به‌هم نریزد.",
      "اعتبارسنجی نام و اسلاگ، ردیف جاری را استثنا می‌کند و ویرایش سطرهای پیش‌فرض به‌صورت وصله‌ی محلی ذخیره می‌شود.",
    ],
    changes: [
      "ویرایش تنوع از منوی اقدام‌های ردیف",
      "حالت ساخت در ویرایش قفل است؛ نام، اسلاگ و اعضا قابل تغییرند",
      "اعتبارسنجی یکتایی نام و اسلاگ با استثنای ردیف جاری",
      "ذخیره‌ی ویرایش سطرهای پیش‌فرض به‌صورت وصله‌ی محلی",
      "پیش‌انتخاب حالت و اعضای ترکیب هنگام باز شدن ویرایش",
      "جلوگیری از انتخاب خود تنوع در اعضای ترکیب",
      "عنوان و دکمه‌ی اختصاصی حالت ویرایش در گفت‌وگو",
      "اعلان موفقیت جداگانه برای ساخت و ذخیره",
      "به‌روزرسانی آنی جدول و کلاس‌های وابسته پس از ذخیره",
    ],
  },
  {
    version: "۲٫۲٫۰",
    slug: "template-promo-banner",
    title: "بنر پیشنهاد قالب",
    date: "۱۳ شهریور",
    summary: "بنر تخفیف قالب با قیمت خط‌خورده و دکمه خرید.",
    image: "https://picsum.photos/seed/velin-promo-banner/960/540",
    intro: [
      "بنر تخفیف قالب مدیریتی در پاورقی سایدبار نمایش داده می‌شود؛ قیمت خط‌خورده، نشان درصد تخفیف و دکمه‌ی مشاوره و خرید.",
      "پیوند تلگرام در برگه‌ی تازه باز می‌شود و بنر در کشوی موبایل هم نمایش داده می‌شود.",
    ],
    changes: [
      "بنر تخفیف قالب مدیریتی در پاورقی سایدبار",
      "قیمت خط‌خورده و دکمه‌ی مشاوره و خرید",
      "نشان درصد تخفیف در کنار عنوان",
      "باز شدن پیوند تلگرام در برگه‌ی تازه",
      "چیدمان عمودی عنوان، قیمت و دکمه‌ی اقدام",
      "رعایت قانون آیکن تومان به‌جای متن واحد پول",
      "سازگاری بنر با تم روشن و تیره بدون رنگ ثابت",
      "نمایش بنر در کشوی موبایل هم‌زمان با دسکتاپ",
    ],
  },
  {
    version: "۲٫۱٫۰",
    slug: "mobile-drawer-width",
    title: "کشوی موبایل هم‌عرض دسکتاپ",
    date: "۶ شهریور",
    summary: "کشوی موبایل هم‌عرض دسکتاپ با گوشه گرد.",
    image: "https://picsum.photos/seed/velin-mobile-drawer/960/540",
    intro: [
      "کشوی موبایل حالا دقیقاً هم‌عرض پنل دسکتاپ است؛ نه پهن‌تر، نه باریک‌تر - با سقف نمای صفحه و گوشه‌ی گرد.",
      "کلاس مخصوص موبایل، نمای دسکتاپ و حالت‌های فروریزش را دست‌نخورده باقی می‌گذارد.",
    ],
    changes: [
      "عرض کشوی موبایل برابر پنل دسکتاپ با سقف نمای صفحه",
      "گوشه‌ی داخلی گرد مثل کارت دسکتاپ",
      "کلاس مخصوص موبایل بدون دست‌کاری نمای دسکتاپ",
      "حفظ فاصله‌ی امن در گوشی‌های باریک",
      "حفظ فاصله‌ی امن از لبه‌ی صفحه در گوشی‌های باریک",
      "هم‌ترازی گوشه‌ها با کارت‌های محتوای پوسته",
      "بدون تغییر در رفتار دسکتاپ و حالت‌های فروریزش",
    ],
  },
  {
    version: "۲٫۰٫۰",
    slug: "sidebar-lock-motion",
    title: "قفل سایدبار و حرکت یکپارچه",
    date: "۳۰ مرداد",
    summary: "قفل سایدبار در پروفایل و حرکت یکپارچه.",
    image: "https://picsum.photos/seed/velin-sidebar-lock/960/540",
    intro: [
      "بخش پروفایل سایدبار را باز نگه می‌دارد و همه‌ی حرکت‌های سایدبار با یک سرعت و منحنی یکسان اجرا می‌شوند.",
      "تشخیص موبایل تا ۱۰۲۴ پیکسل بالا رفت تا هیچ بازه‌ای بدون سایدبار نماند.",
    ],
    changes: [
      "قفل سایدبار در بخش پروفایل",
      "سرعت و نرمی یکسان برای همه‌ی حرکت‌های سایدبار",
      "پوسته‌ی کارت برای گذار نرم بین پیش‌نمایش و اتصال",
      "تشخیص نقطه‌ی شکست موبایل تا ۱۰۲۴ پیکسل",
      "انسداد تلاش‌های بستن از میانبر، ریل و ماشه هنگام قفل",
      "بازگردانی خودکار حالت باز هنگام ورود با وضعیت بسته",
      "نگه‌داشت پوسته‌ی کارت تا پایان انیمیشن اتصال",
      "یکسان‌سازی منحنی حرکتی در همه‌ی اجزای سایدبار",
    ],
  },
  {
    version: "۱٫۹٫۰",
    slug: "category-sales-card",
    title: "کارت فروش به تفکیک دسته",
    date: "۲۳ مرداد",
    summary: "فاصله عنوان و ارتفاع هم‌اندازه محتوا.",
    image: "https://picsum.photos/seed/velin-sales-card/960/540",
    intro: [
      "کارت فروش به تفکیک دسته فاصله‌ی مناسب از عنوان گرفت و ارتفاعش دقیقاً هم‌اندازه‌ی محتوا شد.",
      "چیدمان دوستونه و حالت بارگذاری اسکلتی بدون تغییر باقی ماندند.",
    ],
    changes: [
      "فاصله‌ی بیشتر عنوان تا محتوا",
      "ارتفاع کارت هم‌اندازه‌ی محتوا",
      "حفظ چیدمان دوستونه در همه‌ی اندازه‌ها",
      "فاصله‌ی یکسان لبه‌ها در حالت بارگذاری",
      "حذف حداقل ارتفاع ثابت برای چسبیدن کارت به محتوا",
      "تراز عمودی میله‌ها در حالت چندستونه",
      "نمایش صحیح در مراحل بارگذاری اسکلتی",
    ],
  },
  {
    version: "۱٫۸٫۰",
    slug: "export-count-spacing",
    title: "شمارنده‌ی خروجی",
    date: "۱۶ مرداد",
    summary: "شمارش خروجی با فاصله: «خروجی (۹۰)».",
    image: "https://picsum.photos/seed/velin-export-count/960/540",
    intro: [
      "شمارش ردیف‌ها حالا با فاصله از عنوان دکمه‌ی خروجی نمایش داده می‌شود؛ مثل «خروجی (۹۰)».",
      "هر سه دکمه‌ی خروجی - کاربران، سفارش‌ها و مالی - از یک الگو پیروی می‌کنند.",
    ],
    changes: [
      "فاصله‌ی شمارش از عنوان دکمه‌ی خروجی",
      "یکپارچه‌سازی در هر سه دکمه‌ی خروجی",
      "حفظ فاصله در حالت گروه دکمه‌ها",
      "استفاده از فاصله‌ی صریح به‌جای تکیه بر چیدمان دکمه",
      "رعایت فاصله در حالت‌های غیرفعال و گروهی",
      "یکسان‌سازی هر سه نقطه‌ی استفاده در یک الگو",
    ],
  },
  {
    version: "۱٫۷٫۰",
    slug: "category-tree-rails",
    title: "درخت دسته‌بندی",
    date: "۹ مرداد",
    summary: "تراز درخت دسته‌بندی و فاصله خطوط راهنما.",
    image: "https://picsum.photos/seed/velin-category-tree/960/540",
    intro: [
      "ردیف‌های درخت دسته‌بندی مرتب شدند: فاصله‌ی دکمه از تصویر، تراز تصویر با عنوان و فاصله‌ی خطوط راهنما.",
      "جابه‌جایی تصویری با فضای واقعی جایگزین شد تا خطوط در اسکرول و انیمیشن پیوسته بمانند.",
    ],
    changes: [
      "فاصله‌ی دکمه‌ی بازشونده از تصویر",
      "تراز تصویر با سطر عنوان فارسی",
      "فاصله‌ی خطوط راهنمای سطوح از دکمه",
      "حفظ تراز ردیف‌های برگ با والدها",
      "فاصله‌ی امن خطوط از ناحیه‌ی لمسی",
      "جایگزینی جابه‌جایی تصویری با فضای واقعی در چیدمان",
      "حفظ پیوستگی خطوط راهنما در اسکرول و انیمیشن",
      "کاهش نویز بصری در سطوح عمیق درخت",
      "تست تراز در هر دو جهت راست‌به‌چپ و چپ‌به‌راست",
    ],
  },
  {
    version: "۱٫۶٫۰",
    slug: "contact-dialog",
    title: "گفت‌وگوی تماس با ما",
    date: "۲ مرداد",
    summary: "فرم تماس با اعلان موفقیت.",
    image: "https://picsum.photos/seed/velin-contact-dialog/960/540",
    intro: [
      "فرم تماس با ما با ورودی متنی و دکمه‌ی ارسال اضافه شد؛ پس از ثبت پیام، اعلان موفقیت نمایش داده می‌شود.",
      "فرم پس از بستن پاک می‌شود و دکمه تا ورود متن غیرفعال است.",
    ],
    changes: [
      "فرم تماس با ورودی متنی و دکمه‌ی ارسال",
      "اعلان موفقیت پس از ثبت پیام",
      "پاک‌سازی خودکار فرم پس از بستن",
      "غیرفعال بودن دکمه تا ورود متن",
      "اعتبارسنجی طول پیام پیش از فعال شدن ارسال",
      "پشتیبانی از حالت واکنش‌گرا در موبایل و دسکتاپ",
      "ثبت زمان ارسال برای پیگیری پشتیبانی",
      "مدیریت فوکوس هنگام باز و بسته شدن گفت‌وگو",
    ],
  },
  {
    version: "۱٫۵٫۰",
    slug: "keyboard-shortcuts",
    title: "میانبرهای صفحه‌کلید",
    date: "۲۶ تیر",
    summary: "فهرست کامل میانبرها با جست‌وجو.",
    image: "https://picsum.photos/seed/velin-shortcuts/960/540",
    intro: [
      "فهرست کامل میانبرهای برنامه با جست‌وجوی زنده در کشوی کناری سمت چپ نمایش داده می‌شود.",
      "فقط میانبرهای واقعی ثبت شده‌اند؛ جست‌وجو هنگام بستن پاک می‌شود.",
    ],
    changes: [
      "فهرست کامل میانبرها با جست‌وجو",
      "کشوی کناری برای نمایش میانبرها",
      "ثبت میانبرهای واقعی بدون مورد ساختگی",
      "باز شدن کشو در سمت چپ",
      "فهرست کامل میانبرهای واقعی برنامه بدون مورد ساختگی",
      "جست‌وجوی زنده با پاک‌سازی خودکار هنگام بستن",
      "نمایش کشو به‌صورت فرورفته در سمت چپ",
      "عنوان کوچک‌تر و حاشیه‌های فشرده‌تر کشو",
    ],
  },
]

/** Every documented app-wide shortcut: sidebar, palette, account chords,
    theme, plus the palette-local keys from its footer. */
const SHORTCUTS: { label: string; keys: React.ReactNode }[] = [
  {
    label: "نوار کناری",
    keys: (
      <>
        <Kbd>Ctrl</Kbd>
        <Kbd>B</Kbd>
      </>
    ),
  },
  {
    label: "پالت فرمان",
    keys: (
      <>
        <Kbd>⌘</Kbd>
        <Kbd>K</Kbd>
      </>
    ),
  },
  {
    label: "تنظیمات",
    keys: (
      <>
        <Kbd>G</Kbd>
        <span className="text-xss">then</span>
        <Kbd>S</Kbd>
      </>
    ),
  },
  {
    label: "خروج از حساب",
    keys: (
      <>
        <Kbd>Alt</Kbd>
        <Kbd>Shift</Kbd>
        <Kbd>Q</Kbd>
      </>
    ),
  },
  {
    label: "تم روشن / تیره",
    keys: <Kbd>D</Kbd>,
  },
  {
    label: "پیمایش در پالت فرمان",
    keys: (
      <>
        <Kbd>↑</Kbd>
        <Kbd>↓</Kbd>
      </>
    ),
  },
  {
    label: "انتخاب در پالت فرمان",
    keys: <Kbd>Enter</Kbd>,
  },
  {
    label: "بستن",
    keys: <Kbd>esc</Kbd>,
  },
]

/** One release as a Linear-style article dialog: date on one side, the
    centered changelog link (closing the dialog on navigate) and an
    explicit close on the other - then the full intro plus changes. */
function ReleaseDialog({
  release,
  onOpenChange,
}: {
  release: Release | null
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={release !== null} onOpenChange={onOpenChange}>
      <DialogPopup dir="rtl" showCloseButton={false} className="max-w-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
          <span className="w-16 shrink-0 text-xs text-muted-foreground tabular-nums">
            {release?.date}
          </span>
          <Link
            href="/changelog"
            onClick={() => onOpenChange(false)}
            className="flex min-w-0 items-center gap-1 text-sm font-medium"
          >
            <span className="truncate">گزارش تغییرات</span>
            <ArrowUpLeft size={14} aria-hidden="true" className="shrink-0" />
          </Link>
          <span className="flex w-16 shrink-0 justify-end">
            <DialogClose
              render={
                <Button size="icon-sm" variant="ghost" aria-label="بستن" />
              }
            >
              <X size={16} />
            </DialogClose>
          </span>
        </div>
        <DialogPanel>
          <article className="flex flex-col gap-4 pt-2 pb-6">
            <h1 className="text-xl font-semibold">{release?.title}</h1>
            {release?.image && (
              <Image
                src={release.image}
                alt=""
                width={960}
                height={540}
                loading="lazy"
                className="aspect-video w-full rounded-xl border object-cover"
              />
            )}
            {release?.intro.map((paragraph) => (
              <p
                key={paragraph}
                className="text-sm leading-7 text-muted-foreground"
              >
                {paragraph}
              </p>
            ))}
            <h4 className="text-sm font-medium">تغییرات</h4>
            <ul className="flex list-disc flex-col gap-1.5 ps-5 text-sm leading-7 text-muted-foreground">
              {release?.changes.map((change) => (
                <li key={change}>{change}</li>
              ))}
            </ul>
          </article>
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  )
}

/** Contact form in a responsive dialog: ghost textarea plus submit. */
function ContactDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [message, setMessage] = React.useState("")

  const close = (next: boolean) => {
    onOpenChange(next)
    if (!next) setMessage("")
  }

  const canSubmit = message.trim() !== ""

  const handleSubmit = () => {
    toastManager.add({
      title: "پیام شما ثبت شد",
      description: "پشتیبانی به‌زودی پاسخ می‌دهد.",
      type: "success",
    })
    close(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={close}>
      <ResponsiveDialogPopup dir="rtl">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>تماس با ما</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            پیامتان را بنویسید؛ پشتیبانی ولین پاسخ می‌دهد.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogPanel>
          <Textarea
            variant="ghost"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="متن پیام…"
            aria-label="متن پیام"
            className="min-h-28 border border-border"
          />
        </ResponsiveDialogPanel>
        <ResponsiveDialogFooter>
          <Button type="button" disabled={!canSubmit} onClick={handleSubmit}>
            ارسال پیام
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/** Keyboard shortcuts in a left-side inset drawer, filterable. */
function ShortcutsDrawer({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [query, setQuery] = React.useState("")
  const needle = query.trim()
  const rows = SHORTCUTS.filter(
    (entry) => needle === "" || entry.label.includes(needle)
  )

  const close = (next: boolean) => {
    onOpenChange(next)
    if (!next) setQuery("")
  }

  return (
    <Drawer open={open} onOpenChange={close} position="left">
      <DrawerPopup
        position="left"
        variant="force-inset"
        showCloseButton
        className="sm:max-w-xs"
      >
        <DrawerHeader className="px-3 pt-3 pb-2">
          <DrawerTitle className="text-sm">میانبرهای صفحه‌کلید</DrawerTitle>
        </DrawerHeader>
        <DrawerPanel className="px-3 py-0">
          <div className="pb-2">
            <Input
              size="lg"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="جست‌وجوی میانبر…"
              aria-label="جست‌وجوی میانبر"
            />
          </div>
          {rows.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              میانبری یافت نشد.
            </p>
          ) : (
            <ul className="flex flex-col gap-1 pb-3">
              {rows.map((entry) => (
                <li
                  key={entry.label}
                  className="flex items-center justify-between gap-2 py-1.5 text-sm"
                >
                  <span className="text-muted-foreground">{entry.label}</span>
                  <span className="flex items-center gap-1" dir="ltr">
                    {entry.keys}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </DrawerPanel>
      </DrawerPopup>
    </Drawer>
  )
}

/** Linear-style kbd hint pinned to the row end (always LTR). */
function MenuHint({ children }: { children: React.ReactNode }) {
  return (
    <span dir="ltr" className="ms-auto flex shrink-0 items-center gap-1">
      {children}
    </span>
  )
}

/** Full changelog as a timeline: every release on the rail, newest first. */
function ChangelogDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup dir="rtl">
        <DialogHeader className="text-right">
          <DialogTitle>گزارش کامل تغییرات</DialogTitle>
          <DialogDescription>همه‌ی نسخه‌ها، از تازه‌ترین</DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <ol className="flex flex-col pb-6 [&>li:last-child>div]:pb-0">
            {RELEASES.map((entry, index) => (
              <li key={entry.version} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="flex w-4 shrink-0 flex-col items-center"
                >
                  <span className="bg-background-1 mt-1.5 size-2.5 shrink-0 rounded-full border-2 border-primary" />
                  {index < RELEASES.length - 1 && (
                    <span className="w-px flex-1 border-s border-dashed border-border" />
                  )}
                </span>
                <div className="min-w-0 flex-1 pb-6">
                  <p className="text-sm font-medium">{entry.title}</p>
                  <ul className="mt-1 flex list-disc flex-col gap-1 ps-4 text-sm text-muted-foreground">
                    {entry.changes.map((change) => (
                      <li key={change}>{change}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  )
}
/**
 * Help entry at the bottom of the sidebar footer: an icon-only outline
 * button whose menu opens above it - contact, shortcuts and settings rows,
 * then a scrolling Linear-style What's-new timeline (rail dot, dashed
 * connector, truncated title, no versions).
 */
export function SidebarHelpMenu() {
  const [release, setRelease] = React.useState<Release | null>(null)
  const [changelogOpen, setChangelogOpen] = React.useState(false)
  const [contactOpen, setContactOpen] = React.useState(false)
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="outline" size="icon-sm" aria-label="راهنما" />
          }
        >
          <span
            dir="ltr"
            lang="en"
            aria-hidden="true"
            className="text-base font-thin"
          >
            ?
          </span>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          side="top"
          sideOffset={6}
          className="w-64"
        >
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => setContactOpen(true)}>
              <Mail className="size-3.5" />
              <span className="flex-1 text-start">تماس با ما</span>
            </DropdownMenuItem>
            {/* Touch screens have no keyboard - desktop only. */}
            <DropdownMenuItem
              onClick={() => setShortcutsOpen(true)}
              className="hidden lg:flex"
            >
              <Keyboard className="size-3.5" />
              <span className="flex-1 text-start">میانبرهای صفحه‌کلید</span>
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/profile/general" />}>
              <Settings className="size-3.5" />
              <span className="flex-1 text-start">تنظیمات</span>
              <MenuHint>
                <Kbd size="sm">G</Kbd>
                <span className="text-xss text-muted-foreground">then</span>
                <Kbd size="sm">S</Kbd>
              </MenuHint>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>تازه‌ها</DropdownMenuLabel>
          <DropdownMenuGroup>
            {RELEASES.slice(0, 3).map((entry, index) => (
              <DropdownMenuItem
                key={entry.version}
                onClick={() => setRelease(entry)}
              >
                <span
                  aria-hidden="true"
                  className="flex w-4 shrink-0 flex-col items-center self-stretch"
                >
                  {index > 0 ? (
                    <span className="w-px flex-1 border-s border-dashed border-border" />
                  ) : (
                    <span className="flex-1" />
                  )}
                  <span className="size-1.5 shrink-0 rounded-full bg-foreground" />
                  <span className="w-px flex-1 border-s border-dashed border-border" />
                </span>
                <span className="min-w-0 flex-1 truncate text-start">
                  {entry.title}
                </span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem onClick={() => setChangelogOpen(true)}>
              <span
                aria-hidden="true"
                className="flex w-4 shrink-0 flex-col items-center self-stretch"
              >
                <span className="w-px flex-1 border-s border-dashed border-border" />
                <span className="size-1.5 shrink-0 rounded-full bg-foreground" />
                <span className="flex-1" />
              </span>
              <span className="min-w-0 flex-1 truncate text-start">
                گزارش کامل تغییرات
              </span>
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <ReleaseDialog
        release={release}
        onOpenChange={(open) => {
          if (!open) setRelease(null)
        }}
      />
      <ChangelogDialog open={changelogOpen} onOpenChange={setChangelogOpen} />
      <ContactDialog open={contactOpen} onOpenChange={setContactOpen} />
      <ShortcutsDrawer open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </>
  )
}
