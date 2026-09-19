"use client"

import * as React from "react"
import { Hierarchy, Plus } from "reicon-react"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogDescription,
  ResponsiveDialogDesktopOnly,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { toastManager } from "@workspace/ui/components/toast"

import {
  CATEGORY_SLUG_PATTERN,
  categoryNameTaken,
  categoryPath,
  categorySlugTaken,
  createCategory,
  updateCategory,
  type Category,
  type CategoryImage,
} from "../_data/category-store"
import { useSlugField, type SlugState } from "./slug"
import { SlugField } from "./slug-field"
import { svgAssetToFile } from "./svg-asset"
import { SvgUploadField } from "./svg-upload-field"

const MAX_LENGTH = 64
/** Shortest slug the registry accepts. */
const MIN_SLUG_LENGTH = 2

const IMAGE_DESCRIPTION =
  "فقط SVG، حداکثر ۲۵۶ کیلوبایت. تصویر کنار نام دسته نمایش داده می‌شود."

/** Format plus uniqueness. Pure, so hydration can reuse it synchronously. */
function checkSlug(value: string, exceptId?: string): SlugState {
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
  if (!CATEGORY_SLUG_PATTERN.test(slug)) {
    return {
      kind: "error",
      message: "فقط حروف کوچک انگلیسی، عدد و خط تیره (بدون خط تیره اول و آخر).",
    }
  }
  if (categorySlugTaken(slug, exceptId)) {
    return { kind: "error", message: "این اسلاگ قبلاً استفاده شده است." }
  }
  return { kind: "ok" }
}

/** Breadcrumb of a node's ancestors, used for the read-only parent line. */
function pathLabel(path: Category[]): string {
  return path.map((category) => category.name).join(" › ")
}

/** Saving toast with the branchy description kept out of the component body. */
function announceSaved(name: string, isEdit: boolean, parentLabel: string) {
  toastManager.add({
    title: isEdit ? `دسته «${name}» ذخیره شد` : `دسته «${name}» ساخته شد`,
    description: isEdit
      ? undefined
      : parentLabel
        ? `زیر «${parentLabel}» قرار گرفت.`
        : "به‌عنوان دسته‌ی اصلی ساخته شد.",
    type: "success",
  })
}

/** Read-only context: which branch of the tree this node lands in. */
function ParentContext({ parentLabel }: { parentLabel: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
      <Hierarchy size={16} className="shrink-0 text-muted-foreground" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-xs text-muted-foreground">جایگاه در درخت</span>
        <span className="truncate text-sm">
          {parentLabel ? `زیر دسته‌ی «${parentLabel}»` : "دسته‌ی اصلی"}
        </span>
      </div>
    </div>
  )
}

/** The two titles. Only the Persian one can collide with a sibling. */
function CategoryTitleFields({
  name,
  nameEn,
  onNameChange,
  onNameEnChange,
  nameIssue,
}: {
  name: string
  nameEn: string
  onNameChange: (next: string) => void
  onNameEnChange: (next: string) => void
  /** Message shown when the Persian name already exists, else null. */
  nameIssue: string | null
}) {
  return (
    <>
      <Field data-invalid={nameIssue ? true : undefined}>
        <FieldLabel htmlFor="category-name">نام فارسی</FieldLabel>
        <Input
          id="category-name"
          size="lg"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder="مثلاً کابل و شارژر…"
          aria-invalid={nameIssue ? true : undefined}
        />
        {nameIssue && <FieldError match>{nameIssue}</FieldError>}
      </Field>

      <Field>
        <FieldLabel htmlFor="category-name-en">نام انگلیسی</FieldLabel>
        <Input
          id="category-name-en"
          size="lg"
          dir="ltr"
          lang="en"
          autoComplete="off"
          spellCheck={false}
          className="text-left"
          value={nameEn}
          onChange={(event) => onNameEnChange(event.target.value)}
          placeholder="Cables & Chargers"
        />
      </Field>
    </>
  )
}

/**
 * Create/edit dialog for a category. New categories are created either at the
 * root (the page header button) or under the row the «افزودن زیردسته» action
 * was used from; editing never re-parents, so the parent is shown as context
 * rather than as a field.
 */
