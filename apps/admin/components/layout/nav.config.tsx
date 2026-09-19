"use client"

import * as React from "react"
import {
  ArrowLeftRight as ArrowLeftRightIcon,
  Layers as LayersIcon,
  Award as AwardIcon,
  BookUser as BookUserIcon,
  Calculator as CalculatorIcon,
  ChartSpline as ChartSplineIcon,
  CreditCard as CreditCardIcon,
  DatabaseBackup,
  Gem as GemIcon,
  HandCoins as HandCoinsIcon,
  HeartPulse,
  LayoutDashboard,
  LayoutList as LayoutListIcon,
  LifeBuoy,
  ListTree,
  MessageSquareHeart,
  MessageSquareText,
  Megaphone as MegaphoneIcon,
  Newspaper,
  Package,
  Plus,
  Shapes as ShapesIcon,
  ReceiptText as ReceiptTextIcon,
  Scale as ScaleIcon,
  ScrollText,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Tags as TagsIcon,
  Truck,
  Users,
  Percent as PercentIcon,
  Landmark as LandmarkIcon,
  Wallet,
} from "lucide-react"

import { ShoppingBag as ShoppingBagIcon } from "reicon/icons/ShoppingBag"
import { GalleryCircle as GalleryCircleIcon } from "reicon/icons/GalleryCircle"
import { useAuthStore } from "@/lib/stores/auth.store"
import type { NavItem, NavSection } from "@workspace/ui/lib/fake-data"

interface NavItemWithPermissions extends NavItem {
  permissions?: string[]
}

interface NavSectionWithPermissions extends NavSection {
  items: NavItemWithPermissions[]
}

const financeChildren: NavItemWithPermissions[] = [
  {
    key: "finance-transactions",
    label: "تراکنش‌های مالی",
    href: "/finance/transactions",
    icon: ArrowLeftRightIcon,
  },
  {
    key: "finance-withdrawals",
    label: "درخواست‌های برداشت",
    href: "/finance/withdrawals",
    icon: HandCoinsIcon,
  },
  {
    key: "finance-cards",
    label: "کارت‌های بانکی",
    href: "/finance/cards",
    icon: CreditCardIcon,
  },
  {
    key: "finance-payment-requests",
    label: "درخواست‌های پرداخت",
    href: "/finance/payment-requests",
    icon: ReceiptTextIcon,
  },
  {
    key: "finance-tax-report",
    label: "گزارش مالیاتی",
    href: "/finance/tax-report",
    icon: CalculatorIcon,
  },
  {
    key: "finance-reconciliation",
    label: "مغایرت‌های مالی",
    href: "/finance/reconciliation",
    icon: ScaleIcon,
  },
  {
    key: "finance-settlements",
    label: "دسته‌های تسویه",
    href: "/finance/settlements",
    icon: LandmarkIcon,
  },
  {
    key: "finance-fees",
    label: "کارمزد و کمیسیون",
    href: "/finance/fees",
    icon: PercentIcon,
  },
  {
    key: "finance-balances",
    label: "مانده حساب فروشندگان",
    href: "/finance/balances",
    icon: BookUserIcon,
  },
]

const productsChildren: NavItemWithPermissions[] = [
  {
    key: "products-list",
    label: "همه محصولات",
    href: "/products",
    icon: LayoutListIcon,
  },
  {
    key: "products-create",
    label: "جدید",
    href: "/products/create",
    icon: Plus,
  },
  {
    key: "products-classes",
    label: "کلاس‌ها",
    href: "/products/classes",
    icon: ShapesIcon,
  },
  {
    key: "products-variants",
    label: "تنوع‌ها",
    href: "/products/variants",
    icon: LayersIcon,
  },
  {
    key: "products-categories",
    label: "دسته‌بندی‌ها",
    href: "/products/categories",
    icon: TagsIcon,
  },
  {
    key: "products-brands",
    label: "برندها",
    href: "/products/brands",
    icon: AwardIcon,
  },
  {
    key: "products-analytics",
    label: "تحلیل محصولات",
    href: "/products/analytics",
    icon: ChartSplineIcon,
  },
  // «موجودی انبار» lives on the product detail page now, not as its own
  // section - the /products/inventory route is no longer linked from here.
]

