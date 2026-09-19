"use client"

// RankMath-style SEO box: Google snippet preview, score from live checks,
// meta title/description with counters, slug, focus keyword, canonical,
// robots switches and Open Graph fields.

import * as React from "react"
import {
  Check,
  ChevronDown,
  Globe,
  Loader2,
  SearchCheck,
  X,
} from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { Switch } from "@workspace/ui/components/switch"
import { Textarea } from "@workspace/ui/components/textarea"
import { useDebouncedCallback } from "@workspace/ui/hooks/use-debounced-callback"
import { toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"
import type { Value } from "platejs"

import { PanelBox, type DraftPatch } from "./post-panels"
import { slugTaken, valueToText, type EditablePost } from "../_data/post-store"

const TITLE_TARGET = 60
const DESC_TARGET = 160

function Counter({ length, target }: { length: number; target: number }) {
  const ratio = length / target
  const tone =
    length === 0
      ? "text-muted-foreground"
      : ratio <= 1
        ? "text-emerald-500"
        : "text-destructive"
  return (
    <span className={cn("text-xs tabular-nums", tone)}>
      {toFaNumber(length)} / {toFaNumber(target)}
    </span>
  )
}

function CheckRow({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2 text-xs">
      <span
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded-full",
          ok
            ? "bg-emerald-500/15 text-emerald-500"
            : "bg-muted text-muted-foreground"
        )}
      >
        {ok ? <Check size={12} /> : <X size={12} />}
      </span>
      <span className={ok ? "text-foreground" : "text-muted-foreground"}>
        {label}
      </span>
    </li>
  )
}

/** Score bar + numeric score shown in the panel header. */
function SeoScore({ score, scoreTone }: { score: number; scoreTone: string }) {
  return (
    <>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="امتیاز سئو"
      >
        <div
          className={cn("h-full rounded-full transition-[width]", scoreTone)}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className="text-xs font-medium tabular-nums">
        <span
          className={cn(
            score >= 80
              ? "text-emerald-500"
              : score >= 50
                ? "text-amber-500"
                : "text-destructive"
          )}
        >
          {toFaNumber(score)}
        </span>
        <span className="text-muted-foreground"> / {toFaNumber(100)}</span>
      </span>
    </>
  )
}

/** Google snippet preview - the whole box is LTR like Google's UI; Persian
    title/description still shape correctly inside it. */
function SeoSnippet({
  slug,
  title,
  description,
}: {
  slug: string
  title: string
  description: string
}) {
  return (
    <div
      dir="ltr"
      className="flex flex-col gap-1 rounded-lg border p-3 text-left"
    >
      <span className="font-mono text-xs text-muted-foreground">
        yoursite.com/blogs/{slug || "…"}
      </span>
      <span className="line-clamp-1 text-sm font-medium text-[#1a0dab] dark:text-[#8ab4f8]">
        {title || "عنوان نوشته…"}
      </span>
      <span className="line-clamp-2 text-xs leading-5 text-muted-foreground">
        {description || "توضیح متا…"}
      </span>
    </div>
  )
}

type SlugCheck =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "ok" }
  | { kind: "error"; message: string }

/** Slug input with live empty/uniqueness verification (debounced like the
    create dialog). Format is intentionally not gated so seeded slugs (e.g.
    `blog/velin-1`) keep working - only new slugs must be Latin. */
function SeoSlugField({
  slug,
  postId,
  onSlugChange,
}: {
  slug: string
  postId: string
  onSlugChange: (slug: string) => void
}) {
  const [slugCheck, setSlugCheck] = React.useState<SlugCheck>({ kind: "idle" })
  const runSlugCheck = React.useCallback((value: string, id: string) => {
    const trimmed = value.trim().toLowerCase()
    if (!trimmed) {
      setSlugCheck({ kind: "error", message: "نامک نمی‌تواند خالی باشد." })
      return
    }
    if (slugTaken(trimmed, id)) {
      setSlugCheck({
        kind: "error",
        message: "این نامک قبلاً استفاده شده است.",
      })
      return
    }
    setSlugCheck({ kind: "ok" })
  }, [])
  const debouncedSlugCheck = useDebouncedCallback(runSlugCheck, { delay: 400 })

  const slugInvalid = slugCheck.kind === "error"

  return (
    <Field data-invalid={slugInvalid || undefined}>
      <FieldLabel htmlFor="seo-slug">نامک</FieldLabel>
      <InputGroup data-invalid={slugInvalid || undefined}>
        <InputGroupInput
          id="seo-slug"
          dir="ltr"
          autoComplete="off"
          spellCheck={false}
          value={slug}
          onChange={(event) => {
            onSlugChange(event.target.value.toLowerCase())
            setSlugCheck({ kind: "checking" })
            debouncedSlugCheck.call(event.target.value, postId)
          }}
          placeholder="my-post-slug"
          aria-invalid={slugInvalid || undefined}
          className="text-left font-mono"
        />
        <InputGroupAddon align="inline-start">
          {slugCheck.kind === "checking" ? (
            <Loader2 size={14} className="animate-spin text-muted-foreground" />
          ) : slugCheck.kind === "ok" ? (
            <Check size={14} className="text-emerald-500" />
          ) : slugInvalid ? (
            <X size={14} className="text-destructive" />
          ) : null}
        </InputGroupAddon>
      </InputGroup>
      {slugCheck.kind === "error" ? (
        <FieldError>{slugCheck.message}</FieldError>
      ) : slugCheck.kind === "ok" ? (
        <p className="text-xs text-emerald-600 dark:text-emerald-500">
          نامک یکتاست و قابل استفاده است.
        </p>
      ) : (
        <FieldDescription>
          بخشی از آدرس صفحه؛ یکتا و انگلیسی نگهش دارید.
        </FieldDescription>
      )}
    </Field>
  )
}

