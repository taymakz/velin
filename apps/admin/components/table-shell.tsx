"use client"

// Shared table shell for the list pages: header + body FlexRender loops
// around an empty-state row. Pages pass their TanStack table instance and
// keep ownership of columns, pagination and row rendering.

import * as React from "react"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

/** Structural subset of the app's table instance that the shell renders. */
type ShellTable = {
  getHeaderGroups: () => Array<{
    id: string
    headers: Array<{ id: string; isPlaceholder: boolean }>
  }>
  getRowModel: () => {
    rows: Array<{
      id: string
      original?: unknown
      getVisibleCells: () => Array<{ id: string }>
    }>
  }
  FlexRender: (props: any) => React.ReactNode
}

export function TableShell({
  table,
  emptyState,
  emptyColSpan,
  minWidth = "min-w-220",
  onRowClick,
}: {
  table: ShellTable
  emptyState: React.ReactNode
  emptyColSpan: number
  minWidth?: string
  /** Opt-in full-row click (e.g. picker tables where the row toggles).
      Clicks landing on interactive descendants (buttons, links, inputs)
      are ignored so embedded controls keep working; keyboard users keep
      the row's own button. No cursor-pointer: the pointer-cursor setting
      owns that affordance. */
  onRowClick?: (original: any) => void
}) {
  return (
    <Table variant="card" className={minWidth}>
      <TableHeader>
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow key={headerGroup.id}>
            {headerGroup.headers.map((header) => (
              <TableHead key={header.id}>
                {header.isPlaceholder ? null : (
                  <table.FlexRender header={header} />
                )}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows?.length ? (
          table.getRowModel().rows.map((row) => (
            <TableRow
              key={row.id}
              {...(onRowClick
                ? {
                    onClick: (event: React.MouseEvent) => {
                      const target = event.target as HTMLElement
                      if (
                        target.closest(
                          "button, a, input, select, textarea, [role='button'], [role='switch'], [contenteditable]"
                        )
                      )
                        return
                      onRowClick(row.original)
                    },
                  }
                : null)}
            >
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id}>
                  <table.FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          ))
        ) : (
          <TableRow>
            <TableCell colSpan={emptyColSpan} className="p-0">
              {emptyState}
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
