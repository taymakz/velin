"use client"

// Reusable Persian rich-text editor (shared by the blog post editor, the
// product description editor, …): basic blocks/marks, classic lists, links
// with autolink rules, code blocks and media. The parent remounts it per
// entity (key={id}) so a fresh editor starts from that content; edits stream
// out through onChange and the caller owns persistence.

import * as React from "react"
import { Copy } from "reicon-react"
import type { Value } from "platejs"
import { Plate, useEditorRef, usePlateEditor } from "platejs/react"

import { MarkdownPlugin } from "@platejs/markdown"
import remarkGfm from "remark-gfm"

import { Editor, EditorContainer } from "@workspace/ui/components/editor"
import { BasicNodesKit } from "@workspace/ui/components/editor/plugins/basic-nodes-kit"
import { CodeBlockKit } from "@workspace/ui/components/editor/plugins/code-block-kit"
import { LinkKit } from "@workspace/ui/components/editor/plugins/link-kit"
import { ListKit } from "@workspace/ui/components/editor/plugins/list-classic-kit"
import { MediaKit } from "@workspace/ui/components/editor/plugins/media-kit"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { toastManager } from "@workspace/ui/components/toast"
import { cn } from "@workspace/ui/lib/utils"

import { RichEditorToolbar, type EditorViewMode } from "./rich-editor-toolbar"

const EDITOR_PLUGINS = [
  ...BasicNodesKit,
  ...LinkKit,
  ...ListKit,
  ...CodeBlockKit,
  ...MediaKit,
  // Markdown serialization for the code view (+ Markdown paste handling and
  // GFM strikethrough/task-list/autolink rules).
  MarkdownPlugin.configure({
    options: { remarkPlugins: [remarkGfm] },
  }),
]

/**
 * Per-block writing direction, re-evaluated on every sweep (mount, keystrokes,
 * undo, turn-into…):
 * - blocks with text get `dir="auto"` - English-first lays out LTR,
 *   Persian-first RTL, each from its own first strong character;
 * - EMPTY blocks get explicit `dir="rtl"` (the editor default), because an
 *   empty `dir="auto"` block parks the caret on the left in Chromium.
 * React never manages `dir`, so Slate re-renders can't wipe it; the
 * getAttribute guard keeps the sweep cheap on large documents.
 *
 * `dir="auto"` breaks on list containers (ol/ul/li): their text lives inside
 * a child that itself carries a `dir` attribute, so auto-resolution finds no
 * eligible text and defaults to LTR - markers (numbers, bullets, checkboxes)
 * end up on the wrong side. Those get an explicit direction computed from
 * their first strong character instead.
 *
 * Inline links must carry NO dir attribute at all: an anchor with `dir=auto`
 * (or any explicit dir) makes the browser skip its text when resolving the
 * parent block's own `dir="auto"`, so link-only paragraphs flip to LTR.
 * Leaving the anchor unattributed lets bidi lay it out naturally and keeps
 * the parent's auto-resolution working.
 */
const STRONG_RTL =
  /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
const STRONG_LTR = /[A-Za-z\u00C0-\u02AF\u0370-\u04FF]/

function directionOfText(text: string): "rtl" | "ltr" {
  for (const char of text) {
    if (STRONG_RTL.test(char)) return "rtl"
    if (STRONG_LTR.test(char)) return "ltr"
  }
  return "rtl"
}

function applyAutoDir(root: HTMLElement | null) {
  if (!root) return
  const nodes = root.querySelectorAll('[data-slate-node="element"]')
  nodes.forEach((node) => {
    const element = node as HTMLElement
    const isList = /^(OL|UL|LI)$/.test(element.tagName)
    const isLink = element.tagName === "A"
    const hasText = (element.textContent ?? "").trim() !== ""
    const want = isList
      ? directionOfText(element.textContent ?? "")
      : isLink
        ? null
        : hasText
          ? "auto"
          : "rtl"
    if (want === null) {
      if (element.hasAttribute("dir")) element.removeAttribute("dir")
      return
    }
    if (element.getAttribute("dir") !== want) element.setAttribute("dir", want)
  })
}

/** Read-only Markdown view of the post with a copy button. Serialized from
    the live editor (Plate → mdast → string), so it always matches the rich
    content - including pasted Markdown, which the MarkdownPlugin converts
    back into blocks on paste. */