/** Accessible full-row toggle: the row itself is the switch (role="switch"),
    the Switch component is a decorative mirror of the state. */
function RobotRow({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string
  description: string
  checked: boolean
  onToggle: (next: boolean) => void
}) {
  const toggle = () => onToggle(!checked)
  return (
    <div
      role="switch"
      aria-checked={checked}
      tabIndex={0}
      onClick={toggle}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          toggle()
        }
      }}
      className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2.5 outline-none select-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="text-xs font-medium">
        {label}
        <span className="block text-[11px] font-normal text-muted-foreground">
          {description}
        </span>
      </span>
      {/* Decorative mirror: clicks bubble to the row, which is the single
          control - so no onCheckedChange here. */}
      <span aria-hidden="true" className="pointer-events-none">
        <Switch checked={checked} tabIndex={-1} />
      </span>
    </div>
  )
}

/** Collapsible Open Graph (social preview) fields. */
function OgFields({
  seo,
  cover,
  onPatchSeo,
}: {
  seo: EditablePost["seo"]
  cover: string
  onPatchSeo: (patch: Partial<EditablePost["seo"]>) => void
}) {
  const [ogOpen, setOgOpen] = React.useState(false)
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-dashed p-3">
      <button
        type="button"
        onClick={() => setOgOpen((v) => !v)}
        className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground"
        aria-expanded={ogOpen}
      >
        <Globe className="size-3.5" />
        نمایش در شبکه‌های اجتماعی (Open Graph)
        <ChevronDown
          className={cn(
            "size-3.5 transition-transform",
            ogOpen && "rotate-180"
          )}
        />
      </button>
      {ogOpen && (
        <div className="flex flex-col gap-3">
          <Field>
            <FieldLabel htmlFor="seo-og-title">عنوان شبکه اجتماعی</FieldLabel>
            <Input
              id="seo-og-title"
              value={seo.ogTitle}
              onChange={(event) => onPatchSeo({ ogTitle: event.target.value })}
              placeholder="خالی = عنوان سئو"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="seo-og-desc">توضیح شبکه اجتماعی</FieldLabel>
            <Textarea
              id="seo-og-desc"
              value={seo.ogDescription}
              onChange={(event) =>
                onPatchSeo({ ogDescription: event.target.value })
              }
              placeholder="خالی = توضیح متا"
              rows={2}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="seo-og-image">تصویر شبکه اجتماعی</FieldLabel>
            <div className="flex gap-2">
              <Input
                id="seo-og-image"
                dir="ltr"
                value={seo.ogImage}
                onChange={(event) =>
                  onPatchSeo({ ogImage: event.target.value.trim() })
                }
                placeholder="خالی = تصویر شاخص"
                className="text-left font-mono text-xs"
              />
              {cover && !seo.ogImage && (
                <Button
                  size="sm"
                  variant="outline"
                  className="shrink-0"
                  onClick={() => onPatchSeo({ ogImage: cover })}
                >
                  تصویر شاخص
                </Button>
              )}
            </div>
          </Field>
        </div>
      )}
    </div>
  )
}

