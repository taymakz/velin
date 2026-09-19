"use client"

import { useState } from "react"
import { Export2 } from "reicon-react"

import { Button } from "@workspace/ui/components/button"
import { toFaNumber } from "@workspace/ui/lib/format"

import type { User } from "../_data/users"
import { ExportUsersDialog } from "./export-users-dialog"

export function ExportUsersButton({
  filteredRows,
  pageRows,
  fused = false,
}: {
  filteredRows?: User[]
  pageRows?: User[]
  /** Rendered fused inside a ButtonGroup (a separator follows): square the
      trailing corner and drop its border - the separator is the divider. */
  fused?: boolean
}) {
  const [open, setOpen] = useState(false)
  const count = filteredRows?.length

  return (
    <>
      <Button
        variant="outline"
        leadingIcon={Export2}
        className={fused ? "rounded-e-none! border-e-0!" : undefined}
        onClick={() => setOpen(true)}
        disabled={count === 0}
        aria-label={
          count !== undefined
            ? `خروجی ${toFaNumber(count)} کاربر فیلترشده`
            : "خروجی کاربران"
        }
      >
        خروجی{" "}
        {count !== undefined && (
          <span className="text-xs text-muted-foreground tabular-nums">
            ({toFaNumber(count)})
          </span>
        )}
      </Button>
      <ExportUsersDialog
        open={open}
        onOpenChange={setOpen}
        filteredRows={filteredRows}
        pageRows={pageRows}
      />
    </>
  )
}
