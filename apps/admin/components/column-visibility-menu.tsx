"use client"

import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { Tip } from "@workspace/ui/components/tooltip"

/** Structural subset of the table instance this menu needs. */
type ColumnTable = {
  getAllColumns: () => Array<{
    id: string
    getCanHide: () => boolean
    getIsVisible: () => boolean
    toggleVisibility: (visible: boolean) => void
  }>
}

/**
 * The «ستون‌ها» control shared by the posts and the products toolbar: a
 * ghost pill segment living inside the toolbar's bordered pill wrapper,
 * opening a checkbox menu over every hideable column. Both toolbars render
 * it only in table view, where the columns exist.
 */
export function ColumnVisibilityMenu({
  table,
  columnLabels,
}: {
  table: ColumnTable
  columnLabels: Record<string, string>
}) {
  return (
    <DropdownMenu>
      <Tip label="نمایش و پنهان‌سازی ستون‌ها" side="bottom">
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              className="rounded-s-none! border-s-0! border-input-border"
            />
          }
        >
          ستون‌ها
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent align="end">
        {table.getAllColumns().flatMap((column) =>
          column.getCanHide()
            ? [
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={column.getIsVisible()}
                  onCheckedChange={(value) => column.toggleVisibility(!!value)}
                >
                  {columnLabels[column.id] ?? column.id}
                </DropdownMenuCheckboxItem>,
              ]
            : []
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
