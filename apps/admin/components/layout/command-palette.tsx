"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { useTheme } from "next-themes"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CornerDownLeftIcon,
  LogOut,
  Moon,
  Search,
  Sun,
} from "lucide-react"

import {
  Command,
  CommandCollection,
  CommandDialog,
  CommandDialogPopup,
  CommandEmpty,
  CommandFooter,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@workspace/ui/components/command"
import { Kbd } from "@workspace/ui/components/kbd"
import { NavItemIcon } from "@/components/drill-down-nav"
import { flattenNavItems, type NavSection } from "@workspace/ui/lib/fake-data"
import { NAV_SECTIONS } from "@/components/layout/nav.config"
import { performLogout } from "@/components/auth/auth-bootstrap"

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const pages = React.useMemo(
    () => flattenNavItems(NAV_SECTIONS as NavSection[]),
    []
  )
  const { resolvedTheme, setTheme } = useTheme()
  const router = useRouter()

  const close = React.useCallback(() => onOpenChange(false), [onOpenChange])

  const logout = React.useCallback(async () => {
    onOpenChange(false)
    await performLogout()
    router.replace("/auth")
  }, [onOpenChange, router])

  const groups = React.useMemo(() => {
    // Single pass over the pages: bucket by section label into a Map, then
    // walk the sections once - replaces the filter/map/filter/map chain.
    type PageEntry = {
      value: string
      label: string
      href: string
      icon: NavSection["items"][number]["icon"]
      badge?: string
    }
    const bySection = new Map<string, PageEntry[]>()
    for (const page of pages) {
      if (!page.section) continue
      const entry = {
        value: page.item.key,
        label: page.item.label,
        href: page.item.href,
        icon: page.item.icon,
        badge: page.item.badge,
      }
      const bucket = bySection.get(page.section) ?? []
      bucket.push(entry)
      bySection.set(page.section, bucket)
    }

    const pageGroups: { value: string; items: PageEntry[] }[] = []
    for (const section of NAV_SECTIONS as NavSection[]) {
      if (!section.label) continue
      pageGroups.push({
        value: section.label,
        items: bySection.get(section.label) ?? [],
      })
    }

    return [
      ...pageGroups,
      {
        value: "دستورها",
        items: [
          {
            value: "search-issues",
            label: "جستجو…",
            icon: Search,
            action: close,
          },
          {
            value: "toggle-theme",
            label: `تغییر به حالت ${resolvedTheme === "dark" ? "روشن" : "تیره"}`,
            icon: resolvedTheme === "dark" ? Sun : Moon,
            action: () => {
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
              close()
            },
          },
          {
            value: "logout",
            label: "خروج از حساب",
            icon: LogOut,
            action: () => void logout(),
          },
        ],
      },
    ]
  }, [pages, resolvedTheme, setTheme, close, logout])

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandDialogPopup title="جستجو" description="جستجوی صفحه یا دستور">
        <Command items={groups}>
          <CommandInput placeholder="جستجوی صفحه یا دستور…" />
          <CommandEmpty>نتیجه‌ای یافت نشد.</CommandEmpty>
          <CommandList>
            {(group: (typeof groups)[number], index: number) => (
              <React.Fragment key={group.value}>
                <CommandGroup items={group.items}>
                  <CommandGroupLabel>{group.value}</CommandGroupLabel>
                  <CommandCollection>
                    {(item) => (
                      <CommandItem
                        key={item.value}
                        value={item.value}
                        render={
                          "href" in item && item.href ? (
                            <Link href={item.href} />
                          ) : undefined
                        }
                        onClick={() =>
                          "action" in item ? item.action?.() : close()
                        }
                      >
                        <NavItemIcon icon={item.icon} />
                        <span>{item.label}</span>
                        {"badge" in item && item.badge && (
                          <CommandShortcut>{item.badge}</CommandShortcut>
                        )}
                      </CommandItem>
                    )}
                  </CommandCollection>
                </CommandGroup>
                {index < groups.length - 1 && <CommandSeparator />}
              </React.Fragment>
            )}
          </CommandList>
          <CommandFooter>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Kbd>
                  <ArrowUpIcon className="size-2.5" />
                </Kbd>
                <Kbd>
                  <ArrowDownIcon className="size-2.5" />
                </Kbd>
                برای پیمایش
              </span>
              <span className="flex items-center gap-1">
                <Kbd>
                  <CornerDownLeftIcon className="size-2.5" />
                </Kbd>
                برای انتخاب
              </span>
            </div>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Kbd>esc</Kbd> برای بستن
            </span>
          </CommandFooter>
        </Command>
      </CommandDialogPopup>
    </CommandDialog>
  )
}
