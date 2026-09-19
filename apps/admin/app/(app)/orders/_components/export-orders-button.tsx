"use client"

import { useState } from "react"
import { Export2 } from "reicon-react"

import { Button } from "@workspace/ui/components/button"
import { toFaNumber } from "@workspace/ui/lib/format"

import type { Order } from "../_data/orders"
import { ExportOrdersDialog } from "./export-orders-dialog"

export function ExportOrdersButton({
  filteredRows,
  pageRows,
  fused = false,
}: {
  filteredRows?: Order[]
  pageRows?: Order[]
  /** Rendered fused inside a ButtonGroup (a separator follows): square the
      trailing corner and drop its border - the separator is the divider. */
  fused?: boolean
}) {
  const [open, setOpen] = useState(false)
  const count = filteredRows?.length

  return (
    <>
      <Button
        leadingIcon={Export2}
        variant="outline"
        className={fused ? "rounded-e-none! border-e-0!" : undefined}
        onClick={() => setOpen(true)}
        disabled={count === 0}
        aria-label={
          count !== undefined
            ? `خروجی ${toFaNumber(count)} سفارش فیلترشده`
            : "خروجی سفارش‌ها"
        }
      >
        خروجی{" "}
        {count !== undefined && (
          <span className="text-xs text-muted-foreground tabular-nums">
            ({toFaNumber(count)})
          </span>
        )}
      </Button>
      <ExportOrdersDialog
        open={open}
        onOpenChange={setOpen}
        filteredRows={filteredRows}
        pageRows={pageRows}
      />
    </>
  )
}
