"use client"

import * as React from "react"
import { Check, Globe, Link2, Search, Sparkles, Upload, X } from "lucide-react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  FileUpload,
  FileUploadList,
  FileUploadTrigger,
  type FileUploadHelpers,
} from "@workspace/ui/components/file-upload"
import { Input } from "@workspace/ui/components/input"
import { Switch } from "@workspace/ui/components/switch"
import { Textarea } from "@workspace/ui/components/textarea"
import { toastManager } from "@workspace/ui/components/toast"
import { Tip } from "@workspace/ui/components/tooltip"
import { cn } from "@workspace/ui/lib/utils"

import { SectionCard, SectionGroup, SectionRow } from "@/components/section"

import { patchProduct } from "../../_data/product-store"
import { storefrontProductUrl, type Product } from "../../_data/products"

const faNumber = new Intl.NumberFormat("fa-IR")
const MAX_OG_BYTES = 5 * 1024 * 1024
const META_TITLE_LIMIT = 70
const META_DESCRIPTION_LIMIT = 160

/**
 * The house meta-title template, built from the Persian product name -
 * «قیمت و خرید محصول کاغذ چاپ A4». Long names are cut at a word boundary
 * rather than mid-word, since search results clip the tail anyway.
 */
function metaTitleFromName(name: string): string {
  const value = `قیمت و خرید محصول ${name}`.trim()
  if (value.length <= META_TITLE_LIMIT) return value
  const clipped = value.slice(0, META_TITLE_LIMIT)
  const lastSpace = clipped.lastIndexOf(" ")
  return (lastSpace > 0 ? clipped.slice(0, lastSpace) : clipped).trim()
}

/** Case- and ZWNJ-insensitive Persian text, for keyword matching. */
function foldFa(value: string): string {
  return value
    .replace(/[\u200c\u200e\u200f]/g, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .toLowerCase()
    .trim()
}

function mentions(haystack: string, keyword: string): boolean {
  const needle = foldFa(keyword)
  return needle !== "" && foldFa(haystack).includes(needle)
}

/** Reads the picked file and hands back a data URL - a local store keeps the
    image with the product, so it has to be inline, not a blob URL. */
function readImageToDataUrl(
  file: File,
  helpers: FileUploadHelpers,
  onDone: (dataUrl: string) => void
) {
  if (!file.type.startsWith("image/")) {
    helpers.onError("فقط تصویر.")
    return
  }
  const reader = new FileReader()
  reader.onprogress = (event) => {
    if (event.lengthComputable && event.total > 0) {
      helpers.onProgress((event.loaded / event.total) * 100)
    }
  }
  reader.onload = () => {
    if (typeof reader.result === "string") {
      helpers.onSuccess({
        dataUrl: reader.result,
        name: file.name,
        size: file.size,
      })
      onDone(reader.result)
    } else {
      helpers.onError("خواندن فایل ناموفق بود.")
    }
  }
  reader.onerror = () => helpers.onError("خواندن فایل ناموفق بود.")
  reader.readAsDataURL(file)
}

/** One green/red check in the focus-keyword panel. */
function KeywordProbe({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs",
        ok
          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          : "bg-muted text-muted-foreground"
      )}
    >
      {ok ? <Check size={12} /> : <X size={12} />}
      {label}
    </span>
  )
}

/** Google-style snippet - what the listing looks like before anyone clicks. */
function SerpPreview({ product }: { product: Product }) {
  const { seo } = product
  const url = (seo.canonical?.trim() || storefrontProductUrl(product.slug))
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "")
  const title = seo.metaTitle.trim() || product.name
  const description =
    seo.metaDescription.trim() ||
    product.shortDescription ||
    "توضیح متایی نوشته نشده است؛ جستجوگر متن صفحه را خودش برمی‌دارد."
  return (
    <div className="flex flex-col gap-1 p-4">
      <span className="text-xs text-muted-foreground">
        پیش‌نمایش نتیجه جستجوی گوگل
      </span>
      <div className="bg-background-1 flex flex-col rounded-xl border border-border/60 p-3">
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="grid size-5 shrink-0 place-items-center rounded-full bg-muted text-[10px] font-medium"
          >
            {product.name.charAt(0)}
          </span>
          <span dir="ltr" className="truncate text-xs text-muted-foreground">
            {url}
          </span>
          {seo.noindex ? (
            <Badge variant="destructive" className="shrink-0">
              noindex
            </Badge>
          ) : null}
        </span>
        <span className="mt-1 line-clamp-2 text-base leading-6 text-[#1a0dab] dark:text-[#8ab4f8]">
          {title}
        </span>
        <span className="line-clamp-2 text-xs leading-5 text-muted-foreground">
          {description}
        </span>
      </div>
    </div>
  )
}

