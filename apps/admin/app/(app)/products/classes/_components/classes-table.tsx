"use client"

import * as React from "react"
import { Box, Cloud, Truck } from "reicon-react"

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

import {
  deleteProductClass,
  useClassRegistry,
  type EditableProductClass,
} from "../../_data/class-store"
import {
  useVariantRegistry,
  variantBadgeLabel,
  type EditableVariant,
} from "../../_data/variant-store"
import {
  ClassFormDialog,
  CreateClassButton,
} from "../../_components/create-class-button"
import { RegistryRowMenu } from "../../_components/row-actions-menu"
import { RegistryTableHeader } from "../../_components/registry-table-header"

function FulfilmentBadge({
  fulfilment,
}: {
  fulfilment: EditableProductClass["fulfilment"]
}) {
  const label =
    fulfilment === "physical"
      ? "فیزیکی"
      : fulfilment === "digital"
        ? "دیجیتال"
        : "فیزیکی + دیجیتال"
  return (
    <Badge variant="secondary">
      {fulfilment !== "digital" && <Truck size={12} />}
      {fulfilment !== "physical" && <Cloud size={12} />}
      {label}
    </Badge>
  )
}

/** Three-dot row menu: edit opens the class form, delete asks for a confirm. */
function ClassRowActions({ cls }: { cls: EditableProductClass }) {
  const [editOpen, setEditOpen] = React.useState(false)
  const [confirmOpen, setConfirmOpen] = React.useState(false)

  return (
    <>
      <RegistryRowMenu
        label="اقدام‌های کلاس"
        onEdit={() => setEditOpen(true)}
        onDelete={() => setConfirmOpen(true)}
      />

      <ClassFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initial={cls}
      />

      <DeleteConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`حذف «${cls.name}»؟`}
        description="این کلاس از فهرست حذف می‌شود؛ محصولات به آن وصل نمی‌مانند."
        confirmLabel="حذف کلاس"
        onConfirm={() => {
          deleteProductClass(cls.id)
          toastManager.add({
            title: `کلاس «${cls.name}» حذف شد`,
            type: "success",
          })
        }}
      />
    </>
  )
}

/**
 * Badge labels for the «تنوع‌ها» cell - one per variant the class was built
 * from. Independently picked axes stay apart («رنگ», «سایز»), while a
 * combination the admin explicitly built stays a single entry («رنگ + سایز»).
 */
function axisBadgeLabels(
  cls: EditableProductClass,
  variants: EditableVariant[]
): string[] {
  const byId = new Map(variants.map((variant) => [variant.id, variant]))
  const labels = cls.variantIds
    .map((id) => byId.get(id))
    .filter((variant): variant is EditableVariant => variant !== undefined)
    .map((variant) => variantBadgeLabel(variant, variants))
  // Rows whose variants have since been deleted fall back to the plain axes,
  // so the cell still describes what the class varies on.
  if (labels.length > 0) return labels
  return cls.optionGroups.map((axis) => axis.name)
}

/** The «تنوع‌ها» cell: one badge per picked variant. */
function VariantBadges({
  cls,
  variants,
}: {
  cls: EditableProductClass
  variants: EditableVariant[]
}) {
  const labels = axisBadgeLabels(cls, variants)
  if (labels.length === 0) {
    return (
      <span className="text-xs text-muted-foreground opacity-70">
        بدون تنوع
      </span>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {labels.map((label) => (
        <Badge key={label} variant="outline" className="whitespace-nowrap">
          {label}
        </Badge>
      ))}
    </div>
  )
}

/** Flat list of the class registry - seeded classes plus locally created ones. */
export function ClassesTable() {
  const classes = useClassRegistry()
  const variants = useVariantRegistry()

  return (
    <Table variant="card">
      <RegistryTableHeader columns={["کلاس", "نوع ارسال", "تنوع‌ها"]} />
      <TableBody>
        {classes.length === 0 ? (
          <TableEmpty colSpan={4}>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Box size={16} />
              </EmptyMedia>
              <EmptyTitle>کلاسی یافت نشد.</EmptyTitle>
              <EmptyDescription>
                با دکمه‌ی «کلاس جدید» اولین خانواده محصول را بسازید.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <CreateClassButton />
            </EmptyContent>
          </TableEmpty>
        ) : (
          classes.map((cls) => (
            <TableRow key={cls.id}>
              <TableCell>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex items-center gap-1.5">
                    <span className="text-sm font-medium">{cls.name}</span>
                    {cls.custom && <Badge variant="outline">جدید</Badge>}
                  </span>
                  <span className="line-clamp-1 max-w-72 text-xs text-muted-foreground">
                    {cls.description}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <FulfilmentBadge fulfilment={cls.fulfilment} />
              </TableCell>
              <TableCell>
                <VariantBadges cls={cls} variants={variants} />
              </TableCell>
              <TableCell>
                <ClassRowActions cls={cls} />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )
}
