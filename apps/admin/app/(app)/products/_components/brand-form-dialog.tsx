"use client"

import * as React from "react"
import { Plus } from "reicon-react"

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
  BRAND_SLUG_PATTERN,
  brandSlugTaken,
  brandTitleTaken,
  createBrand,
  updateBrand,
  type Brand,
  type BrandLogo,
} from "../_data/brand-store"
import { useSlugField, type SlugState } from "./slug"
import { SlugField } from "./slug-field"
import { svgAssetToFile } from "./svg-asset"
import { SvgUploadField } from "./svg-upload-field"

const MAX_LENGTH = 64
/** Shortest slug the registry accepts - «hp» is a real seeded brand. */
const MIN_SLUG_LENGTH = 2

const LOGO_DESCRIPTION =
  "فقط SVG، حداکثر ۲۵۶ کیلوبایت. اگر لوگویی انتخاب نشود برند بدون تصویر ذخیره می‌شود."

/**
 * Format plus uniqueness. Pure, so hydration can reuse it synchronously.
 */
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
  if (!BRAND_SLUG_PATTERN.test(slug)) {
    return {
      kind: "error",
      message: "فقط حروف کوچک انگلیسی، عدد و خط تیره (بدون خط تیره اول و آخر).",
    }
  }
  if (brandSlugTaken(slug, exceptId)) {
    return { kind: "error", message: "این اسلاگ قبلاً استفاده شده است." }
  }
  return { kind: "ok" }
}

/** The two titles, each reporting its own duplicate check. */
function BrandTitleFields({
  name,
  nameEn,
  onNameChange,
  onNameEnChange,
  nameTaken,
  nameEnTaken,
}: {
  name: string
  nameEn: string
  onNameChange: (next: string) => void
  onNameEnChange: (next: string) => void
  nameTaken: boolean
  nameEnTaken: boolean
}) {
  return (
    <>
      <Field data-invalid={nameTaken || undefined}>
        <FieldLabel htmlFor="brand-name">نام فارسی</FieldLabel>
        <Input
          id="brand-name"
          size="lg"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder="مثلاً سامسونگ، نایک…"
          aria-invalid={nameTaken || undefined}
        />
        {nameTaken && (
          <FieldError match>برندی با این نام از قبل وجود دارد.</FieldError>
        )}
      </Field>

      <Field data-invalid={nameEnTaken || undefined}>
        <FieldLabel htmlFor="brand-name-en">نام انگلیسی</FieldLabel>
        <Input
          id="brand-name-en"
          size="lg"
          dir="ltr"
          lang="en"
          autoComplete="off"
          spellCheck={false}
          className="text-left"
          value={nameEn}
          onChange={(event) => onNameEnChange(event.target.value)}
          placeholder="Samsung, Nike…"
          aria-invalid={nameEnTaken || undefined}
        />
        {nameEnTaken && (
          <FieldError match>
            برندی با این نام انگلیسی از قبل وجود دارد.
          </FieldError>
        )}
      </Field>
    </>
  )
}

/**
 * Create/edit dialog for a brand: the two titles, the slug (which follows the
 * English title until it is typed by hand) and an SVG logo.
 */
export function BrandFormDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Presence turns the dialog into an edit form. */
  initial?: Brand
}) {
  const [name, setName] = React.useState("")
  const [nameEn, setNameEn] = React.useState("")
  const [logo, setLogo] = React.useState<BrandLogo | null>(null)

  // The FileUpload is uncontrolled, so its seeds are computed per open.
  const [logoSeed, setLogoSeed] = React.useState<File[] | undefined>(undefined)

  const isEdit = initial !== undefined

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

  // Uniqueness is checked through the debounce, exactly like the blog dialog's
  // نامک field: the field reports «typing» while a check is queued and settles
  // on «ok» or «error». The lookup itself is a local registry walk, so the
  // spinner covers the debounce window rather than an invented delay.
  //
  // Hydrate from the row being edited on every false→true transition of `open`
  // - the adjust-state-during-render pattern (as in the class form) instead of
  // an effect, which would cascade renders. The slug hydrates itself inside
  // `useSlugField`, which is handed the same `open` flag.
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setName(initial?.name ?? "")
      setNameEn(initial?.nameEn ?? "")
      setLogo(initial?.logo ?? null)
      setLogoSeed(initial?.logo ? [svgAssetToFile(initial.logo)] : undefined)
    }
  }

  const close = (next: boolean) => {
    onOpenChange(next)
    if (!next) {
      setLogoSeed(undefined)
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

  const nameTaken = brandTitleTaken(trimmedName, initial?.id)
  const nameEnTaken = brandTitleTaken(trimmedNameEn, initial?.id)

  // The slug has to be confirmed unique before the form can submit, so the
  // debounced check doubles as the button's disabled state.
  const canSubmit =
    trimmedName !== "" &&
    slug.trim() !== "" &&
    !nameTaken &&
    !nameEnTaken &&
    slugReady

  const handleSubmit = () => {
    const input = {
      name: trimmedName,
      nameEn: trimmedNameEn,
      slug: slug.trim().toLowerCase(),
      logo,
    }
    if (isEdit) {
      updateBrand(initial.id, input)
    } else {
      createBrand(input)
    }
    toastManager.add({
      title: isEdit
        ? `برند «${trimmedName}» ذخیره شد`
        : `برند «${trimmedName}» ساخته شد`,
      description: logo
        ? "لوگو ثبت شد."
        : "بدون لوگو ذخیره شد - هر وقت خواستید اضافه کنید.",
      type: "success",
    })
    close(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={close}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-lg">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>
            {isEdit ? "ویرایش برند" : "برند جدید"}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            برند روی محصولات، فیلترها و صفحه‌ی فروشگاه نمایش داده می‌شود. اسلاگ
            به‌صورت خودکار از نام انگلیسی ساخته می‌شود.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <ResponsiveDialogPanel className="space-y-4">
          <BrandTitleFields
            name={name}
            nameEn={nameEn}
            onNameChange={setName}
            onNameEnChange={handleNameEnChange}
            nameTaken={nameTaken}
            nameEnTaken={nameEnTaken}
          />

          <SlugField
            id="brand-slug"
            placeholder="samsung"
            value={slug}
            state={slugState}
            auto={slugAuto}
            nameEn={nameEn}
            onChange={editSlug}
            onUseEnglish={() => adoptEnglishTitle(nameEn)}
          />

          <SvgUploadField
            label="لوگو"
            description={LOGO_DESCRIPTION}
            invalidMessage="لوگو باید فایل SVG باشد."
            readErrorMessage="خواندن فایل لوگو ناموفق بود."
            defaultValue={logoSeed}
            onUploaded={setLogo}
            onCleared={() => setLogo(null)}
          />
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
            {isEdit ? "ذخیره تغییرات" : "ساختن برند"}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/** Header action: opens the create-brand dialog. */
export function CreateBrandButton() {
  const [open, setOpen] = React.useState(false)

  return (
    <>
      <Button
        leadingIcon={Plus}
        size="sm"
        variant="ghost"
        onClick={() => setOpen(true)}
      >
        برند جدید
      </Button>
      <BrandFormDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
