import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { toFaNumber } from "@workspace/ui/lib/format"

import { TEMPLATE_URL, getPromoPricing } from "./promo"

const {
  basePrice: BASE_PRICE,
  offPercentage: OFF_PERCENTAGE,
  salePrice: SALE_PRICE,
} = getPromoPricing()

const priceFormatter = new Intl.NumberFormat("fa-IR")

/**
 * Stacked promo banner pinned in the sidebar footer, below the scrollable
 * nav - dressed in the dropdown's colors (popover surface, destructive
 * badge, success sale price): discount badge + title, duration note,
 * struck base price beside the sale price, and a full-width CTA that opens
 * the Telegram purchase link in a new tab.
 */
export function SidebarPromoBanner() {
  return (
    <div className="flex flex-col gap-2 rounded-[8px] border border-border bg-popover p-3 text-popover-foreground shadow-md">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">خرید قالب مدیریتی</span>
        <Badge variant="destructive" className="shrink-0 tabular-nums">
          {toFaNumber(OFF_PERCENTAGE)}٪ تخفیف
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground">
       به مدت محدود
      </p>
      <span className="flex items-baseline gap-2">
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-success tabular-nums">
          {priceFormatter.format(SALE_PRICE)}
          <TomanIcon className="size-3.5" />
        </span>
        <s className="text-xs text-muted-foreground tabular-nums">
          {priceFormatter.format(BASE_PRICE)}
        </s>
      </span>
      <Button
        size="sm"
        nativeButton={false}
        render={
          <a
            href={TEMPLATE_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="مشاوره و خرید"
          />
        }
      >
        مشاوره و خرید
      </Button>
    </div>
  )
}
