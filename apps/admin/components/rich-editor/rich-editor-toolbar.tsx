"use client"

// Persian toolbar for the reusable Plate rich editor: block turn-into
// dropdown, marks, classic lists, link, media and history - built on Plate
// primitives with local Tooltip/DropdownMenu wrappers (Plate's own
// tooltip/content pieces assume Radix primitives, while this design system
// is Base UI).

import * as React from "react"
import {
  Bold,
  Check,
  CodeXml,
  Expand,
  Eye,
  FileCode,
  FileVideo2,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  Pilcrow,
  Redo2,
  Shrink,
  Strikethrough,
  TextQuote,
  Underline,
  Undo2,
} from "lucide-react"
import { KEYS, type TElement } from "platejs"
import { useEditorRef, useEditorSelector } from "platejs/react"
import { insertImage } from "@platejs/media"
import {
  useLinkToolbarButton,
  useLinkToolbarButtonState,
} from "@platejs/link/react"
import {
  useListToolbarButton,
  useListToolbarButtonState,
} from "@platejs/list-classic/react"
import { MarkToolbarButton } from "@workspace/ui/components/mark-toolbar-button"
import {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
} from "@workspace/ui/components/toolbar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { Tip } from "@workspace/ui/components/tooltip"
import {
  getBlockType,
  setBlockType,
} from "@workspace/ui/components/editor/transforms-classic"
import { useSelectionFragmentProp } from "platejs/react"
import { cn } from "@workspace/ui/lib/utils"

/** Local tooltip around a toolbar button. The button stays the interactive
    element (keyboard focus lands on it); hover/focus bubbles to the shim so
    the tooltip still opens. */
export function EditorTip({
  label,
  children,
}: {
  label: string
  children: React.ReactElement
}) {
  return (
    <Tip label={label} side="bottom">
      <span className="inline-flex">{children}</span>
    </Tip>
  )
}

const preventBlur = {
  onMouseDown: (event: React.MouseEvent) => event.preventDefault(),
} as const

function HistoryButtons() {
  const editor = useEditorRef()
  const canUndo = useEditorSelector(
    (editor) => editor.history.undos.length > 0,
    []
  )
  const canRedo = useEditorSelector(
    (editor) => editor.history.redos.length > 0,
    []
  )
  return (
    <>
      <EditorTip label="ازنو (Ctrl+Y)">
        <ToolbarButton
          disabled={!canRedo}
          onClick={() => editor.redo()}
          aria-label="ازنو"
          {...preventBlur}
        >
          <Redo2 />
        </ToolbarButton>
      </EditorTip>
      <EditorTip label="واگرد (Ctrl+Z)">
        <ToolbarButton
          disabled={!canUndo}
          onClick={() => editor.undo()}
          aria-label="واگرد"
          {...preventBlur}
        >
          <Undo2 />
        </ToolbarButton>
      </EditorTip>
    </>
  )
}

const MARK_ITEMS = [
  { nodeType: KEYS.bold, label: "درشت (Ctrl+B)", icon: <Bold /> },
  { nodeType: KEYS.italic, label: "کج (Ctrl+I)", icon: <Italic /> },
  {
    nodeType: KEYS.underline,
    label: "زیرخط‌دار (Ctrl+U)",
    icon: <Underline />,
  },
  { nodeType: KEYS.strikethrough, label: "خط‌خورده", icon: <Strikethrough /> },
  { nodeType: KEYS.code, label: "کد درون‌خطی (Ctrl+E)", icon: <CodeXml /> },
  {
    nodeType: KEYS.highlight,
    label: "هایلایت (Ctrl+Shift+H)",
    icon: <Highlighter />,
  },
] as const

function MarkButtons() {
  return (
    <>
      {MARK_ITEMS.map((item) => (
        <EditorTip key={item.nodeType} label={item.label}>
          <MarkToolbarButton
            nodeType={item.nodeType}
            aria-label={item.label}
            {...preventBlur}
          >
            {item.icon}
          </MarkToolbarButton>
        </EditorTip>
      ))}
    </>
  )
}