const settingsChildren: NavItemWithPermissions[] = [
  {
    key: "settings-general",
    label: "عمومی",
    href: "/settings/general",
    icon: SlidersHorizontal,
  },
  {
    key: "settings-delivery",
    label: "حمل و نقل",
    href: "/settings/delivery",
    icon: Truck,
  },
  {
    key: "settings-permissions",
    label: "دسترسی‌ها",
    href: "/settings/permissions",
    icon: ShieldCheck,
    permissions: ["rbac.role.view"],
  },
  {
    key: "settings-audit-logs",
    label: "لاگ حسابرسی",
    href: "/settings/audit-logs",
    icon: ScrollText,
    permissions: ["audit.view"],
  },
  {
    key: "settings-application-logs",
    label: "لاگ برنامه",
    href: "/settings/application-logs",
    icon: ListTree,
    permissions: ["application_log.view"],
  },
  {
    key: "settings-health",
    label: "وضعیت سرویس‌ها",
    href: "/settings/health",
    icon: HeartPulse,
  },
  {
    key: "settings-backups",
    label: "پشتیبان‌گیری",
    href: "/settings/backups",
    icon: DatabaseBackup,
  },
]

export const NAV_SECTIONS: NavSectionWithPermissions[] = [
  {
    label: "نمای کلی",
    items: [
      {
        key: "dashboard",
        label: "داشبورد",
        href: "/",
        icon: LayoutDashboard,
      },
      {
        key: "media",
        label: "رسانه ها",
        href: "/media",
        icon: GalleryCircleIcon,
      },
    ],
  },
  {
    divider: true,
    label: "مدیریت",
    items: [
      {
        key: "users",
        label: "کاربران",
        href: "/users",
        icon: Users,
        permissions: ["user.view"],
      },
      {
        key: "products",
        label: "محصولات",
        href: "/products",
        icon: Package,
        children: productsChildren,
      },
      {
        key: "orders",
        label: "سفارش‌ها",
        href: "/orders",
        icon: ShoppingBagIcon,
      },
      {
        key: "analytics",
        label: "تحلیل و بازدید",
        href: "/analytics",
        icon: ChartSplineIcon,
      },
      {
        key: "tickets",
        label: "تیکت‌ها",
        href: "/tickets",
        icon: LifeBuoy,
      },
      {
        key: "blog",
        label: "بلاگ",
        href: "/blogs",
        icon: Newspaper,
      },
      {
        key: "comments",
        label: "نظرات و پرسش‌ها",
        href: "/comments",
        icon: MessageSquareText,
      },
      {
        key: "feedbacks",
        label: "بازخوردها",
        href: "/feedbacks",
        icon: MessageSquareHeart,
      },
      {
        key: "finance",
        label: "حسابداری و مالی",
        href: "/finance/transactions",
        icon: Wallet,
        children: financeChildren,
      },
    ],
  },
  {
    divider: true,
    items: [
      {
        key: "settings",
        label: "تنظیمات",
        href: "/settings/general",
        icon: Settings,
        children: settingsChildren,
      },
      {
        key: "changelog",
        label: "گزارش تغییرات",
        href: "/changelog",
        icon: MegaphoneIcon,
      },
      {
        key: "buy",
        label: "خرید قالب",
        href: "/buy",
        icon: GemIcon,
        accent: "success",
      },
    ],
  },
]

function hasPermission(
  userPermissions: string[],
  required?: string[]
): boolean {
  if (!required || required.length === 0) return true
  // Set lookup: hasPermission runs inside the nav filter loop, and
  // Array.includes would rescan the permission list for every item.
  const owned = new Set(userPermissions)
  return required.some((p) => owned.has(p))
}

function filterSections(
  sections: NavSectionWithPermissions[],
  userPermissions: string[]
): NavSection[] {
  const out: NavSection[] = []
  for (const section of sections) {
    const items: NavItemWithPermissions[] = []
    for (const item of section.items) {
      if (!hasPermission(userPermissions, item.permissions)) continue
      if (item.children?.length) {
        const children = (item.children as NavItemWithPermissions[]).filter(
          (child) => hasPermission(userPermissions, child.permissions)
        )
        if (children.length === 0) continue
        items.push({ ...item, children })
        continue
      }
      items.push(item)
    }
    if (items.length > 0) {
      out.push({
        ...(section.divider ? { divider: true } : {}),
        ...(section.label ? { label: section.label } : {}),
        items,
      })
    }
  }
  return out
}

/** Nav filtered against the signed-in admin's live permission list - parents
    whose children are all filtered out disappear too. */
export function useNavSections(): NavSection[] {
  const permissions = useAuthStore((s) => s.permissions)

  return React.useMemo(
    () => filterSections(NAV_SECTIONS, permissions),
    [permissions]
  )
}
