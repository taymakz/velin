"use client"

import * as React from "react"
import {
  FileArchiveIcon,
  FileAudioIcon,
  FileCodeIcon,
  FileCogIcon,
  FileIcon,
  FileTextIcon,
  FileVideoIcon,
  ImageIcon,
  UploadCloudIcon,
  XIcon,
} from "lucide-react"

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@workspace/ui/components/attachment"
import { Button } from "@workspace/ui/components/button"
import { Progress } from "@workspace/ui/components/progress"
import { Spinner } from "@workspace/ui/components/spinner"
import { toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

// ── types ────────────────────────────────────────────────────────────────────

export type FileUploadStatus =
  "idle" | "uploading" | "processing" | "done" | "error"

/** Handed to `onUpload` so the flow can report its own progress. */
export type FileUploadHelpers = {
  onProgress: (percent: number) => void
  onProcessing: () => void
  /** `result` reaches `onUploaded` once the file is stored. */
  onSuccess: (result?: unknown) => void
  onError: (message: string) => void
}

/** One file in the list plus everything the UI needs to render it. */
export type FileUploadEntry = {
  id: string
  file: File
  status: FileUploadStatus
  /** 0–100. */
  progress: number
  error: string | null
  /** Whatever `onSuccess` was handed - a URL, an id, a parsed payload. */
  result: unknown
}

export type FileUploadProps = {
  /** Controlled file list. */
  value?: File[]
  defaultValue?: File[]
  onValueChange?: (files: File[]) => void
  /** Status given to `defaultValue` files - `"done"` for already-stored ones. */
  defaultStatus?: FileUploadStatus
  /** Comma-separated, e.g. `".svg,image/svg+xml"` or `"image/*"`. */
  accept?: string
  multiple?: boolean
  maxFiles?: number
  /** Bytes. */
  maxSize?: number
  disabled?: boolean
  invalid?: boolean
  /** Return a message to reject a file, or nothing to accept it. */
  onValidate?: (file: File) => string | null | undefined
  onReject?: (file: File, message: string) => void
  /**
   * Runs the transfer. Omit it when the file only has to be held in state -
   * entries then move straight to `done`.
   */
  onUpload?: (file: File, helpers: FileUploadHelpers) => void | Promise<void>
  /** Fires when a transfer finishes, with whatever `onSuccess` received. */
  onUploaded?: (file: File, result: unknown) => void
  className?: string
  children?: React.ReactNode
}

type FileUploadContextValue = {
  entries: FileUploadEntry[]
  accept: string | undefined
  multiple: boolean
  disabled: boolean
  invalid: boolean
  dragging: boolean
  /** Cap on the list, when the caller set one. */
  maxFiles: number | undefined
  openPicker: () => void
  addFiles: (files: File[]) => void
  setDragging: (active: boolean) => void
  remove: (id: string) => void
  clear: () => void
}

// ── internals ────────────────────────────────────────────────────────────────

let entrySeq = 0

function nextEntryId(): string {
  entrySeq += 1
  return `upload-${entrySeq}`
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "۰ بایت"
  const units = ["بایت", "کیلوبایت", "مگابایت", "گیگابایت"]
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  )
  const value = bytes / 1024 ** exponent
  const rounded =
    exponent === 0 ? Math.round(value) : Math.round(value * 10) / 10
  return `${toFaNumber(rounded)} ${units[exponent]}`
}

function isImageFile(file: File): boolean {
  return file.type.startsWith("image/")
}

function fileIconFor(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? ""
  const { type } = file

  if (type.startsWith("video/")) return <FileVideoIcon />
  if (type.startsWith("audio/")) return <FileAudioIcon />
  if (isImageFile(file)) return <ImageIcon />
  if (
    type.startsWith("text/") ||
    ["txt", "md", "rtf", "pdf", "doc", "docx"].includes(extension)
  ) {
    return <FileTextIcon />
  }
  if (
    [
      "html",
      "css",
      "js",
      "jsx",
      "ts",
      "tsx",
      "json",
      "xml",
      "php",
      "py",
      "rb",
      "java",
      "c",
      "cpp",
      "cs",
      "svg",
    ].includes(extension)
  ) {
    return <FileCodeIcon />
  }
  if (["zip", "rar", "7z", "tar", "gz", "bz2"].includes(extension)) {
    return <FileArchiveIcon />
  }
  if (
    ["exe", "msi", "app", "apk", "deb", "rpm"].includes(extension) ||
    type.startsWith("application/")
  ) {
    return <FileCogIcon />
  }
  return <FileIcon />
}

