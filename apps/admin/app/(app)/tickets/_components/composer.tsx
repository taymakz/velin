"use client"

import * as React from "react"

import { createShader, playSweep, ACCENTS, accentChain } from "glimm"
import {
  ArrowUpIcon,
  FileIcon,
  MicIcon,
  PaperclipIcon,
  SearchIcon,
  SquareIcon,
} from "lucide-react"

import { Input } from "@workspace/ui/components/input"
import {
  ResponsiveDialog,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { Tip } from "@workspace/ui/components/tooltip"
import { FAQ_ITEMS, MESSAGE_TEMPLATES } from "../_data/chats"
import { cn } from "@workspace/ui/lib/utils"

/** Full-spectrum rainbow for the send sweep (built-in prism palette is
    only cyan→indigo→magenta). */
const RAINBOW = accentChain([
  ACCENTS.red,
  ACCENTS.orange,
  ACCENTS.yellow,
  ACCENTS.green,
  ACCENTS.cyan,
  ACCENTS.blue,
  ACCENTS.purple,
])

/** Composer tooltip delay (ms). */
const TOOLTIP_DELAY = 200

function Icon(props: React.ComponentProps<"svg">) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    />
  )
}

type MenuRow = {
  key: string
  name: string
  desc: string
  action?: "files" | "templates" | "faq"
}

const SOURCES: MenuRow[] = [
  {
    key: "files",
    name: "انتخاب فایل‌ها",
    desc: "پیوست از رایانه",
    action: "files",
  },
  {
    key: "template",
    name: "قالب پاسخ",
    desc: "پاسخ‌های آماده پشتیبانی",
    action: "templates",
  },
  {
    key: "faq",
    name: "پرسش‌های متداول",
    desc: "درج پاسخ راهنما",
    action: "faq",
  },
  { key: "order", name: "سفارش مشتری", desc: "درج شناسه سفارش" },
]

const COMMANDS: MenuRow[] = [
  { key: "خلاصه", name: "/خلاصه", desc: "خلاصه گفتگو تا این لحظه" },
  { key: "پاسخ", name: "/پاسخ-آماده", desc: "درج پاسخ آماده" },
  { key: "وضعیت", name: "/تغییر-وضعیت", desc: "تغییر وضعیت تیکت" },
  { key: "ارجاع", name: "/ارجاع", desc: "ارجاع به تیم دیگر" },
]

const DICTATION = "لطفاً وضعیت سفارش من را بررسی می‌کنید؟"
const MAX_DRAFT_HEIGHT = 96

/** The last @word or /word being typed, if any. */
function parseToken(
  draft: string
): { kind: "at" | "slash"; query: string; start: number } | null {
  const match = /(^|\s)([@/])([\w\u0600-\u06FF-]*)$/.exec(draft)
  if (!match) return null
  return {
    kind: match[2]! === "@" ? "at" : "slash",
    query: match[3]!.toLowerCase(),
    start: match.index + match[1]!.length,
  }
}

/** First strong character decides the draft direction (Farsi → RTL). */
function draftDirection(draft: string): "rtl" | "ltr" {
  const m = /([\u0590-\u05FF\u0600-\u06FF])|([A-Za-z])/.exec(draft)
  if (!m) return "rtl"
  return m[1] ? "rtl" : "ltr"
}

/** Glimm sweep across the composer shell. Hooked so the shader lifecycle
    stays out of the component. */
function useGlimmSweep(
  canvasRef: React.RefObject<HTMLCanvasElement | null>
): () => void {
  const shaderRef = React.useRef<ReturnType<typeof createShader> | null>(null)
  const sweepingRef = React.useRef(false)

  // Pin the shader's random hue phase so every sweep looks the same.
  const makeShader = React.useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const random = Math.random
    Math.random = () => 0
    try {
      return createShader({
        canvas,
        palette: RAINBOW,
        direction: "ltr",
        bandTight: 10,
        swellAmount: 0.85,
      })
    } finally {
      Math.random = random
    }
  }, [canvasRef])

  React.useEffect(() => {
    shaderRef.current = makeShader()
    return () => {
      shaderRef.current?.destroy()
      shaderRef.current = null
    }
  }, [makeShader])

  return React.useCallback(() => {
    if (sweepingRef.current) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    // Recreate per sweep so uTime restarts at 0 - identical every trigger.
    shaderRef.current?.destroy()
    shaderRef.current = makeShader()
    const shader = shaderRef.current
    if (!shader) return
    sweepingRef.current = true
    const sweep = playSweep(shader, {
      palette: RAINBOW,
      direction: "ltr",
      sweepMs: 570,
      outroMs: 80,
      peakAlpha: 1.3,
      bandTight: 10,
      brightness: 1.4,
      swellAmount: 1,
      waveSpeed: 1.8,
      easing: "easeOutExpo",
    })
    sweep.done.finally(() => {
      sweepingRef.current = false
      // The gradient is only for the send moment - tear the shader down so
      // nothing lingers on the canvas afterwards.
      shaderRef.current?.destroy()
      shaderRef.current = null
    })
  }, [makeShader])
}

