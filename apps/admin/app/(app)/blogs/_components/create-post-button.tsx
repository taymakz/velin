"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Check, Loader2, Plus, X } from "lucide-react"
import { Translate } from "reicon-react"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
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
import { useDebouncedCallback } from "@workspace/ui/hooks/use-debounced-callback"
import { toLatinSlug } from "@workspace/ui/lib/persian-slug"

import { createDraftPost, slugTaken } from "../_data/post-store"

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const MIN_LENGTH = 3
const MAX_LENGTH = 64

type SlugState =
  | { kind: "idle" }
  | { kind: "typing" }
  | { kind: "checking" }
  | { kind: "ok" }
  | { kind: "error"; message: string }

function formatMessage(slug: string): string | null {
  if (!slug) return "نامک نمی‌تواند خالی باشد."
  if (slug.length < MIN_LENGTH) return `نامک باید حداقل ${MIN_LENGTH} حرف باشد.`
  if (slug.length > MAX_LENGTH)
    return `نامک باید حداکثر ${MAX_LENGTH} حرف باشد.`
  if (!SLUG_PATTERN.test(slug))
    return "فقط حروف کوچک انگلیسی، عدد و خط تیره (بدون خط تیره اول و آخر)."
  return null
}

function sanitizeLatin(value: string): string {
  return toLatinSlug(value)
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_LENGTH)
}

/** Header action: ghost "نوشته جدید" button opening a responsive dialog that
    only asks for the post slug (LTR). The slug is validated - format plus
    debounced uniqueness - and the new pre-DRAFT post opens in the editor. */
export function CreatePostButton() {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [slug, setSlug] = React.useState("")
  const [state, setState] = React.useState<SlugState>({ kind: "idle" })

  const runCheck = React.useCallback((value: string) => {
    const trimmed = value.trim().toLowerCase()
    const formatError = formatMessage(trimmed)
    if (formatError) {
      setState({ kind: "error", message: formatError })
      return
    }
    if (slugTaken(trimmed)) {
      setState({ kind: "error", message: "این نامک قبلاً استفاده شده است." })
      return
    }
    setState({ kind: "ok" })
  }, [])

  const debouncedCheck = useDebouncedCallback(runCheck, { delay: 400 })

  const reset = React.useCallback(() => {
    setSlug("")
    setState({ kind: "idle" })
    debouncedCheck.cancel()
  }, [debouncedCheck])

  const handleChange = (value: string) => {
    // Keep the field LTR-clean while typing: lowercase + spaces to hyphens.
    const normalized = value.toLowerCase().replace(/[\s_]+/g, "-")
    setSlug(normalized)
    if (!normalized.trim()) {
      debouncedCheck.cancel()
      setState({ kind: "idle" })
      return
    }
    setState({ kind: "typing" })
    debouncedCheck.call(normalized)
  }

  const canLatinize = /[^a-z0-9\s_-]/.test(slug)

  const handleLatinize = () => {
    const latin = sanitizeLatin(slug)
    setSlug(latin)
    if (!latin) {
      debouncedCheck.cancel()
      setState({ kind: "idle" })
      return
    }
    setState({ kind: "checking" })
    debouncedCheck.call(latin)
  }

  // The button stays disabled until the debounced check passes for the exact
  // current value, so by the time this runs the slug is valid and unique -
  // creation itself is synchronous and local.
  const handleSubmit = async () => {
    const finalSlug = slug.trim().toLowerCase()
    const post = createDraftPost(finalSlug)
    toastManager.add({
      title: "پیش‌نویس ساخته شد",
      description:
        "نوشته در حالت پیش‌نویس باز شد؛ هر وقت آماده بود منتشرش کنید.",
      type: "success",
    })
    setOpen(false)
    reset()
    router.push(`/blogs/${post.id}`)
  }

  const invalid = state.kind === "error"
  const pending = state.kind === "typing" || state.kind === "checking"

  return (
    <>
      <Button
        leadingIcon={Plus}
        size="sm"
        variant="ghost"
        onClick={() => setOpen(true)}
      >
        نوشته جدید
      </Button>

      <ResponsiveDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) reset()
        }}
      >
        <ResponsiveDialogPopup dir="rtl" className="max-w-md">
          <ResponsiveDialogHeader className="text-right">
            <ResponsiveDialogTitle>نوشته جدید</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              پس از ایجاد، به صفحه ویرایش نوشته هدایت می‌شوید.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <ResponsiveDialogPanel className="space-y-4">
            <Field data-invalid={invalid || undefined}>
              <FieldLabel htmlFor="new-post-slug">نامک</FieldLabel>
              <InputGroup data-invalid={invalid || undefined}>
                <InputGroupInput
                  id="new-post-slug"
                  dir="ltr"
                  lang="en"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="my-first-post"
                  value={slug}
                  onChange={(event) => handleChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && state.kind === "ok") {
                      event.preventDefault()
                      void handleSubmit()
                    }
                  }}
                  aria-invalid={invalid || undefined}
                  className="text-left font-mono"
                />
                {canLatinize && (
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      type="button"
                      onClick={handleLatinize}
                      title="تبدیل به حروف لاتین"
                    >
                      <Translate size={14} />
                      لاتین‌سازی
                    </InputGroupButton>
                  </InputGroupAddon>
                )}
                <InputGroupAddon align="inline-start">
                  {pending ? (
                    <Loader2
                      size={14}
                      className="animate-spin text-muted-foreground"
                    />
                  ) : state.kind === "ok" ? (
                    <Check size={14} className="text-emerald-500" />
                  ) : invalid ? (
                    <X size={14} className="text-destructive" />
                  ) : null}
                </InputGroupAddon>
              </InputGroup>
              <div
                dir="ltr"
                className="truncate text-left font-mono text-xs text-muted-foreground"
              >
                /blogs/{slug.trim().toLowerCase() || "…"}
              </div>
              {invalid && <FieldError>{state.message}</FieldError>}
            </Field>
          </ResponsiveDialogPanel>

          <ResponsiveDialogFooter>
            <ResponsiveDialogDesktopOnly>
              <ResponsiveDialogClose
                render={<Button variant="ghost" type="button" />}
              >
                انصراف
              </ResponsiveDialogClose>
            </ResponsiveDialogDesktopOnly>
            <Button
              leadingIcon={Plus}
              type="button"
              loading={pending}
              onClick={() => void handleSubmit()}
              disabled={state.kind !== "ok"}
            >
              ایجاد و ادامه در ویرایشگر
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogPopup>
      </ResponsiveDialog>
    </>
  )
}
