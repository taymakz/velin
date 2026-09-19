"use client"

import * as React from "react"
import { RefreshCcw } from "lucide-react"

import {
  ResponsiveAlertDialog,
  ResponsiveAlertDialogAction,
  ResponsiveAlertDialogCancel,
  ResponsiveAlertDialogContent,
  ResponsiveAlertDialogDescription,
  ResponsiveAlertDialogFooter,
  ResponsiveAlertDialogHeader,
  ResponsiveAlertDialogMedia,
  ResponsiveAlertDialogTitle,
} from "@workspace/ui/components/responsive-alert-dialog"
import { toastManager } from "@workspace/ui/components/toast"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"

import { SectionCard, SectionGroup, SectionRow } from "@/components/section"

import { categoryPath, useCategoryRegistry } from "../../_data/category-store"
import { useBrandRegistry } from "../../_data/brand-store"
import { useClassRegistry } from "../../_data/class-store"
import type { ProductClassId } from "../../_data/product-classes"
import { findProductClass } from "../../_data/product-classes"
import { patchProduct } from "../../_data/product-store"
import { SearchSelect } from "../../_components/search-select"
import { freshVariantsForClass, type Product } from "../../_data/products"

/** Category, brand and class - changing the class rebuilds the
    combinations, so it confirms first. */
export function ProductTaxonomy({ product }: { product: Product }) {
  const categories = useCategoryRegistry()
  const brands = useBrandRegistry()
  const classes = useClassRegistry()
  const [classConfirm, setClassConfirm] = React.useState<ProductClassId | null>(
    null
  )

  const selectedCategory = categories.find((c) => c.name === product.category)
  const selectedBrand = brands.find((b) => b.name === product.brand)
  const selectedClass = classes.find((c) => c.id === product.classId)

  const applyClass = (classId: ProductClassId) => {
    const variants = freshVariantsForClass(
      product.id,
      product.sku,
      product.price || 500_000,
      classId
    )
    patchProduct(product.id, {
      classId,
      pricingMode:
        (findProductClass(classId)?.optionGroups.length ?? 0) > 0
          ? "variable"
          : "simple",
      variants,
      price:
        variants.length > 0
          ? Math.min(...variants.map((v) => v.price))
          : product.price,
      stock: variants.reduce((sum, v) => sum + v.stock, 0),
      salePrice: null,
    })
    toastManager.add({
      title: "کلاس تغییر کرد و ترکیب‌ها ساخته شدند",
      type: "success",
    })
    setClassConfirm(null)
  }

  return (
    <>
      <SectionGroup
        title="دسته‌بندی، برند و کلاس"
        description="تغییر کلاس ترکیب‌ها را از نو می‌سازد."
      >
        <SectionCard>
          <div className="space-y-4 p-4">
            <SearchSelect
              id="product-category"
              items={categories.map((category) => ({
                id: category.id,
                label: categoryPath(category.id)
                  .map((c) => c.name)
                  .join(" / "),
              }))}
              value={
                selectedCategory
                  ? { id: selectedCategory.id, label: selectedCategory.name }
                  : null
              }
              onChange={(item) => {
                const next = categories.find((c) => c.id === item?.id)
                if (next && next.name !== product.category) {
                  patchProduct(product.id, { category: next.name })
                  toastManager.add({
                    title: "دسته‌بندی ذخیره شد",
                    type: "success",
                  })
                }
              }}
              placeholder="جستجو و انتخاب دسته‌بندی…"
              emptyText="دسته‌ای یافت نشد."
            />
            <SearchSelect
              id="product-brand"
              items={[
                { id: "__none", label: "بدون برند" },
                ...brands.map((brand) => ({ id: brand.id, label: brand.name })),
              ]}
              value={
                selectedBrand
                  ? { id: selectedBrand.id, label: selectedBrand.name }
                  : { id: "__none", label: "بدون برند" }
              }
              onChange={(item) => {
                const next =
                  !item || item.id === "__none"
                    ? ""
                    : (brands.find((b) => b.id === item.id)?.name ?? "")
                if (next !== product.brand) {
                  patchProduct(product.id, { brand: next })
                  toastManager.add({ title: "برند ذخیره شد", type: "success" })
                }
              }}
              placeholder="جستجو و انتخاب برند…"
              emptyText="برندی یافت نشد."
            />
            <SearchSelect
              id="product-class"
              items={classes.map((cls) => ({ id: cls.id, label: cls.name }))}
              value={
                selectedClass
                  ? { id: selectedClass.id, label: selectedClass.name }
                  : null
              }
              onChange={(item) => {
                if (item && item.id !== product.classId)
                  setClassConfirm(item.id as ProductClassId)
              }}
              placeholder="جستجو و انتخاب کلاس…"
              emptyText="کلاسی یافت نشد."
            />
            {selectedClass ? (
              <p className="text-xs leading-5 text-muted-foreground">
                {selectedClass.description}
              </p>
            ) : null}
          </div>
        </SectionCard>
      </SectionGroup>

      <SectionGroup title="آمار">
        <SectionCard>
          <SectionRow label="بازدید">
            <span className="text-sm tabular-nums">
              {toFaNumber(product.views)}
            </span>
          </SectionRow>
          <SectionRow label="فروش">
            <span className="text-sm tabular-nums">
              {toFaNumber(product.sales)} عدد
            </span>
          </SectionRow>
          <SectionRow label="امتیاز">
            <span className="text-sm tabular-nums">
              {toFaNumber(product.rating)} از {toFaNumber(product.reviews)}{" "}
              دیدگاه
            </span>
          </SectionRow>
          <SectionRow label="ایجاد / به‌روزرسانی">
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatDate(product.createdAt, "yyyy/MM/dd")} ·{" "}
              {formatDate(product.updatedAt, "yyyy/MM/dd HH:mm")}
            </span>
          </SectionRow>
        </SectionCard>
      </SectionGroup>

      <ResponsiveAlertDialog
        open={classConfirm !== null}
        onOpenChange={(open) => {
          if (!open) setClassConfirm(null)
        }}
      >
        <ResponsiveAlertDialogContent>
          <ResponsiveAlertDialogHeader>
            <ResponsiveAlertDialogMedia>
              <RefreshCcw className="size-6 text-primary" />
            </ResponsiveAlertDialogMedia>
            <ResponsiveAlertDialogTitle>
              تغییر کلاس محصول؟
            </ResponsiveAlertDialogTitle>
            <ResponsiveAlertDialogDescription>
              قیمت‌ها و موجودی‌های دستی پاک می‌شوند و ترکیب‌های پیش‌فرض کلاس
              جدید ساخته می‌شوند.
            </ResponsiveAlertDialogDescription>
          </ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogFooter>
            <ResponsiveAlertDialogCancel variant="ghost">
              انصراف
            </ResponsiveAlertDialogCancel>
            <ResponsiveAlertDialogAction
              onClick={() => classConfirm && applyClass(classConfirm)}
            >
              تغییر کلاس
            </ResponsiveAlertDialogAction>
          </ResponsiveAlertDialogFooter>
        </ResponsiveAlertDialogContent>
      </ResponsiveAlertDialog>
    </>
  )
}