/** The @ sources / / commands popup with a highlighted active row. */
function ComposerMenu({
  rows,
  active,
  onPick,
}: {
  rows: MenuRow[]
  active: number
  onPick: (row: MenuRow) => void
}) {
  if (rows.length === 0) return null
  return (
    <div className="absolute inset-x-0 bottom-full z-10 mb-2 overflow-hidden rounded-lg border border-border/60 bg-card p-1 shadow-md">
      {rows.map((row, i) => (
        <button
          key={row.key}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onPick(row)}
          className={cn(
            "flex h-9 w-full items-center gap-2.5 rounded-md px-2 text-start transition-colors",
            i === active ? "bg-accent" : "hover:bg-muted"
          )}
        >
          <span className="shrink-0 text-[13px] font-medium">{row.name}</span>
          <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
            {row.desc}
          </span>
        </button>
      ))}
    </div>
  )
}

/** Attachment chips with per-chip remove buttons. */
function AttachmentChips({
  files,
  onRemove,
}: {
  files: { id: number; file: File }[]
  onRemove: (id: number) => void
}) {
  if (files.length === 0) return null
  return (
    <div className="flex flex-wrap gap-1.5 px-0.5 pt-0.5">
      {files.map(({ id, file }) => (
        <span
          key={id}
          className="flex h-6.5 items-center gap-1.5 rounded-full bg-muted py-1 ps-1.5 pe-1 text-[11.5px] text-muted-foreground"
        >
          <FileIcon className="size-3 shrink-0" aria-hidden="true" />
          <span className="max-w-36 truncate">{file.name}</span>
          <span
            dir="ltr"
            className="shrink-0 text-[10px] tabular-nums opacity-70"
          >
            {(file.size / 1024).toFixed(0)}KB
          </span>
          <button
            type="button"
            aria-label={`حذف ${file.name}`}
            onClick={() => onRemove(id)}
            className="-my-1 flex size-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Icon className="size-2.5" strokeWidth={2.5}>
              <path d="M18 6L6 18M6 6l12 12" />
            </Icon>
          </button>
        </span>
      ))}
    </div>
  )
}

/** Searchable picker dialog (reply templates / FAQ). Selecting a row
    inserts its text into the draft. */
function PickerDialog({
  kind,
  open,
  onOpenChange,
  onPick,
}: {
  kind: "templates" | "faq"
  open: boolean
  onOpenChange: (open: boolean) => void
  onPick: (text: string) => void
}) {
  const [query, setQuery] = React.useState("")
  const isTemplates = kind === "templates"
  const templateRows = MESSAGE_TEMPLATES.filter((t) =>
    t.name.includes(query.trim())
  )
  const faqRows = FAQ_ITEMS.filter(
    (f) => f.q.includes(query.trim()) || f.a.includes(query.trim())
  )
  const rows = isTemplates ? templateRows.length : faqRows.length

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogPopup dir="rtl" className="max-w-lg">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>
            {isTemplates ? "قالب‌های پاسخ آماده" : "پرسش‌های متداول"}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {isTemplates
              ? "یک قالب را انتخاب کنید تا در متن پیام درج شود."
              : "پاسخ پرسش را انتخاب کنید تا در متن پیام درج شود."}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogPanel className="space-y-3 px-4 pb-2">
          <div className="relative">
            <SearchIcon
              aria-hidden="true"
              className="absolute inset-y-0 inset-s-2.5 my-auto size-4 text-muted-foreground"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو…"
              className="ps-8"
            />
          </div>
          <div className="-mx-4 no-scrollbar max-h-[50vh] space-y-1.5 overflow-y-auto px-4">
            {rows === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                موردی یافت نشد.
              </p>
            ) : isTemplates ? (
              templateRows.map((t) => (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => {
                    onPick(t.text)
                    onOpenChange(false)
                  }}
                  className="flex w-full flex-col items-start gap-1 rounded-lg border border-border/60 p-3 text-start transition-colors hover:bg-muted/50"
                >
                  <span className="text-sm font-medium">{t.name}</span>
                  <span className="line-clamp-2 text-xs text-muted-foreground">
                    {t.text}
                  </span>
                </button>
              ))
            ) : (
              faqRows.map((f) => (
                <button
                  key={f.q}
                  type="button"
                  onClick={() => {
                    onPick(f.a)
                    onOpenChange(false)
                  }}
                  className="flex w-full flex-col items-start gap-1 rounded-lg border border-border/60 p-3 text-start transition-colors hover:bg-muted/50"
                >
                  <span className="text-sm font-medium">{f.q}</span>
                  <span className="line-clamp-2 text-xs text-muted-foreground">
                    {f.a}
                  </span>
                </button>
              ))
            )}
          </div>
        </ResponsiveDialogPanel>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/** Telegram-style composer: multi-select file attachments, searchable reply
    template / FAQ dialogs, keyboard-navigable @ and / menus, simulated
    dictation, and a glimm rainbow sweep on send. Per-draft direction. */