function CodeView({ value }: { value: Value }) {
  const editor = useEditorRef()
  const markdown = React.useMemo(() => {
    try {
      return editor.getApi(MarkdownPlugin).markdown.serialize({ value })
    } catch {
      return ""
    }
  }, [editor, value])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown)
      toastManager.add({ title: "کد Markdown کپی شد", type: "success" })
    } catch {
      toastManager.add({ title: "کپی ناموفق بود", type: "error" })
    }
  }

  return (
    <div dir="ltr" className="relative">
      <pre className="max-h-[640px] min-h-[420px] overflow-auto bg-zinc-950 p-4 pe-14 font-mono text-xs leading-6 break-all whitespace-pre-wrap text-zinc-100">
        <code>{markdown || " "}</code>
      </pre>
      <button
        type="button"
        onClick={handleCopy}
        title="کپی کد Markdown"
        aria-label="کپی کد Markdown"
        className="absolute inset-e-3 top-3 inline-flex size-7 items-center justify-center rounded-md text-zinc-400 transition-colors outline-none hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/50 [&_svg]:size-4"
      >
        <Copy size={16} />
      </button>
    </div>
  )
}

/**
 * The editable surface: stretches the Slate editable to the container height
 * and catches clicks that land outside it (empty container space, the side
 * gutters of the centered column) by focusing the editor - otherwise those
 * clicks fall through and nothing happens.
 *
 * Scrolling goes through the ScrollArea (thin flush-edge scrollbar + fade),
 * not the native scrollbar; the container just fills the viewport.
 */
function EditorSurface({
  view,
  className,
  children,
}: {
  view: EditorViewMode
  className?: string
  children: React.ReactNode
}) {
  const editor = useEditorRef()

  const handleMouseDown = (event: React.MouseEvent) => {
    if (view === "code") return
    const target = event.target as HTMLElement
    // Inside the editable Slate handles the click (caret placement, links…).
    if (target.closest("[data-slate-editor]")) return
    event.preventDefault()
    editor.tf.focus()
  }

  return (
    <ScrollArea
      className={cn(
        "flex flex-col **:data-[slot=scroll-area-content]:min-h-full",
        !className?.includes("min-h-0") && "min-h-[420px]",
        className
      )}
      onMouseDown={handleMouseDown}
    >
      <EditorContainer className="flex flex-col">{children}</EditorContainer>
    </ScrollArea>
  )
}

export function RichEditor({
  value,
  onChange,
  view,
  onViewChange,
  fullscreen,
  onToggleFullscreen,
  bare,
  placeholder = "شروع به نوشتن کنید… از نوار بالا قالب‌بندی را انتخاب کنید.",
  contentClassName,
}: {
  value: Value
  onChange: (value: Value) => void
  view: EditorViewMode
  onViewChange: (view: EditorViewMode) => void
  fullscreen: boolean
  onToggleFullscreen: () => void
  /** Full-bleed playground layout: flush toolbar, filling surface. */
  bare?: boolean
  /** Empty-block placeholder shown inside the editable. */
  placeholder?: string
  /** Extra classes for the editable surface (width/padding/typography). */
  contentClassName?: string
}) {
  const editor = usePlateEditor({
    plugins: EDITOR_PLUGINS,
    value,
  })
  const editableRef = React.useRef<HTMLDivElement | null>(null)

  // After every render (mount, keystrokes, undo, turn-into…) sweep new Slate
  // blocks for auto direction. Skipped in code mode where the editor is
  // unmounted; the sweep re-runs when returning to edit/preview.
  React.useEffect(() => {
    if (view !== "code") applyAutoDir(editableRef.current)
  })

  return (
    <Plate editor={editor} onChange={({ value }) => onChange(value)}>
      <RichEditorToolbar
        view={view}
        onViewChange={onViewChange}
        fullscreen={fullscreen}
        onToggleFullscreen={onToggleFullscreen}
        className={bare ? "rounded-none border-x-0 border-t-0" : undefined}
      />
      <EditorSurface
        view={view}
        className={bare ? "min-h-0 flex-1" : undefined}
      >
        {view === "code" ? (
          <CodeView value={value} />
        ) : (
          <Editor
            ref={editableRef}
            variant="none"
            dir="rtl"
            readOnly={view === "preview"}
            placeholder={placeholder}
            className={cn(
              "mx-auto w-full max-w-3xl flex-1 px-5 py-6 text-[15px] leading-8",
              contentClassName
            )}
          />
        )}
      </EditorSurface>
    </Plate>
  )
}
