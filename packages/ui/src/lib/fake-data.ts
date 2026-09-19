import {
  LayoutDashboard,
  ListTree,
  ScrollText,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  type LucideIcon,
} from "lucide-react"

import type { IconFunction } from "reicon/createIcon"

/**
 * Static navigation shape + placeholder identity data. The runtime nav
 * (permission-filtered) lives in the app's layout/nav.config; this module
 * only defines the shared types and the demo fallbacks.
 */

/** A nav icon: a Lucide component (renders as JSX) or a reicon function
    (renders via toSvg). */
export type NavIcon = LucideIcon | IconFunction

export interface NavItem {
  key: string
  label: string
  href: string
  icon: NavIcon
  children?: NavItem[]
  badge?: string
  /** Tinted row (icon + label), e.g. the green "buy template" entry.
      Active/hover states keep the standard treatment. */
  accent?: "success"
}

export interface NavSection {
  /** Renders a divider above the section. */
  divider?: boolean
  label?: string
  items: NavItem[]
}

export type NotificationTone = "emerald" | "sky" | "violet" | "amber" | "cyan"

export const navSections: NavSection[] = [
  {
    label: "نمای کلی",
    items: [
      { key: "dashboard", label: "داشبورد", href: "/", icon: LayoutDashboard },
    ],
  },
  {
    divider: true,
    label: "مدیریت",
    items: [{ key: "users", label: "کاربران", href: "/users", icon: Users }],
  },
  {
    divider: true,
    items: [
      {
        key: "settings",
        label: "تنظیمات",
        href: "/settings/general",
        icon: Settings,
        children: [
          {
            key: "settings-general",
            label: "عمومی",
            href: "/settings/general",
            icon: SlidersHorizontal,
          },
          {
            key: "settings-permissions",
            label: "دسترسی‌ها",
            href: "/settings/permissions",
            icon: ShieldCheck,
          },
          {
            key: "settings-audit-logs",
            label: "لاگ حسابرسی",
            href: "/settings/audit-logs",
            icon: ScrollText,
          },
          {
            key: "settings-application-logs",
            label: "لاگ برنامه",
            href: "/settings/application-logs",
            icon: ListTree,
          },
        ],
      },
    ],
  },
]

/** Flatten sections into tagged entries (command palette indexing). */
export function flattenNavItems(
  sections: NavSection[]
): { section: string | undefined; item: NavItem }[] {
  return sections.flatMap((section) =>
    section.items.flatMap((item) =>
      item.children?.length
        ? [item, ...item.children].map((entry) => ({
            section: section.label,
            item: entry,
          }))
        : [{ section: section.label, item }]
    )
  )
}

/** Placeholder identity used before the real /me payload lands. */
export const currentUser = {
  firstName: null,
  lastName: null,
  phone: "09120000000",
  initials: "",
  avatarUrl: null as string | null,
}