export function Composer({
  onSend,
  placeholder = "پیام…",
}: {
  onSend: (text: string, files: File[]) => void
  placeholder?: string
}) {
  const [draft, setDraft] = React.useState("")
  const [dismissed, setDismissed] = React.useState(false)
  const [attachments, setAttachments] = React.useState<
    { id: number; file: File }[]
  >([])
  const [active, setActive] = React.useState(0)
  const [listening, setListening] = React.useState(false)
  const [picker, setPicker] = React.useState<"templates" | "faq" | null>(null)
  const nextAttachmentId = React.useRef(1)
  const inputRef = React.useRef<HTMLTextAreaElement>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const glimmRef = React.useRef<HTMLCanvasElement>(null)
  const celebrate = useGlimmSweep(glimmRef)

  const token = dismissed ? null : parseToken(draft)
  const menu = token?.kind ?? null
  const query = token?.query ?? ""
  const rows = (
    menu === "at"
      ? SOURCES.filter((s) => s.name.toLowerCase().includes(query))
      : menu === "slash"
        ? COMMANDS.filter((c) => c.name.slice(1).startsWith(query))
        : []
  ) as MenuRow[]

  React.useEffect(() => setActive(0), [menu, query])

  /* Dictation resolves after a beat, like a real transcript landing. */
  React.useEffect(() => {
    if (!listening) return
    const t = setTimeout(() => {
      setDraft((current) =>
        current ? `${current.trimEnd()} ${DICTATION}` : DICTATION
      )
      setListening(false)
      inputRef.current?.focus()
    }, 2200)
    return () => clearTimeout(t)
  }, [listening])

  /* Grow the textarea with its content, up to a compact maximum. */
  React.useEffect(() => {
    const input = inputRef.current
    if (!input) return
    input.style.height = "0px"
    const contentHeight = input.scrollHeight
    input.style.height = `${Math.min(Math.max(contentHeight, 24), MAX_DRAFT_HEIGHT)}px`
    input.style.overflowY = contentHeight > MAX_DRAFT_HEIGHT ? "auto" : "hidden"
  }, [draft])

  /* The info rail talks to the composer through a window event: "focus"
     jumps to the draft, "insert" appends a macro/template and focuses. */
  React.useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent).detail as
        { type: "focus" } | { type: "insert"; text: string } | undefined
      if (!detail) return
      if (detail.type === "focus") {
        inputRef.current?.focus()
      } else if (detail.type === "insert") {
        setDraft((current) =>
          current
            ? `${current}
${detail.text}`
            : detail.text
        )
        inputRef.current?.focus()
      }
    }
    window.addEventListener("tickets:composer", handler)
    return () => window.removeEventListener("tickets:composer", handler)
  }, [])

  /* Clicking outside closes the open menu. */
  React.useEffect(() => {
    if (!menu) return
    const close = (event: PointerEvent) => {
      if (!(event.target as Element).closest("[data-composer]")) {
        setDismissed(true)
      }
    }
    document.addEventListener("pointerdown", close)
    return () => document.removeEventListener("pointerdown", close)
  }, [menu])

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return
    const picked = Array.from(files).map((file) => ({
      id: nextAttachmentId.current++,
      file,
    }))
    setAttachments((current) => [...current, ...picked])
    setDismissed(false)
  }

  const canSend = draft.trim().length > 0 || attachments.length > 0

  const pick = (row: MenuRow) => {
    if (row.action) {
      // Action rows consume the @/ token - the trigger characters don't stay
      // in the draft.
      if (token) {
        setDraft(
          (current) =>
            current.slice(0, token.start) +
            current.slice(token.start + token.query.length + 1)
        )
      }
      if (row.action === "files") {
        fileInputRef.current?.click()
      } else {
        setPicker(row.action)
      }
    } else {
      setDraft((current) =>
        token
          ? current.slice(0, token.start) + `${row.name} `
          : `${current}${row.name} `
      )
    }
    setDismissed(false)
    inputRef.current?.focus()
  }

  const insertAtCursor = (text: string) => {
    setDraft((current) => (current ? `${current.trimEnd()}\n${text}` : text))
    inputRef.current?.focus()
  }

  const send = () => {
    if (!canSend) return
    onSend(
      draft.trim(),
      attachments.map((a) => a.file)
    )
    setDraft("")
    setAttachments([])
    setDismissed(false)
    celebrate()
    inputRef.current?.focus()
  }

  return (
    <div
      data-composer
      className="w-full"
      onKeyDown={(e) => {
        if (menu && rows.length > 0) {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault()
            setActive(
              (current) =>
                (current + (e.key === "ArrowDown" ? 1 : rows.length - 1)) %
                rows.length
            )
            return
          }
          if ((e.key === "Enter" && !e.shiftKey) || e.key === "Tab") {
            e.preventDefault()
            const row = rows[active]
            if (row) pick(row)
            return
          }
        }
        if (e.key === "Escape") setDismissed(true)
      }}
    >
      {/* multi-select file picker */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => {
          addFiles(e.target.files)
          e.target.value = ""
        }}
      />

      <div className="relative">
        {menu ? (
          <ComposerMenu rows={rows} active={active} onPick={pick} />
        ) : null}

        {/* composer shell */}
        <div className="relative isolate flex flex-col gap-1.5 overflow-hidden rounded-xl border border-border bg-card p-1.5 shadow-xs transition-colors focus-within:border-ring/60">
          <canvas
            ref={glimmRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
            style={{ borderRadius: "inherit" }}
          />

          <AttachmentChips
            files={attachments}
            onRemove={(id) =>
              setAttachments((current) => current.filter((f) => f.id !== id))
            }
          />

          <div className="grid grid-cols-[28px_minmax(0,1fr)_28px_28px] items-end gap-x-1">
            <Tip label="انتخاب فایل‌ها" delay={TOOLTIP_DELAY}>
              <button
                type="button"
                aria-label="انتخاب فایل‌ها"
                onClick={() => fileInputRef.current?.click()}
                className="col-start-1 row-start-1 flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <PaperclipIcon className="size-4" />
              </button>
            </Tip>

            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              dir={draftDirection(draft)}
              onChange={(e) => {
                setDraft(e.target.value)
                setDismissed(false)
              }}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing &&
                  !menu
                ) {
                  e.preventDefault()
                  send()
                }
              }}
              placeholder={listening ? "در حال شنیدن…" : placeholder}
              aria-label="پیام"
              className="col-start-2 row-start-1 min-h-7 w-full min-w-0 resize-none bg-transparent px-1 py-1 text-[13px] leading-5 wrap-anywhere text-foreground outline-none placeholder:text-muted-foreground"
            />

            <Tip
              delay={TOOLTIP_DELAY}
              label={listening ? "توقف گفتار" : "گفتار"}
            >
              <button
                type="button"
                aria-label={listening ? "توقف گفتار" : "گفتار"}
                aria-pressed={listening}
                onClick={() => setListening((current) => !current)}
                className={cn(
                  "col-start-3 row-start-1 flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors",
                  listening
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                {listening ? (
                  <SquareIcon className="size-3.5" />
                ) : (
                  <MicIcon className="size-4" />
                )}
              </button>
            </Tip>

            <button
              type="button"
              aria-label="ارسال"
              disabled={!canSend}
              onClick={send}
              className="col-start-4 row-start-1 flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors enabled:bg-primary enabled:text-primary-foreground enabled:hover:bg-primary/90 disabled:text-muted-foreground/50"
            >
              <ArrowUpIcon className="size-4" strokeWidth={2.4} />
            </button>
          </div>
        </div>
      </div>

      {picker ? (
        <PickerDialog
          key={picker}
          kind={picker}
          open
          onOpenChange={(open) => {
            if (!open) setPicker(null)
          }}
          onPick={insertAtCursor}
        />
      ) : null}
    </div>
  )
}
