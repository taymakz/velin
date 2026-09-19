import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { TomanIcon } from "@workspace/ui/components/toman-icon"
import { toFaNumber } from "@workspace/ui/lib/format"

import { TEMPLATE_URL, getPromoPricing } from "@/components/layout/promo"

const priceFormatter = new Intl.NumberFormat("fa-IR")

const INCLUDED = ["دسترسی کامل به سورس قالب", "آپدیت‌های رایگان نسخه‌های بعدی"]

/** Pricing card for the /buy page - same numbers as the sidebar banner,
    driven by NEXT_PUBLIC_SALE_PRICE / NEXT_PUBLIC_OFF_PERCENTAGE. */
export function BuyPricingCard() {
  const { basePrice, offPercentage, salePrice } = getPromoPricing()

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 rounded-xl bg-card p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-base font-medium">قالب مدیریتی ولین</span>
        <Badge variant="destructive" className="shrink-0 tabular-nums">
          {toFaNumber(offPercentage)}٪ تخفیف
        </Badge>
      </div>
      <p className="text-sm text-muted-foreground">
       به مدت محدود
      </p>
      <span className="flex items-baseline gap-2">
        <span className="inline-flex items-center gap-1 text-xl font-semibold text-success tabular-nums">
          {priceFormatter.format(salePrice)}
          <TomanIcon className="size-4" />
        </span>
        <s className="text-sm text-muted-foreground tabular-nums">
          {priceFormatter.format(basePrice)}
        </s>
      </span>
      <div className="flex flex-wrap gap-2">
        {INCLUDED.map((item) => (
          <Badge key={item} variant="success">
            {item}
          </Badge>
        ))}
      </div>
      <Button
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
