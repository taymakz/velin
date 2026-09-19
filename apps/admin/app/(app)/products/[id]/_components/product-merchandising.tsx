"use client"

import * as React from "react"
import { Check, Plus, X } from "lucide-react"

import { Input } from "@workspace/ui/components/input"
import { toastManager } from "@workspace/ui/components/toast"
import { Tip } from "@workspace/ui/components/tooltip"
import { cn } from "@workspace/ui/lib/utils"

import { SectionCard, SectionGroup } from "@/components/section"

import { patchProduct } from "../../_data/product-store"
import {
  PRODUCT_BADGES,
  PRODUCT_COLLECTIONS,
  type Product,
  type ProductBadge,
} from "../../_data/products"

/** One tappable chip used by both the badge and the collection pickers. A chip
    that needs explaining (a badge's meaning) gets a tooltip; one that is its own
    label (a collection name) stays plain. */
function ToggleChip({
  active,
  label,
  tip,
  onClick,
}: {
  active: boolean
  label: string
  tip?: string
  onClick: () => void
}) {
  const chip = (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        active
          ? "border-primary/40 bg-primary/10 text-primary"
          : "border-border text-muted-foreground hover:text-foreground"
      )}
    >
      {active ? <Check size={12} /> : <Plus size={12} />}
      {label}
    </button>
  )
  return tip ? <Tip label={tip}>{chip}</Tip> : chip
}

/** Free-form seller tags: type, press Enter (or comma) and it becomes a chip. */
function TagEditor({ product }: { product: Product }) {
  const [draft, setDraft] = React.useState("")

  const add = () => {
    const value = draft.trim()
    if (!value) return
    if (product.tags.includes(value)) {
      setDraft("")
      return
    }
    patchProduct(product.id, { tags: [...product.tags, value] })
    setDraft("")
  }

  const remove = (tag: string) =>
    patchProduct(product.id, {
      tags: product.tags.filter((item) => item !== tag),
    })

  return (
    <div className="flex flex-col gap-2 p-4">
      <span className="text-sm font-medium">برچسب‌ها</span>
      <span className="text-xs text-muted-foreground">
        جست‌وجوی فروشگاه روی این واژه‌ها هم می‌گردد.
      </span>
      <Input
        value={draft}
        onChange={(event) => {
          // A comma ends the tag, so «ارسال رایگان,» works like Enter.
          const value = event.target.value
          if (value.endsWith(",")) {
            setDraft(value.slice(0, -1))
            const tag = value.slice(0, -1).trim()
            if (tag && !product.tags.includes(tag)) {
              patchProduct(product.id, { tags: [...product.tags, tag] })
            }
            setDraft("")
            return
          }
          setDraft(value)
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault()
            add()
          }
        }}
        onBlur={add}
        placeholder="برچسب تازه…"
        aria-label="افزودن برچسب"
        className="h-9"
      />
      {product.tags.length === 0 ? (
        <span className="text-xs text-muted-foreground">
          هنوز برچسبی ثبت نشده است.
        </span>
      ) : (
        <span className="flex flex-wrap gap-1.5">
          {product.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs"
            >
              {tag}
              <Tip label="حذف برچسب">
                <button
                  type="button"
                  aria-label={`حذف برچسب ${tag}`}
                  onClick={() => remove(tag)}
                  className="text-muted-foreground transition hover:text-destructive"
                >
                  <X size={12} />
                </button>
              </Tip>
            </span>
          ))}
        </span>
      )}
    </div>
  )
}

/**
 * Merchandising: the badges a card wears, the free-form tags search matches on
 * and the curated shelves the product is filed into.
 */
export function ProductMerchandising({ product }: { product: Product }) {
  const toggleBadge = (badge: ProductBadge) => {
    const active = product.badges.includes(badge)
    patchProduct(product.id, {
      badges: active
        ? product.badges.filter((item) => item !== badge)
        : [...product.badges, badge],
    })
  }

  const toggleCollection = (collection: string) => {
    const active = product.collections.includes(collection)
    patchProduct(product.id, {
      collections: active
        ? product.collections.filter((item) => item !== collection)
        : [...product.collections, collection],
    })
    toastManager.add({
      title: active ? "از مجموعه حذف شد" : "به مجموعه اضافه شد",
      type: "success",
    })
  }

  return (
    <SectionGroup
      title="برچسب، مجموعه و نشان"
      description="چیزی که کارت محصول در فروشگاه با آن دیده می‌شود."
    >
      <SectionCard>
        <div className="flex flex-col gap-2 p-4">
          <span className="text-sm font-medium">نشان‌ها</span>
          <span className="flex flex-wrap gap-1.5">
            {PRODUCT_BADGES.map((badge) => (
              <ToggleChip
                key={badge.id}
                active={product.badges.includes(badge.id)}
                label={badge.label}
                tip={badge.description}
                onClick={() => toggleBadge(badge.id)}
              />
            ))}
          </span>
        </div>
        <div className="flex flex-col gap-2 p-4">
          <span className="text-sm font-medium">مجموعه‌ها</span>
          <span className="flex flex-wrap gap-1.5">
            {PRODUCT_COLLECTIONS.map((collection) => (
              <ToggleChip
                key={collection}
                active={product.collections.includes(collection)}
                label={collection}
                onClick={() => toggleCollection(collection)}
              />
            ))}
          </span>
        </div>
        <TagEditor product={product} />
      </SectionCard>
    </SectionGroup>
  )
}