const LIST_ITEMS = [
  { nodeType: KEYS.ulClassic, label: "فهرست نقطه‌ای", icon: <List /> },
  { nodeType: KEYS.olClassic, label: "فهرست شماره‌دار", icon: <ListOrdered /> },
  { nodeType: KEYS.taskList, label: "چک‌لیست", icon: <ListTodo /> },
] as const

function ListButtons() {
  return (
    <>
      {LIST_ITEMS.map((item) => (
        <ListButton
          key={item.nodeType}
          nodeType={item.nodeType}
          label={item.label}
        >
          {item.icon}
        </ListButton>
      ))}
    </>
  )
}

function ListButton({
  nodeType,
  label,
  children,
}: {
  nodeType: string
  label: string
  children: React.ReactNode
}) {
  const state = useListToolbarButtonState({ nodeType })
  const { props: buttonProps } = useListToolbarButton(state)
  return (
    <EditorTip label={label}>
      <ToolbarButton aria-label={label} {...preventBlur} {...buttonProps}>
        {children}
      </ToolbarButton>
    </EditorTip>
  )
}

function LinkButton() {
  const state = useLinkToolbarButtonState()
  const { props: buttonProps } = useLinkToolbarButton(state)
  return (
    <EditorTip label="پیوند (Ctrl+K)">
      <ToolbarButton
        aria-label="پیوند"
        data-plate-focus
        {...preventBlur}
        {...buttonProps}
      >
        <Link2 />
      </ToolbarButton>
    </EditorTip>
  )
}

/** Image / video insert buttons: file picker + data-URL insert (the template
    has no upload backend, so media lives inline in the document). */
function MediaButtons() {
  const editor = useEditorRef()
  const imageInputRef = React.useRef<HTMLInputElement>(null)
  const videoInputRef = React.useRef<HTMLInputElement>(null)

  const insertFile = (file: File | undefined, kind: "img" | "video") => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const url = String(reader.result)
      if (kind === "img") {
        insertImage(editor, url)
      } else {
        editor.tf.insertNodes({
          type: KEYS.video,
          url,
          children: [{ text: "" }],
        })
      }
      editor.tf.focus()
    }
    reader.readAsDataURL(file)
  }

  return (
    <>
      <EditorTip label="افزودن تصویر">
        <ToolbarButton
          aria-label="افزودن تصویر"
          onClick={() => imageInputRef.current?.click()}
          {...preventBlur}
        >
          <ImagePlus />
        </ToolbarButton>
      </EditorTip>
      <EditorTip label="افزودن ویدیو">
        <ToolbarButton
          aria-label="افزودن ویدیو"
          onClick={() => videoInputRef.current?.click()}
          {...preventBlur}
        >
          <FileVideo2 />
        </ToolbarButton>
      </EditorTip>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          insertFile(event.target.files?.[0], "img")
          event.target.value = ""
        }}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        hidden
        onChange={(event) => {
          insertFile(event.target.files?.[0], "video")
          event.target.value = ""
        }}
      />
    </>
  )
}

const TURN_INTO_ITEMS = [
  { value: KEYS.p, label: "متن", icon: <Pilcrow /> },
  { value: "h1", label: "تیتر ۱", icon: <Heading1 /> },
  { value: "h2", label: "تیتر ۲", icon: <Heading2 /> },
  { value: "h3", label: "تیتر ۳", icon: <Heading3 /> },
  { value: KEYS.ulClassic, label: "فهرست نقطه‌ای", icon: <List /> },
  { value: KEYS.olClassic, label: "فهرست شماره‌دار", icon: <ListOrdered /> },
  { value: KEYS.taskList, label: "چک‌لیست", icon: <ListTodo /> },
  { value: KEYS.blockquote, label: "نقل‌قول", icon: <TextQuote /> },
  { value: KEYS.codeBlock, label: "بلوک کد", icon: <FileCode /> },
] as const

