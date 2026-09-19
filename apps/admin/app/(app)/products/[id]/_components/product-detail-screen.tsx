"use client"

import * as React from "react"
import { notFound, useRouter } from "next/navigation"
import { CopyPlus, ExternalLink } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { ButtonLink } from "@workspace/ui/components/button-link"
import { Badge } from "@workspace/ui/components/badge"
import { toastManager } from "@workspace/ui/components/toast"
import { Tip, TooltipProvider } from "@workspace/ui/components/tooltip"
import { useTimeAgo } from "@workspace/ui/hooks/use-time-ago"

import { SidebarToggle } from "@/components/layout/sidebar-toggle"

import { BackChevron } from "../../../changelog/_components/back-chevron"

import { duplicateProduct, useEditableProduct } from "../../_data/product-store"
import {
  productStatusDotClass,
  productStatusLabels,
  storefrontProductUrl,
  type Product,
} from "../../_data/products"
import { ProductDescription } from "./product-description"
import { ProductHero } from "./product-hero"
import { ProductChannels } from "./product-channels"
import { ProductClassFields } from "./product-class-fields"
import { ProductHistory } from "./product-history"
import { ProductShipping, ProductTaxOrder } from "./product-logistics"
import { ProductMerchandising } from "./product-merchandising"
import { ProductPurchaseFields } from "./product-purchase-fields"
import { ProductRelated } from "./product-related"
import { ProductReviews } from "./product-reviews"
import { ProductSeo } from "./product-seo"
import { ProductDanger, ProductPublish } from "./product-rail"
import { ProductStockPolicy } from "./product-stock-policy"
import { ProductTaxonomy } from "./product-taxonomy"
import { ProductVariants } from "./product-variants"

function TopBar({ product }: { product: Product }) {
  const router = useRouter()
  const savedAgo = useTimeAgo(product.updatedAt, { updateInterval: 10_000 })

  const duplicate = () => {
    const copy = duplicateProduct(product.id)
    if (!copy) return
    toastManager.add({ title: "کپی محصول ساخته شد", type: "success" })
    router.push(`/products/${copy.id}`)
  }

  return (
    <div className="sticky top-0 z-30 flex h-11 shrink-0 items-center gap-1 border-b border-border/60 bg-background-2 px-2">
      <SidebarToggle />
      <ButtonLink
        href="/products"
        variant="ghost"
        size="sm"
        leadingIcon={BackChevron}
        className="shrink-0 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
      >
        محصول‌ها
      </ButtonLink>
      <div className="flex min-w-0 flex-1 items-center gap-2 ps-1">
        <Badge variant="outline" className="shrink-0 gap-1.5">
          <span
            aria-hidden="true"
            className={`size-1.5 rounded-full ${productStatusDotClass[product.status]}`}
          />
          {productStatusLabels[product.status]}
        </Badge>
        <h2 className="min-w-0 truncate text-sm font-medium">{product.name}</h2>
      </div>
      <span className="hidden shrink-0 text-xs text-muted-foreground tabular-nums md:inline">
        {savedAgo ? `ذخیره شد ${savedAgo}` : "ذخیره خودکار"}
      </span>
      <Tip
        label={
          product.status === "published"
            ? "مشاهده در فروشگاه"
            : "تا منتشر نشود در فروشگاه دیده نمی‌شود"
        }
      >
        <Button
          leadingIcon={ExternalLink}
          variant="ghost"
          size="sm"
          disabled={product.status !== "published"}
          nativeButton={false}
          render={
            <a
              href={storefrontProductUrl(product.slug)}
              aria-label="مشاهده محصول در فروشگاه"
            />
          }
          className="shrink-0 gap-1 px-2 text-muted-foreground"
        >
          <span className="hidden sm:inline">مشاهده</span>
        </Button>
      </Tip>
      <Tip label="ساخت کپی پیش‌نویس از این محصول">
        <Button
          leadingIcon={CopyPlus}
          variant="ghost"
          size="sm"
          onClick={duplicate}
          className="shrink-0 gap-1 px-2 text-muted-foreground"
        >
          <span className="hidden sm:inline">تکثیر</span>
        </Button>
      </Tip>
    </div>
  )
}

/**
 * Store-backed detail screen - section-based commerce layout (gallery,
 * variants/pricing, description, general), deliberately different from the
 * blog's fullscreen editor. The server pass renders the seed so rows paint
 * instantly; locally created products resolve after hydration.
 */
export function ProductDetailScreen({
  productId,
  initialProduct,
}: {
  productId: string
  initialProduct: Product | null
}) {
  const live = useEditableProduct(productId)
  const product = live ?? initialProduct

  React.useEffect(() => {
    if (!product) notFound()
  }, [product])

  if (!product) return null

  return (
    // One provider for the whole screen, dialogs included. `Tip` already delays
    // on its own; the provider is what lets a neighbouring control answer
    // instantly once you've hovered one.
    <TooltipProvider delay={300}>
      <div className="flex min-h-full flex-col">
        <TopBar product={product} />
        <div className="grid flex-1 items-start gap-6 px-4 pt-4 pb-6 lg:grid-cols-12 lg:px-6 lg:pt-6">
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
            <ProductHero product={product} />
            <ProductVariants product={product} />
            <ProductDescription key={`desc-${product.id}`} product={product} />
            <ProductSeo product={product} />
            <ProductRelated product={product} />
            <ProductReviews product={product} />
            <ProductHistory product={product} />
          </div>
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-4">
            <ProductPublish product={product} />
            <ProductTaxonomy product={product} />
            <ProductShipping product={product} />
            <ProductTaxOrder product={product} />
            <ProductStockPolicy product={product} />
            <ProductMerchandising product={product} />
            <ProductChannels product={product} />
            <ProductClassFields product={product} />
            <ProductPurchaseFields product={product} />
            <ProductDanger product={product} />
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}