/** SEO meta + social preview. The OG image falls back to the gallery cover
    automatically; a chosen file overrides it. */
/** The optional English meta fields; empty falls back to the Persian copy. */
function SeoEnglishSection({
  seo,
  product,
  onCommit,
}: {
  seo: Product["seo"]
  product: Product
  onCommit: (patch: Partial<Product["seo"]>, note?: string) => void
}) {
  return (
    <div className="flex flex-col gap-3 border-t border-border/60 bg-muted/20 p-4">
      <span className="flex items-center gap-2 text-sm font-medium">
        نسخه انگلیسی
        <Badge variant="outline">EN</Badge>
      </span>
      <Input
        key={`seo-et-${product.id}-${seo.enTitle}`}
        dir="ltr"
        defaultValue={seo.enTitle}
        maxLength={META_TITLE_LIMIT}
        placeholder={product.nameEn || "English meta title…"}
        aria-label="عنوان متا انگلیسی"
        onBlur={(event) => {
          const next = event.target.value.trim()
          if (next !== seo.enTitle) onCommit({ enTitle: next })
        }}
      />
      <Textarea
        key={`seo-ed-${product.id}-${seo.enDescription}`}
        dir="ltr"
        rows={2}
        defaultValue={seo.enDescription}
        maxLength={META_DESCRIPTION_LIMIT}
        placeholder="English meta description…"
        aria-label="توضیح متا انگلیسی"
        onBlur={(event) => {
          const next = event.target.value.trim()
          if (next !== seo.enDescription) onCommit({ enDescription: next })
        }}
      />
      <span className="text-xs text-muted-foreground">
        خالی بماند، همان نسخه فارسی برای صفحه انگلیسی استفاده می‌شود.
      </span>
    </div>
  )
}

/** Social preview card + the OG image uploader (fallback: gallery cover). */
function SeoOgImageSection({
  seo,
  product,
  ogImage,
  onCommit,
}: {
  seo: Product["seo"]
  product: Product
  ogImage: string
  onCommit: (patch: Partial<Product["seo"]>, note?: string) => void
}) {
  return (
    <div className="flex flex-col gap-2 p-4">
      <span className="flex items-center gap-2 text-sm font-medium">
        <Globe size={14} className="text-muted-foreground" />
        تصویر OG
      </span>
      <div className="overflow-hidden rounded-xl border border-border/60">
        <div className="flex items-center gap-2.5 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ogImage}
            alt=""
            className="size-12 shrink-0 rounded-lg bg-muted object-cover"
            draggable={false}
          />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-sm font-medium">
              {seo.metaTitle || product.name}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {seo.metaDescription || product.shortDescription || "…"}
            </span>
          </span>
        </div>
        {seo.ogImage ? null : (
          <p className="border-t border-border/60 bg-muted/30 px-3 py-1.5 text-xs text-muted-foreground">
            خودکار: کاور گالری
          </p>
        )}
      </div>
      <FileUpload
        accept="image/*"
        maxFiles={1}
        maxSize={MAX_OG_BYTES}
        onValidate={(file) =>
          file.size > MAX_OG_BYTES ? "حداکثر حجم ۵ مگابایت است." : null
        }
        onReject={(_file, message) =>
          toastManager.add({ title: message, type: "error" })
        }
        onUpload={(file, helpers) =>
          readImageToDataUrl(file, helpers, (dataUrl) => {
            onCommit({ ogImage: dataUrl }, "تصویر OG ذخیره شد")
          })
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <FileUploadTrigger variant="outline" size="sm">
            <Upload size={14} />
            انتخاب فایل
          </FileUploadTrigger>
          {seo.ogImage ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                onCommit({ ogImage: null }, "به حالت خودکار برگشت")
              }
            >
              خودکار
            </Button>
          ) : null}
        </div>
        <FileUploadList />
      </FileUpload>
    </div>
  )
}

