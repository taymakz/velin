"use client"

import {
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

/**
 * Header row shared by the registry tables - classes, variants and categories
 * all list a label per column plus the trailing `w-px` cell that the row-actions
 * menu sits in.
 */
export function RegistryTableHeader({ columns }: { columns: string[] }) {
  return (
    <TableHeader>
      <TableRow>
        {columns.map((column) => (
          <TableHead key={column}>{column}</TableHead>
        ))}
        <TableHead className="w-px" />
      </TableRow>
    </TableHeader>
  )
}
