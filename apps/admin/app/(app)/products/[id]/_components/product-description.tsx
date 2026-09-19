"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { KEYS, type Value } from "platejs"

import { RichEditor } from "@/components/rich-editor/rich-editor"
import type { EditorViewMode } from "@/components/rich-editor/rich-editor-toolbar"

import { useDebouncedCallback } from "@workspace/ui/hooks/use-debounced-callback"
import { useTimeAgo } from "@workspace/ui/hooks/use-time-ago"
import { Textarea } from "@workspace/ui/components/textarea"
import { toastManager } from "@workspace/ui/components/toast"
import { toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

import { SectionCard, SectionGroup } from "@/components/section"

import { patchProduct } from "../../_data/product-store"
import type { Product } from "../../_data/products"

const EMPTY_DOC = [{ type: KEYS.p, children: [{ text: "" }] }] as Value

function countWords(value: Value): number {
  let words = 0
  const visit = (nodes: unknown): void => {
    if (!Array.isArray(nodes)) return
    for (const node of nodes) {
      if (typeof node !== "object" || node === null) continue
      const record = node as Record<string, unknown>
      if (typeof record.text === "string") {
        words += record.text.trim().split(/\s+/).filter(Boolean).length
      }
      visit(record.children)
    }
  }
  visit(value)
  return words
}

/** Escape closes an active overlay (fullscreen editor). */
function useEscapeToExit(active: boolean, onExit: () => void) {
  React.useEffect(() => {
    if (!active) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onExit()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [active, onExit])
}

/** Locks the page scroll while an active overlay is up. */
function useBodyScrollLock(active: boolean) {
  React.useEffect(() => {
    if (!active) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [active])
}

/** Product description - the shared platejs editor in a section card,
    autosaved with a debounce, fullscreen through a portal. */
export function ProductDescription({ product }: { product: Product }) {
  const [view, setView] = React.useState<EditorViewMode>("edit")
  const [fullscreen, setFullscreen] = React.useState(false)
  const [doc, setDoc] = React.useState<Value>(product.description ?? EMPTY_DOC)
  const [dirty, setDirty] = React.useState(false)
  const [lastSavedAt, setLastSavedAt] = React.useState<Date | null>(null)
  // Null-safe: only read when a save actually happened.
  const savedAgo = useTimeAgo(lastSavedAt ?? new Date(), {
    updateInterval: 10_000,
  })

  const save = React.useCallback(
    (value: Value) => {
      patchProduct(product.id, { description: value })
      setLastSavedAt(new Date())
      setDirty(false)
    },
    [product.id]
  )
  const debouncedSave = useDebouncedCallback(save, { delay: 1000 })

  const handleChange = (value: Value) => {
    setDoc(value)
    setDirty(true)
    debouncedSave.call(value)
  }

  useEscapeToExit(fullscreen, () => setFullscreen(false))
  useBodyScrollLock(fullscreen)

  const stats = (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
      <span>{toFaNumber(countWords(doc))} کلمه</span>
      <span className="inline-flex items-center gap-1.5">
        <span
          className={cn(
            "size-1.5 rounded-full",
            dirty ? "bg-amber-500" : "bg-emerald-500"
          )}
        />
        {dirty
          ? "در حال نوشتن…"
          : lastSavedAt
            ? `ذخیره شد ${savedAgo ?? ""}`
            : "بدون تغییر"}
      </span>
    </div>
  )

  return (
    <SectionGroup
      title="توضیحات"
      description="چکیده کوتاه برای کارت‌ها و فهرست‌ها، و معرفی کامل برای صفحه فروشگاه."
    >
      <SectionCard>
        <div className="flex flex-col gap-1.5 border-b border-border/60 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">توضیح کوتاه</span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {toFaNumber(product.shortDescription.trim().length)} /{" "}
              {toFaNumber(160)}
            </span>
          </div>
          <Textarea
            key={`short-${product.id}-${product.shortDescription}`}
            defaultValue={product.shortDescription}
            rows={2}
            maxLength={160}
            placeholder="یک خط برای کارت محصول…"
            aria-label="توضیح کوتاه"
            onBlur={(event) => {
              const value = event.target.value.trim()
              if (value === product.shortDescription) return
              patchProduct(product.id, { shortDescription: value })
              toastManager.add({
                title: "توضیح کوتاه ذخیره شد",
                type: "success",
              })
            }}
          />
        </div>
        <RichEditor
          key={`${product.id}-desc`}
          value={doc}
          onChange={handleChange}
          view={view}
          onViewChange={setView}
          fullscreen={fullscreen}
          onToggleFullscreen={() => setFullscreen((v) => !v)}
          placeholder="توضیحات محصول را بنویسید…"
        />
        <div className="border-t border-border/60 px-4 py-2.5">{stats}</div>
      </SectionCard>

      {fullscreen && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed inset-0 z-50 flex min-h-0 flex-col bg-background-1">
              <div className="flex min-h-0 flex-1 flex-col">
                <RichEditor
                  key={`${product.id}-desc-full`}
                  value={doc}
                  onChange={handleChange}
                  view={view}
                  onViewChange={setView}
                  fullscreen
                  onToggleFullscreen={() => setFullscreen(false)}
                  bare
                />
              </div>
              <div className="flex shrink-0 items-center gap-3 border-t border-border/60 px-4 py-1.5">
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                  {product.name}
                </span>
                {stats}
              </div>
            </div>,
            document.body
          )
        : null}
    </SectionGroup>
  )
}
