"use client"

import * as React from "react"
import Link from "next/link"
import { LayoutGrid, X } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogClose,
  DialogPopup,
} from "@workspace/ui/components/dialog"
import { toastManager } from "@workspace/ui/components/toast"
import { Tip } from "@workspace/ui/components/tooltip"
import { useEdgeFade } from "@workspace/ui/hooks/use-edge-fade"
import { toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

import { SectionCard, SectionGroup } from "@/components/section"

import { EmbeddedProductsTable } from "../../_components/embedded-products-table"
import { patchProduct, useEditableProductList } from "../../_data/product-store"
import type { Product } from "../../_data/products"

/** One picked product as a slider card: cover, name, brand, and a remove
    chip over the corner. */
function ProductPickCard({
  product,
  onRemove,
}: {
  product: Product
  onRemove: () => void
}) {
  return (
    <div className="relative w-36 shrink-0 overflow-hidden rounded-xl border border-border/60 bg-card">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={product.image}
        alt=""
        loading="lazy"
        className="aspect-square w-full bg-muted object-cover"
        draggable={false}
      />
      <Tip label="حذف از فهرست">
        <button
          type="button"
          aria-label={`حذف ${product.name}`}
          onClick={onRemove}
          className="bg-background-1/85 absolute end-1.5 top-1.5 grid size-6 place-items-center rounded-full text-muted-foreground backdrop-blur transition outline-none hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <X size={12} />
        </button>
      </Tip>
      <div className="flex flex-col gap-0.5 p-2.5">
          <Link
            href={`/products/${product.id}`}
            className="line-clamp-2 text-xs leading-4.5 font-medium underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
          {product.name}
        </Link>
        <span className="truncate text-xss text-muted-foreground">
          {product.brand}
        </span>
      </div>
    </div>
  )
}

/** The picked products as a horizontal rail: plain cards with a gap, scrolled
    by finger, wheel or trackpad - no carousel chrome, no visible scrollbar,
    and an edge fade only where content is actually cut off. */
function ProductPickRail({
  products,
  onRemove,
}: {
  products: Product[]
  onRemove: (product: Product) => void
}) {
  const [railRef, fades] = useEdgeFade<HTMLDivElement>()

  return (
    <div
      ref={railRef}
      className={cn(
        "no-scrollbar flex gap-3 overflow-x-auto p-4",
        fades.start && fades.end && "scroll-fade-x",
        fades.start && !fades.end && "scroll-fade-start",
        !fades.start && fades.end && "scroll-fade-end"
      )}
    >
      {products.map((product) => (
        <ProductPickCard
          key={product.id}
          product={product}
          onRemove={() => onRemove(product)}
        />
      ))}
    </div>
  )
}

/**
 * The fullscreen cross-sell picker. It is the products list itself - the same
 * search, the same filter bar, the same card/table views - hosted in a dialog
 * and switched into picker mode, so «انتخاب محصول» behaves exactly like the
 * page the seller already knows instead of a second, weaker search of its own.
 */
function RelationPickerDialog({
  owner,
  open,
  onOpenChange,
  ids,
  onChange,
  title,
  description,
}: {
  owner: Product
  open: boolean
  onOpenChange: (open: boolean) => void
  ids: string[]
  onChange: (next: string[]) => void
  title: string
  description: string
}) {
  const all = useEditableProductList()
  const byId = React.useMemo(() => new Map(all.map((p) => [p.id, p])), [all])

  // The pick is a local draft for as long as the dialog is open. Writing to the
  // store on every tap re-rendered the whole product page behind the dialog and
  // rewrote localStorage each time, which is what made a tap feel half a second
  // late; the store now sees one write, when the dialog closes.
  const [draft, setDraft] = React.useState<string[]>(ids)
  const draftRef = React.useRef(draft)
  // Latest-value ref, written after commit, so `toggle` never changes identity -
  // an unstable handler would re-render every card in the grid on each pick.
  React.useEffect(() => {
    draftRef.current = draft
  })
  const selectedIds = React.useMemo(() => new Set(draft), [draft])

  // Every open is a fresh session: the embedded list remounts (so last time's
  // search, filters and page never leak into the next pick) and the draft
  // restarts from what is actually stored.
  const [session, setSession] = React.useState(0)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setDraft(ids)
      setSession((count) => count + 1)
    }
  }

  const toggle = React.useCallback((product: Product) => {
    const picked = draftRef.current.includes(product.id)
    setDraft((prev) =>
      picked ? prev.filter((id) => id !== product.id) : [...prev, product.id]
    )
    toastManager.add({ title: picked ? "حذف شد" : "اضافه شد", type: "success" })
  }, [])

  // The one store write, in the close path - the close button, Escape and the
  // backdrop all land here. An untouched draft writes nothing.
  const wasOpenRef = React.useRef(open)
  React.useEffect(() => {
    const was = wasOpenRef.current
    wasOpenRef.current = open
    if (!was || open) return
    const next = draftRef.current
    const unchanged =
      next.length === ids.length && next.every((id, index) => id === ids[index])
    if (!unchanged) onChange(next)
  }, [open, ids, onChange])

  // One stable selection object: the table rebuilds its columns when this
  // changes, which is correct only when the picks themselves changed.
  const selection = React.useMemo(
    () => ({ selectedIds, onToggle: toggle, excludeIds: [owner.id] }),
    [selectedIds, toggle, owner.id]
  )

  const chosen = draft
    .map((id) => byId.get(id))
    .filter((p): p is Product => p !== undefined)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup fullScreen showCloseButton={false} dir="rtl">
        <div className="flex items-center gap-2 border-b p-4">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-medium">{title}</h2>
            <p className="truncate text-xs text-muted-foreground">
              {description}
            </p>
          </div>
          <div className="ms-auto flex shrink-0 items-center gap-2">
            <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
              {toFaNumber(draft.length)} انتخاب
            </span>
            <DialogClose
              render={<Button variant="ghost" size="sm" type="button" />}
            >
              بستن
            </DialogClose>
          </div>
        </div>

        {/* Always on screen at a fixed height: the first pick must not shove
            the list down, so the empty rail says so instead of collapsing. */}
        <div className="flex min-h-14 flex-wrap items-center gap-2 border-b bg-muted/30 px-4 py-2.5">
          {chosen.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              محصولی انتخاب نشده است.
            </p>
          ) : (
            chosen.map((product) => (
              <span
                key={product.id}
                className="inline-flex h-8 max-w-64 items-center gap-1.5 rounded-full border bg-card ps-3 pe-1 text-xs"
              >
                <span className="truncate">{product.name}</span>
                <Tip label="برداشتن از انتخاب">
                  <button
                    type="button"
                    aria-label={`حذف ${product.name}`}
                    onClick={() => toggle(product)}
                    className="grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground transition outline-none hover:bg-muted hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <X size={12} />
                  </button>
                </Tip>
              </span>
            ))
          )}
        </div>

        <EmbeddedProductsTable session={session} selection={selection} />
      </DialogPopup>
    </Dialog>
  )
}

