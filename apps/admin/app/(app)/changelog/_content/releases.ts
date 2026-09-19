/**
 * Lightweight changelog index for routes and cards (server-safe - no client
 * boundary). The full bodies live in the sibling MDX files; the sidebar
 * help menu keeps its own copy of this index plus dialog content in
 * `components/layout/sidebar-help-menu.tsx` (`RELEASES`). Keep the two in
 * sync while they are example content; a real backend replaces both.
 */
export type ChangelogEntry = {
  slug: string
  title: string
  date: string
  /** One-line card summary. */
  summary: string
  /** Picsum placeholder hero (plain img, per the repo's remote-image rule). */
  image: string
}

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    slug: "help-menu-activity",
    title: "منوی راهنما و تاریخچه فعالیت",
    date: "۲۷ شهریور",
    summary: "منوی راهنما، تاریخچه فعالیت و کشوی میانبرها به پوسته اضافه شد.",
    image: "https://picsum.photos/seed/velin-help-menu/960/540",
  },
  {
    slug: "variant-edit",
    title: "ویرایش تنوع‌ها",
    date: "۲۰ شهریور",
    summary: "تنوع‌ها از منوی ردیف ویرایش می‌شوند؛ حالت ساخت قفل است.",
    image: "https://picsum.photos/seed/velin-variant-edit/960/540",
  },
  {
    slug: "template-promo-banner",
    title: "بنر پیشنهاد قالب",
    date: "۱۳ شهریور",
    summary: "بنر تخفیف قالب با قیمت خط‌خورده و دکمه خرید.",
    image: "https://picsum.photos/seed/velin-promo-banner/960/540",
  },
  {
    slug: "mobile-drawer-width",
    title: "کشوی موبایل هم‌عرض دسکتاپ",
    date: "۶ شهریور",
    summary: "کشوی موبایل هم‌عرض دسکتاپ با گوشه گرد.",
    image: "https://picsum.photos/seed/velin-mobile-drawer/960/540",
  },
  {
    slug: "sidebar-lock-motion",
    title: "قفل سایدبار و حرکت یکپارچه",
    date: "۳۰ مرداد",
    summary: "قفل سایدبار در پروفایل و حرکت یکپارچه.",
    image: "https://picsum.photos/seed/velin-sidebar-lock/960/540",
  },
  {
    slug: "category-sales-card",
    title: "کارت فروش به تفکیک دسته",
    date: "۲۳ مرداد",
    summary: "فاصله عنوان و ارتفاع هم‌اندازه محتوا.",
    image: "https://picsum.photos/seed/velin-sales-card/960/540",
  },
  {
    slug: "export-count-spacing",
    title: "شمارنده‌ی خروجی",
    date: "۱۶ مرداد",
    summary: "شمارش خروجی با فاصله: «خروجی (۹۰)».",
    image: "https://picsum.photos/seed/velin-export-count/960/540",
  },
  {
    slug: "category-tree-rails",
    title: "درخت دسته‌بندی",
    date: "۹ مرداد",
    summary: "تراز درخت دسته‌بندی و فاصله خطوط راهنما.",
    image: "https://picsum.photos/seed/velin-category-tree/960/540",
  },
  {
    slug: "contact-dialog",
    title: "گفت‌وگوی تماس با ما",
    date: "۲ مرداد",
    summary: "فرم تماس با اعلان موفقیت.",
    image: "https://picsum.photos/seed/velin-contact-dialog/960/540",
  },
  {
    slug: "keyboard-shortcuts",
    title: "میانبرهای صفحه‌کلید",
    date: "۲۶ تیر",
    summary: "فهرست کامل میانبرها با جست‌وجو.",
    image: "https://picsum.photos/seed/velin-shortcuts/960/540",
  },
]
