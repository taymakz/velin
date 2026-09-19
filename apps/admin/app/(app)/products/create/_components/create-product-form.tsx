"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { toastManager } from "@workspace/ui/components/toast"

import { PageShell, SectionCard, SectionGroup } from "@/components/section"

import { categoryPath, useCategoryRegistry } from "../../_data/category-store"
import { useBrandRegistry } from "../../_data/brand-store"
import { useClassRegistry } from "../../_data/class-store"
import {
  createProduct,
  productSlugTaken,
  PRODUCT_SLUG_PATTERN,
} from "../../_data/product-store"
import type { ProductClassId } from "../../_data/product-classes"
import {
  SearchSelect,
  type SearchOption,
} from "../../_components/search-select"
import { useSlugField, type SlugState } from "../../_components/slug"
import { SlugField } from "../../_components/slug-field"

const MAX_LENGTH = 64
/** Shortest slug the registry accepts. */
const MIN_SLUG_LENGTH = 2

/**
 * Format plus uniqueness. Pure, so hydration can reuse it synchronously.
 */
function checkSlug(value: string): SlugState {
  const slug = value.trim().toLowerCase()
  if (!slug) return { kind: "idle" }
  if (slug.length < MIN_SLUG_LENGTH) {
    return {
      kind: "error",
      message: `اسلاگ باید حداقل ${MIN_SLUG_LENGTH} حرف باشد.`,
    }
  }
  if (slug.length > MAX_LENGTH) {
    return {
      kind: "error",
      message: `اسلاگ باید حداکثر ${MAX_LENGTH} حرف باشد.`,
    }
  }
  if (!PRODUCT_SLUG_PATTERN.test(slug)) {
    return {
      kind: "error",
      message: "فقط حروف کوچک انگلیسی، عدد و خط تیره (بدون خط تیره اول و آخر).",
    }
  }
  if (productSlugTaken(slug)) {
    return { kind: "error", message: "این اسلاگ قبلاً استفاده شده است." }
  }
  return { kind: "ok" }
}