function RelationPicker({
  owner,
  title,
  description,
  ids,
  field,
  emptyText,
}: {
  owner: Product
  title: string
  description: string
  ids: string[]
  field: "relatedIds" | "upsellIds"
  emptyText: string
}) {
  const all = useEditableProductList()
  const byId = React.useMemo(() => new Map(all.map((p) => [p.id, p])), [all])
  const [open, setOpen] = React.useState(false)

  const update = React.useCallback(
    (next: string[]) => {
      patchProduct(owner.id, { [field]: next })
    },
    [owner.id, field]
  )

  const picked = ids
    .map((id) => byId.get(id))
    .filter((p): p is Product => p !== undefined)

  return (
    <SectionGroup
      title={title}
      description={description}
      action={
        <Button
          leadingIcon={LayoutGrid}
          variant="outline"
          size="sm"
          onClick={() => setOpen(true)}
        >
          افزودن
        </Button>
      }
    >
      <SectionCard>
        {picked.length === 0 ? (
          <p className="flex min-h-28 items-center justify-center p-6 text-center text-sm text-muted-foreground">
            {emptyText}
          </p>
        ) : (
          <ProductPickRail
            products={picked}
            onRemove={(product) => {
              update(ids.filter((x) => x !== product.id))
              toastManager.add({ title: "حذف شد", type: "success" })
            }}
          />
        )}
      </SectionCard>

      <RelationPickerDialog
        owner={owner}
        open={open}
        onOpenChange={setOpen}
        ids={ids}
        title={title}
        description={description}
        onChange={update}
      />
    </SectionGroup>
  )
}

/** Cross-sell: related products and upgrade suggestions. */
export function ProductRelated({ product }: { product: Product }) {
  return (
    <>
      <RelationPicker
        owner={product}
        title="محصولات مرتبط"
        description="در صفحه محصول زیر «همراه بخرید» نمایش داده می‌شوند."
        ids={product.relatedIds}
        field="relatedIds"
        emptyText="هنوز محصول مرتبطی انتخاب نشده است."
      />
      <RelationPicker
        owner={product}
        title="پیشنهاد ارتقا"
        description="جایگزین‌های بهتر برای ترغیب به خرید بالاتر."
        ids={product.upsellIds}
        field="upsellIds"
        emptyText="هنوز پیشنهاد ارتقایی انتخاب نشده است."
      />
    </>
  )
}
