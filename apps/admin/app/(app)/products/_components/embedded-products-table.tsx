"use client"

import * as React from "react"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { Spinner } from "@workspace/ui/components/spinner"

import { ProductsTable, type ProductsTableSelection } from "./products-table"

/** The fullscreen-dialog host for the embedded products list - the same
    picker the orders product-picker and the related-products dialogs host:
    a scroll area with the table inside, and a local Suspense boundary so the
    list's first-mount suspension can't fall back to the workspace boot
    splash. `session` remounts the table (fresh scroll, cleared internal
    state) whenever the host opens a new picking session. */
export function EmbeddedProductsTable({
  session,
  selection,
}: {
  session: number
  selection: ProductsTableSelection
}) {
  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="p-4">
        {/* Table first: a fullscreen dialog is wide, and rows/cards tap into
            the variant dialog. */}
        <React.Suspense
          fallback={
            <div
              role="status"
              aria-label="در حال بارگذاری محصولات"
              className="flex min-h-64 items-center justify-center p-8"
            >
              <Spinner className="size-6 text-muted-foreground" />
            </div>
          }
        >
          <ProductsTable key={session} embedded selection={selection} />
        </React.Suspense>
      </div>
    </ScrollArea>
  )
}