/** Matches a file against an `accept` list (extensions, MIME types, `type/*`). */
function matchesAccept(file: File, acceptTypes: string[] | null): boolean {
  if (!acceptTypes || acceptTypes.length === 0) return true
  const extension = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`
  return acceptTypes.some((entry) => {
    const type = entry.toLowerCase()
    if (type.startsWith(".")) return type === extension
    if (type.endsWith("/*")) return file.type.startsWith(type.slice(0, -1))
    return type === file.type.toLowerCase()
  })
}

function createEntry(
  file: File,
  status: FileUploadStatus = "idle"
): FileUploadEntry {
  return {
    id: nextEntryId(),
    file,
    status,
    progress: status === "done" ? 100 : 0,
    error: null,
    result: null,
  }
}

type FilePreview = { file: File; url: string }

/**
 * Keeps one object URL alive for as long as its preview is mounted, and only
 * ever hands back the URL that belongs to the file being rendered.
 *
 * The URL is created *inside* the effect rather than in a `useMemo`: React
 * invokes effect cleanup twice under StrictMode in development, and a URL
 * created during render is revoked by that first cleanup and never recreated -
 * the `<img>` then points at a dead blob and the browser reports a failed
 * request for it. Creating it here means each cleanup revokes exactly the URL
 * a single effect run owns, and the pair is recreated on the re-run.
 */
function useFilePreview(file: File): string | null {
  const [preview, setPreview] = React.useState<FilePreview | null>(null)

  React.useEffect(() => {
    if (!isImageFile(file)) return
    const url = URL.createObjectURL(file)
    // A blob URL cannot be derived during render: one created there would be
    // the immediate target of this cleanup, and React's second effect pass in
    // development would leave the <img> pointing at a revoked blob.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- blob URLs can only be created after commit
    setPreview({ file, url })
    return () => {
      URL.revokeObjectURL(url)
    }
  }, [file])

  if (!isImageFile(file)) return null
  // Also covers the frame between a file swap and the effect: the previous URL
  // is already revoked by then, so it must not be rendered again.
  return preview && preview.file === file ? preview.url : null
}

function describeEntry(entry: FileUploadEntry): string {
  const size = formatBytes(entry.file.size)
  switch (entry.status) {
    case "uploading":
      return `در حال بارگذاری · ٪${toFaNumber(Math.round(entry.progress))}`
    case "processing":
      return "در حال پردازش…"
    case "error":
      return entry.error ?? "بارگذاری ناموفق بود."
    case "done":
      return entry.result != null ? `بارگذاری شد · ${size}` : size
    default:
      return `آماده بارگذاری · ${size}`
  }
}

const FileUploadContext = React.createContext<FileUploadContextValue | null>(
  null
)

/** Read the list and drive it from a custom layout. */
export function useFileUpload(): FileUploadContextValue {
  const context = React.useContext(FileUploadContext)
  if (!context) {
    throw new Error("`useFileUpload` must be used within `<FileUpload>`")
  }
  return context
}

// ── root ─────────────────────────────────────────────────────────────────────

/**
 * File upload with validation, drag/drop, paste and per-file progress, drawn
 * with the `Attachment` parts. The component owns the file list (or mirrors a
 * controlled one) and leaves the transfer to `onUpload`, so it fits both real
 * endpoints and purely local flows such as reading a file into state.
 */
export function FileUpload({
  value,
  defaultValue,
  defaultStatus = "idle",
  onValueChange,
  accept,
  multiple = false,
  maxFiles,
  maxSize,
  disabled = false,
  invalid: invalidProp = false,
  onValidate,
  onReject,
  onUpload,
  onUploaded,
  className,
  children,
}: FileUploadProps) {
  const [entries, setEntries] = React.useState<FileUploadEntry[]>([])
  const [dragging, setDragging] = React.useState(false)
  const [rejected, setRejected] = React.useState(false)

  const inputRef = React.useRef<HTMLInputElement>(null)
  const rejectedTimer = React.useRef<number | undefined>(undefined)

  const controlled = value !== undefined
  const valueKey = controlled
    ? value
        .map((file) => `${file.name}:${file.size}:${file.lastModified}`)
        .join("|")
    : ""

  const handlers = React.useRef({
    onValueChange,
    onValidate,
    onReject,
    onUpload,
    onUploaded,
  })

  // Latest callbacks, so the handlers below never go stale. Assigned in an
  // effect: every caller is an event or an async continuation, never render.
  React.useEffect(() => {
    handlers.current = {
      onValueChange,
      onValidate,
      onReject,
      onUpload,
      onUploaded,
    }
  })

  React.useEffect(() => {
    return () => window.clearTimeout(rejectedTimer.current)
  }, [])

  // Adopt a controlled list - or the initial `defaultValue` - while keeping
  // status and progress for files we already know, so a re-render never resets
  // an upload in flight. Adjusting state during render is React's own recipe
  // for deriving state from props; an effect here would cascade renders.
  const [syncedKey, setSyncedKey] = React.useState<string | null>(null)
  const [pendingDefault, setPendingDefault] = React.useState<boolean>(
    () => value === undefined && (defaultValue?.length ?? 0) > 0
  )

  const reconcile = (files: File[]): FileUploadEntry[] => {
    const known = new Map(entries.map((entry) => [entry.file, entry]))
    return files.map(
      (file) => known.get(file) ?? createEntry(file, defaultStatus)
    )
  }

  if (controlled) {
    if (valueKey !== syncedKey) {
      setSyncedKey(valueKey)
      setEntries(reconcile(value))
    }
  } else if (pendingDefault) {
    setPendingDefault(false)
    setEntries(reconcile(defaultValue ?? []))
  }

  const flashInvalid = () => {
    setRejected(true)
    window.clearTimeout(rejectedTimer.current)
    rejectedTimer.current = window.setTimeout(() => setRejected(false), 1800)
  }

  const patchEntry = (id: string, update: Partial<FileUploadEntry>) => {
    setEntries((prev) =>
      prev.map((entry) => (entry.id === id ? { ...entry, ...update } : entry))
    )
  }

  const startUpload = (entry: FileUploadEntry) => {
    const { onUpload: upload, onUploaded: uploaded } = handlers.current

    if (!upload) {
      patchEntry(entry.id, { status: "done", progress: 100 })
      return
    }

    patchEntry(entry.id, { status: "uploading", progress: 0, error: null })

    try {
      const returned = upload(entry.file, {
        onProgress: (percent) =>
          patchEntry(entry.id, {
            progress: Math.min(Math.max(percent, 0), 100),
          }),
        onProcessing: () => patchEntry(entry.id, { status: "processing" }),
        onSuccess: (result) => {
          patchEntry(entry.id, {
            status: "done",
            progress: 100,
            error: null,
            result,
          })
          uploaded?.(entry.file, result)
        },
        onError: (message) =>
          patchEntry(entry.id, { status: "error", error: message }),
      })

      if (returned instanceof Promise) {
        returned.catch((error: unknown) => {
          patchEntry(entry.id, {
            status: "error",
            error:
              error instanceof Error ? error.message : "بارگذاری ناموفق بود.",
          })
        })
      }
    } catch (error) {
      patchEntry(entry.id, {
        status: "error",
        error: error instanceof Error ? error.message : "بارگذاری ناموفق بود.",
      })
    }
  }

  const addFiles = (incoming: File[]) => {
    if (disabled || incoming.length === 0) return

    const {
      onValidate: validate,
      onReject: reject,
      onValueChange: changed,
    } = handlers.current
    const acceptTypes = accept
      ? accept
          .split(",")
          .map((type) => type.trim())
          .filter(Boolean)
      : null
    const limit = maxFiles ?? Number.POSITIVE_INFINITY

    const accepted: FileUploadEntry[] = []
    let refused = 0
    // A single-file field replaces what's there, so the cap only counts the
    // files that are actually staying.
    const currentCount = multiple ? entries.length : 0

    for (const file of incoming) {
      if (currentCount + accepted.length >= limit) {
        refused += 1
        reject?.(
          file,
          `حداکثر ${toFaNumber(limit)} فایل می‌توانید انتخاب کنید.`
        )
        continue
      }

      const customMessage = validate?.(file)
      if (customMessage) {
        refused += 1
        reject?.(file, customMessage)
        continue
      }
      if (!matchesAccept(file, acceptTypes)) {
        refused += 1
        reject?.(file, "فرمت این فایل پشتیبانی نمی‌شود.")
        continue
      }
      if (maxSize && file.size > maxSize) {
        refused += 1
        reject?.(file, `حجم فایل بیش از ${formatBytes(maxSize)} است.`)
        continue
      }

      accepted.push(createEntry(file))
    }

    if (refused > 0) flashInvalid()
    if (accepted.length === 0) return

    const next = multiple ? [...entries, ...accepted] : accepted.slice(-1)
    setEntries(next)
    changed?.(next.map((entry) => entry.file))

    for (const entry of accepted) startUpload(entry)
  }

  const remove = (id: string) => {
    const next = entries.filter((entry) => entry.id !== id)
    setEntries(next)
    handlers.current.onValueChange?.(next.map((entry) => entry.file))
  }

  const clear = () => {
    setEntries([])
    handlers.current.onValueChange?.([])
  }

  const openPicker = () => {
    if (disabled) return
    inputRef.current?.click()
  }

  return (
    <FileUploadContext.Provider
      value={{
        entries,
        accept,
        multiple,
        maxFiles,
        disabled,
        invalid: invalidProp || rejected,
        dragging,
        openPicker,
        addFiles,
        setDragging,
        remove,
        clear,
      }}
    >
      <div
        data-slot="file-upload"
        className={cn("flex flex-col gap-2", className)}
      >
        {children}
        <input
          ref={inputRef}
          type="file"
          data-slot="file-upload-input"
          className="sr-only"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          tabIndex={-1}
          onChange={(event) => {
            addFiles(Array.from(event.target.files ?? []))
            event.target.value = ""
          }}
        />
      </div>
    </FileUploadContext.Provider>
  )
}

// ── dropzone ─────────────────────────────────────────────────────────────────

export type FileUploadDropzoneProps = React.ComponentProps<"div"> & {
  /** Keep the dropzone visible even when the field is already filled. */
  forceMount?: boolean
}

/**
 * Click, drop or paste target. The whole region opens the picker, except for
 * clicks that land on a nested trigger or an item action.
 *
 * A field that takes one file steps the dropzone aside once its file is in,
 * so the attachment takes its place instead of both competing for the same
 * slot; deleting the attachment brings it back. A field that takes several
 * keeps offering the target - there is room for more.
 */
export function FileUploadDropzone({
  className,
  children,
  forceMount = false,
  onClick,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  onPaste,
  onKeyDown,
  ...props
}: FileUploadDropzoneProps) {
  const {
    entries,
    multiple,
    maxFiles,
    dragging,
    invalid,
    disabled,
    openPicker,
    addFiles,
    setDragging,
  } = useFileUpload()

  const filled = entries.length > 0 && entries.length >= (maxFiles ?? 1)
  if (!forceMount && !multiple && filled) return null

  return (
    <div
      data-slot="file-upload-dropzone"
      data-dragging={dragging ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      role="button"
      tabIndex={disabled ? undefined : 0}
      aria-disabled={disabled || undefined}
      aria-invalid={invalid || undefined}
      className={cn(
        "relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input-border bg-input p-6 text-center transition-colors outline-none select-none hover:bg-accent/30 focus-visible:border-ring/50 data-dragging:border-primary/60 data-dragging:bg-accent/40 data-invalid:border-destructive data-invalid:ring-3 data-invalid:ring-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-60",
        className
      )}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented) return
        const target = event.target
        const insideAction =
          target instanceof HTMLElement &&
          target.closest(
            "[data-slot=file-upload-trigger],[data-slot=file-upload-item-action]"
          )
        if (insideAction) return
        openPicker()
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.defaultPrevented) return
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          openPicker()
        }
      }}
      onDragEnter={(event) => {
        onDragEnter?.(event)
        if (event.defaultPrevented) return
        event.preventDefault()
        setDragging(true)
      }}
      onDragOver={(event) => {
        onDragOver?.(event)
        if (event.defaultPrevented) return
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(event) => {
        onDragLeave?.(event)
        if (event.defaultPrevented) return
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
          return
        }
        setDragging(false)
      }}
      onDrop={(event) => {
        onDrop?.(event)
        if (event.defaultPrevented) return
        event.preventDefault()
        setDragging(false)
        addFiles(Array.from(event.dataTransfer?.files ?? []))
      }}
      onPaste={(event) => {
        onPaste?.(event)
        if (event.defaultPrevented) return
        const files = Array.from(event.clipboardData?.items ?? [])
          .filter((item) => item.kind === "file")
          .map((item) => item.getAsFile())
          .filter((file): file is File => file !== null)
        if (files.length === 0) return
        event.preventDefault()
        addFiles(files)
      }}
      {...props}
    >
      {children ?? (
        <>
          <span className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <UploadCloudIcon className="size-4" />
          </span>
          <span className="text-sm font-medium">
            فایل را اینجا رها کنید یا انتخاب کنید
          </span>
        </>
      )}
    </div>
  )
}

// ── trigger ──────────────────────────────────────────────────────────────────

export function FileUploadTrigger({
  className,
  onClick,
  children,
  ...props
}: React.ComponentProps<typeof Button>) {
  const { openPicker, disabled } = useFileUpload()

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      data-slot="file-upload-trigger"
      disabled={disabled}
      className={className}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented) return
        openPicker()
      }}
      {...props}
    >
      {children}
    </Button>
  )
}

// ── list ─────────────────────────────────────────────────────────────────────

export type FileUploadListProps = React.ComponentProps<"div"> & {
  orientation?: "horizontal" | "vertical"
  /** Custom row; receives the entry. Defaults to `<FileUploadItem>`. */
  renderItem?: (entry: FileUploadEntry) => React.ReactNode
  /** Keep the (empty) list around so it can animate in. */
  forceMount?: boolean
}

export function FileUploadList({
  className,
  orientation = "vertical",
  renderItem,
  forceMount = false,
  ...props
}: FileUploadListProps) {
  const { entries } = useFileUpload()

  if (!forceMount && entries.length === 0) return null

  return (
    <AttachmentGroup
      data-slot="file-upload-list"
      className={cn(
        // The group scrolls horizontally; a vertical list stacks instead.
        orientation === "vertical" && "flex-col items-stretch overflow-visible",
        className
      )}
      {...props}
    >
      {entries.map((entry) =>
        renderItem ? (
          <React.Fragment key={entry.id}>{renderItem(entry)}</React.Fragment>
        ) : (
          <FileUploadItem key={entry.id} entry={entry} />
        )
      )}
    </AttachmentGroup>
  )
}

// ── item ─────────────────────────────────────────────────────────────────────

export type FileUploadItemProps = {
  entry: FileUploadEntry
  orientation?: "horizontal" | "vertical"
  size?: "default" | "sm" | "xs"
  className?: string
  /** Replaces the default actions, e.g. to add a preview button. */
  actions?: React.ReactNode
}

/** One uploaded file, rendered as an `Attachment` card. */
export function FileUploadItem({
  entry,
  orientation = "horizontal",
  size = "default",
  className,
  actions,
}: FileUploadItemProps) {
  const { remove } = useFileUpload()
  const inFlight = entry.status === "uploading" || entry.status === "processing"
  const previewUrl = useFilePreview(entry.file)

  return (
    <Attachment
      data-slot="file-upload-item"
      state={entry.status}
      size={size}
      orientation={orientation}
      className={cn("w-full", className)}
    >
      <AttachmentMedia variant={previewUrl ? "image" : "icon"}>
        {previewUrl ? (
          // A just-picked file has no width/height to hand an optimizer, so a
          // plain <img> is the right element for a local object URL.
          <img src={previewUrl} alt={entry.file.name} />
        ) : inFlight ? (
          <Spinner />
        ) : (
          fileIconFor(entry.file)
        )}
      </AttachmentMedia>

      <AttachmentContent>
        <AttachmentTitle>{entry.file.name}</AttachmentTitle>
        <AttachmentDescription>{describeEntry(entry)}</AttachmentDescription>
        <FileUploadItemProgress entry={entry} />
      </AttachmentContent>

      {actions ?? (
        <AttachmentActions>
          <AttachmentAction
            data-slot="file-upload-item-action"
            aria-label={`حذف ${entry.file.name}`}
            disabled={inFlight}
            onClick={() => remove(entry.id)}
          >
            <XIcon />
          </AttachmentAction>
        </AttachmentActions>
      )}
    </Attachment>
  )
}

/** Slim bar under the file name while a transfer is in flight. */
export function FileUploadItemProgress({ entry }: { entry: FileUploadEntry }) {
  if (entry.status !== "uploading" && entry.status !== "processing") return null

  return (
    <Progress
      data-slot="file-upload-progress"
      value={entry.status === "processing" ? 100 : entry.progress}
      aria-label={`پیشرفت بارگذاری ${entry.file.name}`}
      className="mt-1.5 h-1"
    />
  )
}

// ── clear ────────────────────────────────────────────────────────────────────

export function FileUploadClear({
  className,
  children,
  forceMount = false,
  ...props
}: React.ComponentProps<typeof Button> & { forceMount?: boolean }) {
  const { entries, clear, disabled } = useFileUpload()

  if (!forceMount && entries.length === 0) return null

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      data-slot="file-upload-clear"
      disabled={disabled}
      className={cn("self-start", className)}
      onClick={() => clear()}
      {...props}
    >
      {children ?? "پاک کردن همه"}
    </Button>
  )
}
