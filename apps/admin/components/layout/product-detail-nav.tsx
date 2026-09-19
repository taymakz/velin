"use client"

import Link from "next/link"

import { SidebarDrillDownNav } from "@/components/drill-down-nav"
import { useEditableProduct } from "@/app/(app)/products/_data/product-store"
import {
  productStatusDotClass,
  productStatusLabels,
} from "@/app/(app)/products/_data/products"

/** Sidebar header for one product's detail page - mirrors UserDetailNav:
    cover image, Persian title (single line) and live status, plus a back
    row to the products list. Single page, so no tabs below it. */
export function ProductDetailNav({ productId }: { productId: string }) {
  const product = useEditableProduct(productId)

  return (
    <>
      {product ? (
        <div className="px-4 pt-2 pb-2">
          <Link
            href={`/products/${productId}`}
            className="flex min-w-0 items-center gap-2.5 rounded-lg p-1 transition-colors outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.image}
              alt=""
              loading="lazy"
              draggable={false}
              className="size-9 shrink-0 rounded-lg bg-muted object-cover"
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="line-clamp-1 text-sm font-medium text-sidebar-foreground">
                {product.name}
              </span>
              <span className="flex items-center gap-1 text-xs text-sidebar-foreground/60">
                <span
                  aria-hidden="true"
                  className={`size-1.5 shrink-0 rounded-full ${productStatusDotClass[product.status]}`}
                />
                {productStatusLabels[product.status]}
              </span>
            </span>
          </Link>
        </div>
      ) : null}
      <SidebarDrillDownNav
        sections={[]}
        back={{ href: "/products", label: "بازگشت به محصولات" }}
        showGroupLabels
      />
    </>
  )
}