export function SeoPanel({
  post,
  content,
  words,
  onPatch,
}: {
  post: EditablePost
  content: Value
  words: number
  onPatch: DraftPatch
}) {
  const seo = post.seo
  const patchSeo = (patch: Partial<EditablePost["seo"]>) =>
    onPatch({ seo: { ...seo, ...patch } })

  const keyword = seo.focusKeyword.trim()
  const keywordLower = keyword.toLocaleLowerCase("fa")
  const effectiveTitle = seo.metaTitle.trim() || post.title.trim()
  const effectiveDesc = seo.metaDescription.trim() || post.excerpt.trim()
  const text = valueToText(content)
  const firstWords = text.split(/\s+/).filter(Boolean).slice(0, 100).join(" ")

  const checks: { ok: boolean; label: string }[] = [
    {
      ok: effectiveTitle.length >= 30 && effectiveTitle.length <= TITLE_TARGET,
      label: "طول عنوان سئو بین ۳۰ تا ۶۰ حرف",
    },
    {
      ok: effectiveDesc.length >= 120 && effectiveDesc.length <= DESC_TARGET,
      label: "طول توضیح متا بین ۱۲۰ تا ۱۶۰ حرف",
    },
    {
      ok:
        !keyword ||
        effectiveTitle.toLocaleLowerCase("fa").includes(keywordLower),
      label: "کلمه کلیدی در عنوان",
    },
    {
      ok: !keyword || post.slug.toLowerCase().includes(keywordLower),
      label: "کلمه کلیدی در نامک",
    },
    {
      ok: !keyword || firstWords.toLocaleLowerCase("fa").includes(keywordLower),
      label: "کلمه کلیدی در ۱۰۰ کلمه اول",
    },
    { ok: words >= 300, label: "متن حداقل ۳۰۰ کلمه" },
    { ok: post.cover.trim() !== "", label: "تصویر شاخص تنظیم شده" },
    { ok: post.excerpt.trim() !== "", label: "گزیده نوشته شده" },
  ]
  const passed = checks.filter((c) => c.ok).length
  const score = Math.round((passed / checks.length) * 100)
  const scoreTone =
    score >= 80
      ? "bg-emerald-500"
      : score >= 50
        ? "bg-amber-500"
        : "bg-destructive"

  return (
    <PanelBox
      icon={<SearchCheck />}
      title="سئو"
      action={
        <span className="text-xs font-medium tabular-nums">
          <span
            className={cn(
              score >= 80
                ? "text-emerald-500"
                : score >= 50
                  ? "text-amber-500"
                  : "text-destructive"
            )}
          >
            {toFaNumber(score)}
          </span>
          <span className="text-muted-foreground"> / {toFaNumber(100)}</span>
        </span>
      }
    >
      <SeoScore score={score} scoreTone={scoreTone} />
      <SeoSnippet
        slug={post.slug}
        title={effectiveTitle}
        description={effectiveDesc}
      />

      <Field>
        <div className="flex items-center justify-between">
          <FieldLabel htmlFor="seo-title">عنوان سئو</FieldLabel>
          <Counter length={seo.metaTitle.length} target={TITLE_TARGET} />
        </div>
        <Input
          id="seo-title"
          value={seo.metaTitle}
          onChange={(event) => patchSeo({ metaTitle: event.target.value })}
          placeholder={
            post.title || "اگر خالی باشد از عنوان نوشته استفاده می‌شود…"
          }
        />
      </Field>

      <Field>
        <div className="flex items-center justify-between">
          <FieldLabel htmlFor="seo-desc">توضیح متا</FieldLabel>
          <Counter length={seo.metaDescription.length} target={DESC_TARGET} />
        </div>
        <Textarea
          id="seo-desc"
          value={seo.metaDescription}
          onChange={(event) =>
            patchSeo({ metaDescription: event.target.value })
          }
          placeholder={post.excerpt || "اگر خالی باشد از گزیده استفاده می‌شود…"}
          rows={3}
        />
      </Field>

      <SeoSlugField
        slug={post.slug}
        postId={post.id}
        onSlugChange={(slug) => onPatch({ slug })}
      />

      <Field>
        <FieldLabel htmlFor="seo-keyword">کلمه کلیدی کانونی</FieldLabel>
        <Input
          id="seo-keyword"
          value={seo.focusKeyword}
          onChange={(event) => patchSeo({ focusKeyword: event.target.value })}
          placeholder="مثلاً سئو فروشگاه اینترنتی"
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="seo-canonical">آدرس متعارف (Canonical)</FieldLabel>
        <Input
          id="seo-canonical"
          dir="ltr"
          value={seo.canonical}
          onChange={(event) =>
            patchSeo({ canonical: event.target.value.trim() })
          }
          placeholder="خالی = خود صفحه"
          className="text-left font-mono text-xs"
        />
      </Field>

      <RobotRow
        label="عدم ایندکس (noindex)"
        description="صفحه در نتایج گوگل نمایش داده نشود"
        checked={seo.noindex}
        onToggle={(next) => patchSeo({ noindex: next })}
      />
      <RobotRow
        label="عدم دنبال‌کردن پیوندها (nofollow)"
        description="موتور جستجو پیوندهای صفحه را دنبال نکند"
        checked={seo.nofollow}
        onToggle={(next) => patchSeo({ nofollow: next })}
      />

      <OgFields seo={seo} cover={post.cover} onPatchSeo={patchSeo} />

      <ul className="flex flex-col gap-1.5 border-t border-border/60 pt-3">
        {checks.map((check) => (
          <CheckRow key={check.label} ok={check.ok} label={check.label} />
        ))}
      </ul>
    </PanelBox>
  )
}
