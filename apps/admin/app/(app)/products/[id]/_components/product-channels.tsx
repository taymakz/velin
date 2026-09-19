"use client"

import { ExternalLink } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Switch } from "@workspace/ui/components/switch"
import { toastManager } from "@workspace/ui/components/toast"
import { Tip } from "@workspace/ui/components/tooltip"

import { SectionCard, SectionGroup, SectionRow } from "@/components/section"

import { patchProduct } from "../../_data/product-store"
import {
  productStatusLabels,
  SALES_CHANNELS,
  storefrontProductUrl,
  type Product,
  type SalesChannel,
} from "../../_data/products"

/**
 * Where this product is for sale. The shop's own storefront follows the publish
 * status (a draft is live nowhere), while the marketplaces are opt-in feeds the
 * seller ticks one by one.
 */
export function ProductChannels({ product }: { product: Product }) {
  const live = product.status === "published"
  const storeUrl = storefrontProductUrl(product.slug)

  const toggle = (channel: SalesChannel) => {
    const active = product.channels.includes(channel)
    patchProduct(product.id, {
      channels: active
        ? product.channels.filter((item) => item !== channel)
        : [...product.channels, channel],
    })
    toastManager.add({
      title: active ? "از کانال برداشته شد" : "به کانال اضافه شد",
      type: "success",
    })
  }

  return (
    <SectionGroup
      title="کانال‌های فروش"
      description="فروشگاه خودمان با وضعیت انتشار جلو می‌رود؛ مارکت‌پلیس‌ها انتخابی‌اند."
    >
      <SectionCard>
        <SectionRow
          label="فروشگاه"
          badge={
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {productStatusLabels[product.status]}
            </span>
          }
          description={
            live
              ? "روی سایت زنده است."
              : "تا منتشر نشود در فروشگاه دیده نمی‌شود."
          }
        >
          <Tip label={live ? storeUrl : "ابتدا محصول را منتشر کنید"}>
            <Button
              leadingIcon={ExternalLink}
              variant="outline"
              size="sm"
              disabled={!live}
              nativeButton={false}
              render={
                <a
                  href={storeUrl}
                  aria-label="مشاهده در فروشگاه"
                />
              }
            >
              مشاهده
            </Button>
          </Tip>
        </SectionRow>
        {SALES_CHANNELS.map((channel) => (
          <SectionRow
            key={channel.id}
            label={channel.label}
            description={channel.description}
          >
            <Switch
              checked={product.channels.includes(channel.id)}
              aria-label={`انتشار در ${channel.label}`}
              disabled={!live}
              onCheckedChange={() => toggle(channel.id)}
            />
          </SectionRow>
        ))}
        {live ? null : (
          <p className="border-t border-border/60 bg-muted/30 px-4 py-2.5 text-xs leading-5 text-muted-foreground">
            پیش‌نویس‌ها به هیچ کانالی فرستاده نمی‌شوند؛ پس از انتشار، فهرست
            کانال‌ها به‌طور خودکار هم‌گام می‌شود.
          </p>
        )}
      </SectionCard>
    </SectionGroup>
  )
}