function TurnIntoDropdown() {
  const editor = useEditorRef()
  const [open, setOpen] = React.useState(false)
  const value = useSelectionFragmentProp({
    defaultValue: KEYS.p,
    getProp: (node) => getBlockType(node as TElement),
  })
  const selectedItem =
    TURN_INTO_ITEMS.find((item) => item.value === (value ?? KEYS.p)) ??
    TURN_INTO_ITEMS[0]!

  return (
    <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
      {/* Span shim carries the trigger props + anchor ref (ToolbarButton
          doesn't forward refs); the button inside stays keyboard-focusable
          and its clicks bubble up to open the menu. nativeButton is off
          because the render target is a span, not a native button. */}
      <DropdownMenuTrigger
        nativeButton={false}
        render={<span className="inline-flex" />}
      >
        <ToolbarButton
          className="min-w-28"
          pressed={open}
          isDropdown
          aria-label="نوع بلاک"
        >
          {selectedItem.label}
        </ToolbarButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        dir="rtl"
        className="ignore-click-outside/toolbar min-w-0 text-right"
        align="start"
      >
        {TURN_INTO_ITEMS.map((item) => {
          const active = item.value === (value ?? KEYS.p)
          return (
            <DropdownMenuItem
              key={item.value}
              onClick={() => {
                setBlockType(editor, item.value)
                editor.tf.focus()
              }}
              className={cn(
                "ps-7",
                active && "bg-accent text-accent-foreground"
              )}
            >
              <span className="pointer-events-none absolute inset-s-2 flex size-3.5 items-center justify-center">
                {active && <Check className="size-3.5" />}
              </span>
              {item.icon}
              {item.label}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export type EditorViewMode = "edit" | "preview" | "code"

/** Formatting toolbar rendered inside <Plate>. The view cluster (code,
    preview, fullscreen) always stays visible at the end - the formatting
    groups only make sense while editing. */
export function RichEditorToolbar({
  fullscreen,
  onToggleFullscreen,
  view,
  onViewChange,
  className,
}: {
  fullscreen: boolean
  onToggleFullscreen: () => void
  view: EditorViewMode
  onViewChange: (view: EditorViewMode) => void
  className?: string
}) {
  // Explicit dir: Radix Toolbar defaults to LTR without a DirectionProvider,
  // which mirrored the turn-into trigger (label/chevron order) wrongly.
  return (
    <Toolbar
      dir="rtl"
      className={cn(
        "w-full justify-start gap-0 overflow-x-auto rounded-t-xl border-b border-border bg-card p-1",
        className
      )}
    >
      {view === "edit" && (
        <>
          <ToolbarGroup>
            <TurnIntoDropdown />
          </ToolbarGroup>
          <ToolbarGroup>
            <MarkButtons />
          </ToolbarGroup>
          <ToolbarGroup>
            <ListButtons />
            <LinkButton />
            <MediaButtons />
          </ToolbarGroup>
          <ToolbarGroup>
            <HistoryButtons />
          </ToolbarGroup>
        </>
      )}
      <span className="ms-auto inline-flex shrink-0 items-center">
        <EditorTip
          label={view === "code" ? "بازگشت به ویرایشگر" : "حالت Markdown"}
        >
          <ToolbarButton
            pressed={view === "code"}
            aria-label="حالت Markdown"
            onClick={() => onViewChange(view === "code" ? "edit" : "code")}
          >
            <CodeXml />
          </ToolbarButton>
        </EditorTip>
        <EditorTip
          label={view === "preview" ? "بازگشت به ویرایشگر" : "پیش‌نمایش"}
        >
          <ToolbarButton
            pressed={view === "preview"}
            aria-label="پیش‌نمایش"
            onClick={() =>
              onViewChange(view === "preview" ? "edit" : "preview")
            }
          >
            <Eye />
          </ToolbarButton>
        </EditorTip>
        <EditorTip label={fullscreen ? "خروج از تمام‌صفحه" : "تمام‌صفحه"}>
          <ToolbarButton
            aria-label={fullscreen ? "خروج از تمام‌صفحه" : "تمام‌صفحه"}
            onClick={onToggleFullscreen}
          >
            {fullscreen ? <Shrink /> : <Expand />}
          </ToolbarButton>
        </EditorTip>
      </span>
    </Toolbar>
  )
}