export function ProductSeo({ product }: { product: Product }) {
  const { seo } = product
  const ogImage = seo.ogImage ?? product.gallery[0]?.src ?? product.image
  const autoCanonical = storefrontProductUrl(product.slug)
  const keyword = seo.focusKeyword.trim()

  const commitSeo = (patch: Partial<typeof seo>, note = "سئو ذخیره شد") => {
    patchProduct(product.id, { seo: { ...seo, ...patch } })
    toastManager.add({ title: note, type: "success" })
  }

  return (
    <SectionGroup
      title="سئو و پیش‌نمایش"
      description="عنوان، توضیح، کلمه کلیدی و آدرس کانونیکال - تصویر OG به‌صورت خودکار کاور گالری است مگر فایل تازه‌ای انتخاب شود."
    >
      <SectionCard>
        <SerpPreview product={product} />

        <SectionRow label="عنوان متا" htmlFor="seo-title">
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <Input
              id="seo-title"
              key={`seo-t-${product.id}-${seo.metaTitle}`}
              defaultValue={seo.metaTitle}
              maxLength={META_TITLE_LIMIT}
              placeholder={product.name}
              className="w-full sm:w-72"
              onBlur={(event) => {
                const next = event.target.value.trim()
                if (next !== seo.metaTitle) commitSeo({ metaTitle: next })
              }}
            />
            {/* The slug flow's `auto`, for the title tag: one press writes the
                template off the Persian name. */}
            <Tip label={metaTitleFromName(product.name)}>
              <Button
                leadingIcon={Sparkles}
                size="sm"
                variant="outline"
                className="shrink-0"
                onClick={() => {
                  const next = metaTitleFromName(product.name)
                  if (next === seo.metaTitle) return
                  commitSeo(
                    { metaTitle: next },
                    "عنوان متا از نام محصول ساخته شد"
                  )
                }}
              >
                از نام محصول
              </Button>
            </Tip>
          </div>
        </SectionRow>

        <div className="flex flex-col gap-1.5 p-4">
          <span className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">توضیح متا</span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {faNumber.format(seo.metaDescription.length)} /{" "}
              {faNumber.format(META_DESCRIPTION_LIMIT)}
            </span>
          </span>
          <Textarea
            key={`seo-d-${product.id}-${seo.metaDescription}`}
            defaultValue={seo.metaDescription}
            rows={2}
            maxLength={META_DESCRIPTION_LIMIT}
            placeholder="خلاصه‌ای برای موتورهای جستجو…"
            onBlur={(event) => {
              const next = event.target.value.trim()
              if (next !== seo.metaDescription)
                commitSeo({ metaDescription: next })
            }}
          />
        </div>

        <SectionRow
          label="کلمه کلیدی کانونی"
          description="عبارتی که این صفحه باید برای آن رتبه بگیرد."
        >
          <Input
            key={`seo-k-${product.id}-${seo.focusKeyword}`}
            defaultValue={seo.focusKeyword}
            placeholder="مثلاً کاغذ چاپ A4"
            className="w-full sm:w-72"
            onBlur={(event) => {
              const next = event.target.value.trim()
              if (next !== seo.focusKeyword)
                commitSeo({ focusKeyword: next }, "کلمه کلیدی ذخیره شد")
            }}
          />
        </SectionRow>

        {keyword ? (
          <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 px-4 pb-4">
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Search size={12} />
              واژه «{keyword}»:
            </span>
            <KeywordProbe
              ok={mentions(seo.metaTitle || product.name, keyword)}
              label="در عنوان"
            />
            <KeywordProbe
              ok={mentions(seo.metaDescription, keyword)}
              label="در توضیح"
            />
            <KeywordProbe
              ok={mentions(product.slug.replace(/-/g, " "), keyword)}
              label="در نشانی"
            />
          </div>
        ) : null}

        <SectionRow
          label="نشانی کانونیکال"
          badge={
            seo.canonical ? null : (
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                خودکار
              </span>
            )
          }
          description={
            seo.canonical ? "آدرس دستی جایگزین شده است." : autoCanonical
          }
        >
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <Input
              key={`seo-c-${product.id}-${seo.canonical ?? ""}`}
              dir="ltr"
              defaultValue={seo.canonical ?? ""}
              placeholder={autoCanonical}
              className="w-full font-mono text-xs sm:w-72"
              onBlur={(event) => {
                const next = event.target.value.trim()
                if (next !== (seo.canonical ?? ""))
                  commitSeo(
                    { canonical: next === "" ? null : next },
                    "نشانی کانونیکال ذخیره شد"
                  )
              }}
            />
            {seo.canonical ? (
              <Button
                leadingIcon={Link2}
                size="sm"
                variant="ghost"
                className="shrink-0"
                onClick={() =>
                  commitSeo({ canonical: null }, "به حالت خودکار برگشت")
                }
              >
                خودکار
              </Button>
            ) : null}
          </div>
        </SectionRow>

        <SectionRow
          label="حذف از نتایج جستجو"
          description="برای کالای بایگانی‌شده یا ناموجود؛ صفحه ایندکس نمی‌شود."
        >
          <Switch
            checked={seo.noindex}
            aria-label="حذف از نتایج جستجو"
            onCheckedChange={(checked) =>
              commitSeo({ noindex: checked === true }, "وضعیت ایندکس ذخیره شد")
            }
          />
        </SectionRow>

        <SeoEnglishSection seo={seo} product={product} onCommit={commitSeo} />
        <SeoOgImageSection
          seo={seo}
          product={product}
          ogImage={ogImage}
          onCommit={commitSeo}
        />
      </SectionCard>
    </SectionGroup>
  )
}