export function CreateProductForm() {
  const router = useRouter()
  const categories = useCategoryRegistry()
  const brands = useBrandRegistry()
  const classes = useClassRegistry()

  const [name, setName] = React.useState("")
  const [nameEn, setNameEn] = React.useState("")
  const [categoryId, setCategoryId] = React.useState("")
  const [brandId, setBrandId] = React.useState("__none")
  const [classId, setClassId] = React.useState<ProductClassId | "">("")

  const {
    slug,
    slugAuto,
    slugState,
    slugReady,
    editSlug,
    followTitle,
    adoptEnglishTitle,
  } = useSlugField({
    open: true,
    validate: checkSlug,
    maxLength: MAX_LENGTH,
  })

  const handleNameEnChange = (value: string) => {
    setNameEn(value)
    followTitle(value)
  }

  const categoryOptions: SearchOption[] = categories.map((category) => ({
    id: category.id,
    label: categoryPath(category.id)
      .map((c) => c.name)
      .join(" / "),
  }))
  const brandOptions: SearchOption[] = [
    { id: "__none", label: "بدون برند" },
    ...brands.map((brand) => ({ id: brand.id, label: brand.name })),
  ]
  const classOptions: SearchOption[] = classes.map((cls) => ({
    id: cls.id,
    label: cls.name,
  }))

  const selectedCategory = categories.find((c) => c.id === categoryId)
  const selectedBrand = brands.find((b) => b.id === brandId)
  const selectedClass = classes.find((c) => c.id === classId)

  const canSubmit =
    name.trim() !== "" &&
    slug.trim() !== "" &&
    slugReady &&
    categoryId !== "" &&
    classId !== ""

  const handleSubmit = () => {
    if (!canSubmit) return
    const product = createProduct({
      name: name.trim(),
      nameEn: nameEn.trim(),
      slug: slug.trim().toLowerCase(),
      category: selectedCategory?.name ?? "",
      brand: selectedBrand ? selectedBrand.name : null,
      classId: classId as ProductClassId,
    })
    toastManager.add({
      title: `محصول «${product.name}» ساخته شد`,
      description: "به‌صورت پیش‌نویس ذخیره شد؛ جزئیات را در ادامه تکمیل کنید.",
      type: "success",
    })
    router.push(`/products/${product.id}`)
  }

  return (
    <PageShell title="محصول جدید">
      <SectionGroup
        title="مشخصات"
        description="نام فارسی نمایشی، نام انگلیسی و اسلاگی که از آن ساخته می‌شود."
      >
        <SectionCard>
          <div className="space-y-4 p-4">
            <Field>
              <FieldLabel htmlFor="product-name">نام فارسی</FieldLabel>
              <Input
                id="product-name"
                size="lg"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="مثلاً هدفون بی‌سیم…"
                maxLength={100}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="product-name-en">نام انگلیسی</FieldLabel>
              <Input
                id="product-name-en"
                size="lg"
                dir="ltr"
                lang="en"
                autoComplete="off"
                spellCheck={false}
                value={nameEn}
                onChange={(event) => handleNameEnChange(event.target.value)}
                placeholder="Wireless Headphones…"
                maxLength={100}
                className="text-left font-mono"
              />
            </Field>
            <SlugField
              id="product-slug"
              placeholder="wireless-headphones"
              value={slug}
              state={slugState}
              auto={slugAuto}
              nameEn={nameEn}
              onChange={editSlug}
              onUseEnglish={() => adoptEnglishTitle(nameEn)}
            />
          </div>
        </SectionCard>
      </SectionGroup>

      <SectionGroup
        title="دسته‌بندی و برند"
        description="جایگاه محصول در فهرست‌ها و فیلترهای فروشگاه - هر سه قابل جستجو هستند."
      >
        <SectionCard>
          <div className="space-y-4 p-4">
            <Field>
              <FieldLabel htmlFor="product-category">دسته‌بندی</FieldLabel>
              <SearchSelect
                id="product-category"
                size="lg"
                items={categoryOptions}
                value={
                  selectedCategory
                    ? {
                        id: selectedCategory.id,
                        label:
                          categoryOptions.find(
                            (o) => o.id === selectedCategory.id
                          )?.label ?? selectedCategory.name,
                      }
                    : null
                }
                onChange={(item) => setCategoryId(item?.id ?? "")}
                placeholder="جستجو و انتخاب دسته‌بندی…"
                emptyText="دسته‌ای یافت نشد."
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="product-brand">برند</FieldLabel>
              <SearchSelect
                id="product-brand"
                size="lg"
                items={brandOptions}
                value={
                  brandOptions.find((o) => o.id === brandId) ?? {
                    id: "__none",
                    label: "بدون برند",
                  }
                }
                onChange={(item) => setBrandId(item?.id ?? "__none")}
                placeholder="جستجو و انتخاب برند…"
                emptyText="برندی یافت نشد."
              />
              <FieldDescription>
                اختیاری - بدون برند هم می‌شود ثبت کرد.
              </FieldDescription>
            </Field>
          </div>
        </SectionCard>
      </SectionGroup>

      <SectionGroup
        title="کلاس محصول"
        description="کلاس، گروه‌های تنوع (رنگ، سایز، حافظه…) و شیوه فروش محصول را تعیین می‌کند."
      >
        <SectionCard>
          <div className="space-y-4 p-4">
            <Field>
              <FieldLabel htmlFor="product-class">کلاس</FieldLabel>
              <SearchSelect
                id="product-class"
                size="lg"
                items={classOptions}
                value={
                  selectedClass
                    ? { id: selectedClass.id, label: selectedClass.name }
                    : null
                }
                onChange={(item) =>
                  setClassId((item?.id as ProductClassId) ?? "")
                }
                placeholder="جستجو و انتخاب کلاس…"
                emptyText="کلاسی یافت نشد."
              />
            </Field>
            {selectedClass ? (
              <div className="flex flex-col gap-1 text-sm">
                <span className="text-muted-foreground">
                  {selectedClass.description}
                </span>
                <span className="text-xs text-muted-foreground">
                  {selectedClass.optionGroups.length === 0
                    ? "بدون تنوع - تک‌کد."
                    : `${selectedClass.optionGroups.length} گروه تنوع: ${selectedClass.optionGroups
                        .map((g) => g.name)
                        .join("، ")}`}
                </span>
              </div>
            ) : null}
          </div>
        </SectionCard>
      </SectionGroup>

      <div className="flex justify-end">
        <Button disabled={!canSubmit} onClick={handleSubmit}>
          ایجاد محصول
        </Button>
      </div>
    </PageShell>
  )
}
