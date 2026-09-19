"use client"

import * as React from "react"
import { Box } from "reicon-react"

import { Badge } from "@workspace/ui/components/badge"
import { DeleteConfirmDialog } from "@workspace/ui/components/delete-confirm-dialog"
import {
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { toastManager } from "@workspace/ui/components/toast"
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableRow,
} from "@workspace/ui/components/table"

import { VARIANT_CONTROL_LABELS } from "../../_data/product-classes"
import {
  VARIANT_MODE_LABELS,
  deleteVariant,
  useVariantRegistry,
  type EditableVariant,
} from "../../_data/variant-store"
import { ControlPreview } from "../../_components/option-visuals"
import { RegistryRowMenu } from "../../_components/row-actions-menu"
import {
  CreateVariantButton,
  VariantDialog,
} from "../../_components/variant-dialog"
import { RegistryTableHeader } from "../../_components/registry-table-header"

function VariantRowActions({ variant }: { variant: EditableVariant }) {
  const [editOpen, setEditOpen] = React.useState(false)
  const [confirmOpen, setConfirmOpen] = React.useState(false)

  return (
    <>
      <RegistryRowMenu
        label="اقدام‌های تنوع"
        onEdit={() => setEditOpen(true)}
        onDelete={() => setConfirmOpen(true)}
        deleteDisabled={!variant.custom}
      />

      <VariantDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initial={variant}
      />

      <DeleteConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`حذف «${variant.name}»؟`}
        description={
          "این تنوع از فهرست حذف می‌شود؛ کلاس‌هایی که از آن استفاده می‌کنند دست‌نخورده باقی می‌مانند."
        }
        confirmLabel="حذف تنوع"
        onConfirm={() => {
          deleteVariant(variant.id)
          toastManager.add({
            title: `تنوع «${variant.name}» حذف شد`,
            type: "success",
          })
        }}
      />
    </>
  )
}

/** Flat list of the variant registry - solo axes and combinations. */
export function VariantsTable() {
  const variants = useVariantRegistry()

  return (
    <Table variant="card">
      <RegistryTableHeader columns={["تنوع", "حالت", "نوع انتخابی"]} />
      <TableBody>
        {variants.length === 0 ? (
          <TableEmpty colSpan={4}>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Box size={16} />
              </EmptyMedia>
              <EmptyTitle>تنوعی یافت نشد.</EmptyTitle>
              <EmptyDescription>
                با دکمه‌ی «تنوع جدید» اولین محور تنوع را بسازید.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <CreateVariantButton />
            </EmptyContent>
          </TableEmpty>
        ) : (
          variants.map((variant) => (
            <TableRow key={variant.id}>
              <TableCell>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex items-center gap-1.5">
                    <span className="text-sm font-medium">{variant.name}</span>
                    {variant.custom && <Badge variant="outline">جدید</Badge>}
                  </span>
                  <span
                    dir="ltr"
                    className="text-right font-mono text-xss text-muted-foreground"
                  >
                    {variant.slug}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <Badge
                  variant={
                    variant.mode === "combination" ? "secondary" : "outline"
                  }
                >
                  {VARIANT_MODE_LABELS[variant.mode]}
                </Badge>
              </TableCell>
              <TableCell>
                <span
                  className="inline-flex items-center"
                  title={VARIANT_CONTROL_LABELS[variant.control]}
                >
                  <span className="sr-only">
                    {VARIANT_CONTROL_LABELS[variant.control]}
                  </span>
                  <ControlPreview control={variant.control} />
                </span>
              </TableCell>
              <TableCell>
                <VariantRowActions variant={variant} />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )
}