export function CategoryFormDialog({
  open,
  onOpenChange,
  /** Presence turns the dialog into an edit form. */
  initial,
  /** Parent for a new node - null creates a root category. */
  parentId = null,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial?: Category
  parentId?: string | null
}) {
  const [name, setName] = React.useState("")
  const [nameEn, setNameEn] = React.useState("")
  const [image, setImage] = React.useState<CategoryImage | null>(null)

  // The FileUpload is uncontrolled, so its seeds are computed per open.
  const [imageSeed, setImageSeed] = React.useState<File[] | undefined>(
    undefined
  )

  const isEdit = initial !== undefined
  const targetParentId = isEdit ? initial.parentId : parentId
  const parentLabel = pathLabel(categoryPath(targetParentId))

  const {
    slug,
    slugAuto,
    slugState,
    slugReady,
    editSlug,
    followTitle,
    adoptEnglishTitle,
    cancelSlugCheck,
  } = useSlugField({
    open,
    initialSlug: initial?.slug ?? "",
    validate: checkSlug,
    exceptId: initial?.id,
    maxLength: MAX_LENGTH,
  })

  // Uniqueness is checked through the debounce, exactly like the brand
  // dialog's اسلاگ field: the field reports «typing» while a check is queued
  // and settles on «ok» or «error».
  //
  // Hydrate from the row being edited on every false→true transition of `open`
  // - the adjust-state-during-render pattern (as in the brand form) instead of
  // an effect, which would cascade renders.
  // The slug hydrates itself inside `useSlugField`, which is handed the same
  // `open` flag.
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setName(initial?.name ?? "")
      setNameEn(initial?.nameEn ?? "")
      setImage(initial?.image ?? null)
      setImageSeed(initial?.image ? [svgAssetToFile(initial.image)] : undefined)
    }
  }

  const close = (next: boolean) => {
    onOpenChange(next)
    if (!next) {
      setImageSeed(undefined)
      // Drop any queued check so it can't land after the dialog is gone.
      cancelSlugCheck()
    }
  }

  const handleNameEnChange = (value: string) => {
    setNameEn(value)
    followTitle(value)
  }

  const trimmedName = name.trim()
  const trimmedNameEn = nameEn.trim()

  const nameIssue = categoryNameTaken(trimmedName, initial?.id)
    ? "دسته‌ای با این نام از قبل وجود دارد."
    : null

  // The slug has to be confirmed unique before the form can submit, so the
  // debounced check doubles as the button's disabled state.
  const canSubmit =
    trimmedName !== "" && slug.trim() !== "" && !nameIssue && slugReady

  const handleSubmit = () => {
    const input = {
      name: trimmedName,
      nameEn: trimmedNameEn,
      slug: slug.trim().toLowerCase(),
      image,
    }
    if (isEdit) {
      updateCategory(initial.id, input)
    } else {
      createCategory({ ...input, parentId })
    }
    announceSaved(trimmedName, isEdit, parentLabel)
    close(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={close}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-lg">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>
            {isEdit ? "ویرایش دسته" : "دسته جدید"}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            دسته‌ها درخت محصولات، فیلترهای فروشگاه و آدرس صفحه‌ی دسته را
            می‌سازند. اسلاگ به‌صورت خودکار از نام انگلیسی ساخته می‌شود.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-4">
          <CategoryTitleFields
            name={name}
            nameEn={nameEn}
            onNameChange={setName}
            onNameEnChange={handleNameEnChange}
            nameIssue={nameIssue}
          />

          <SlugField
            id="category-slug"
            placeholder="cables-chargers"
            value={slug}
            state={slugState}
            auto={slugAuto}
            nameEn={nameEn}
            onChange={editSlug}
            onUseEnglish={() => adoptEnglishTitle(nameEn)}
          />

          <SvgUploadField
            label="تصویر"
            description={IMAGE_DESCRIPTION}
            invalidMessage="تصویر دسته باید فایل SVG باشد."
            readErrorMessage="خواندن فایل تصویر ناموفق بود."
            defaultValue={imageSeed}
            onUploaded={setImage}
            onCleared={() => setImage(null)}
          />

          <ParentContext parentLabel={parentLabel} />
        </ResponsiveDialogPanel>

        <ResponsiveDialogFooter>
          <ResponsiveDialogDesktopOnly>
            <ResponsiveDialogClose
              render={<Button variant="ghost" type="button" />}
            >
              انصراف
            </ResponsiveDialogClose>
          </ResponsiveDialogDesktopOnly>
          <Button type="button" disabled={!canSubmit} onClick={handleSubmit}>
            {isEdit ? "ذخیره تغییرات" : "ساختن دسته"}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/** Header action: opens the create-category dialog for a root category. */
export function CreateCategoryButton() {
  const [open, setOpen] = React.useState(false)

  return (
    <>
      <Button
        leadingIcon={Plus}
        size="sm"
        variant="ghost"
        onClick={() => setOpen(true)}
      >
        دسته جدید
      </Button>
      <CategoryFormDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
