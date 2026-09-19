"use client"

import * as React from "react"
import {
  ChevronLeft,
  ChevronRight,
  GripVertical,
  LayoutGrid,
  Pen,
  Play,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react"
import {
  animate,
  domMax,
  useDragControls,
  LazyMotion,
  m as motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogClose,
  DialogPopup,
} from "@workspace/ui/components/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@workspace/ui/components/select"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@workspace/ui/components/carousel"
import { Input } from "@workspace/ui/components/input"
import {
  ResponsiveAlertDialog,
  ResponsiveAlertDialogAction,
  ResponsiveAlertDialogCancel,
  ResponsiveAlertDialogContent,
  ResponsiveAlertDialogDescription,
  ResponsiveAlertDialogFooter,
  ResponsiveAlertDialogHeader,
  ResponsiveAlertDialogMedia,
  ResponsiveAlertDialogTitle,
} from "@workspace/ui/components/responsive-alert-dialog"
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadList,
  type FileUploadHelpers,
} from "@workspace/ui/components/file-upload"
import {
  ResponsiveDialog,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { toastManager } from "@workspace/ui/components/toast"
import { Tip } from "@workspace/ui/components/tooltip"
import { toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

import { patchProduct } from "../../_data/product-store"
import {
  variantTitle,
  type Product,
  type ProductMedia,
} from "../../_data/products"

const MAX_MEDIA_BYTES = 10 * 1024 * 1024

/** Reads the picked file and hands back a data URL, with live progress on
    the attachment bar - same flow as the brand logo upload. */
function readMediaToDataUrl(
  file: File,
  helpers: FileUploadHelpers,
  onDone: (dataUrl: string) => void
) {
  if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
    helpers.onError("فقط تصویر یا ویدیو.")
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

function MediaSlide({ media, name }: { media: ProductMedia; name: string }) {
  if (media.kind === "video") {
    return (
      <video
        controls
        preload="metadata"
        poster={media.poster ?? undefined}
        src={media.src}
        aria-label={`ویدیوی ${name}`}
        className="aspect-square w-full rounded-xl bg-black object-contain"
      />
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={media.src}
      // The seller's own caption wins; the product name is the fallback, so an
      // image is never announced as «""» on its own.
      alt={media.alt?.trim() || name}
      className="aspect-square w-full rounded-xl bg-muted object-cover"
      draggable={false}
    />
  )
}

/** All gallery mutations in one place - the carousels below stay
    presentational. */
function useGalleryMutations(product: Product, media: ProductMedia[]) {
  const [editIndex, setEditIndex] = React.useState<number | null>(null)
  const [editSrc, setEditSrc] = React.useState("")
  const [editPoster, setEditPoster] = React.useState("")
  const [deleteIndex, setDeleteIndex] = React.useState<number | null>(null)

  const commit = (next: ProductMedia[], note: string) => {
    const cover = next[0]?.src ?? product.image
    patchProduct(product.id, { gallery: next, image: cover })
    toastManager.add({ title: note, type: "success" })
  }

  const removeAt = (index: number) => {
    if (media.length <= 1) {
      toastManager.add({
        title: "آخرین رسانه را نمی‌شود حذف کرد",
        type: "error",
      })
      return
    }
    commit(
      media.filter((_, i) => i !== index),
      "رسانه حذف شد"
    )
    setDeleteIndex(null)
  }

  const makeCover = (index: number) => {
    if (index === 0) return
    const item = media[index]
    if (!item) return
    commit([item, ...media.filter((_, i) => i !== index)], "کاور گالری شد")
  }

  const openEdit = (index: number) => {
    const item = media[index]
    if (!item) return
    setEditIndex(index)
    setEditSrc(item.src)
    setEditPoster(item.poster ?? "")
  }

  const saveEdit = () => {
    if (editIndex == null) return
    const src = editSrc.trim()
    if (!src) return
    commit(
      media.map((item, i) =>
        i === editIndex
          ? {
              ...item,
              src,
              poster: editPoster.trim() === "" ? null : editPoster.trim(),
            }
          : item
      ),
      "رسانه ویرایش شد"
    )
    setEditIndex(null)
  }

  return {
    editIndex,
    setEditIndex,
    editSrc,
    setEditSrc,
    editPoster,
    setEditPoster,
    deleteIndex,
    setDeleteIndex,
    removeAt,
    makeCover,
    openEdit,
    saveEdit,
  }
}

type GalleryMutations = ReturnType<typeof useGalleryMutations>

function MainCarousel({
  product,
  media,
  selected,
  onApi,
  onRemove,
  onEdit,
  onCover,
}: {
  product: Product
  media: ProductMedia[]
  selected: number
  onApi: (api: CarouselApi | undefined) => void
  onRemove: (index: number) => void
  onEdit: (index: number) => void
  onCover: (index: number) => void
}) {
  const active = media[selected]
  return (
    <div className="relative">
      <Carousel setApi={onApi} opts={{ direction: "rtl" }}>
        <CarouselContent>
          {media.map((item) => (
            <CarouselItem key={item.id}>
              <MediaSlide media={item} name={product.name} />
            </CarouselItem>
          ))}
        </CarouselContent>
        <Tip label="اسلاید قبلی">
          <CarouselPrevious aria-label="اسلاید قبلی" className="start-2" />
        </Tip>
        <Tip label="اسلاید بعدی">
          <CarouselNext aria-label="اسلاید بعدی" className="end-2" />
        </Tip>
      </Carousel>
      <span className="pointer-events-none absolute end-3 bottom-3 rounded-full bg-black/60 px-2 py-0.5 text-xss font-medium text-white tabular-nums">
        {toFaNumber(selected + 1)} از {toFaNumber(media.length)}
      </span>
      {media[selected]?.kind === "video" ? (
        <span className="pointer-events-none absolute start-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-xss font-medium text-white">
          <Play size={12} />
          ویدیو
        </span>
      ) : null}
      {active ? (
        <span className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-black/60 p-1 text-white backdrop-blur">
          <Tip label="حذف این رسانه">
            <button
              type="button"
              aria-label="حذف رسانه فعلی"
              onClick={() => onRemove(selected)}
              // Same destructive hover as every other trash on the page - the
              // pill only adds the shared press backdrop.
              className="grid size-7 place-items-center rounded-full transition-colors outline-none hover:bg-white/20 hover:text-destructive focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Trash2 size={14} />
            </button>
          </Tip>
          <Tip label="ویرایش نشانی و پوستر">
            <button
              type="button"
              aria-label="ویرایش رسانه فعلی"
              onClick={() => onEdit(selected)}
              className="grid size-7 place-items-center rounded-full transition-colors outline-none hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Pen size={14} />
            </button>
          </Tip>
          <Tip
            label={
              selected === 0 ? "این رسانه کاور محصول است" : "کاور محصول شود"
            }
          >
            <button
              type="button"
              aria-label={selected === 0 ? "کاور فعلی" : "کاور شود"}
              aria-pressed={selected === 0}
              onClick={() => onCover(selected)}
              className={cn(
                "grid size-7 place-items-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-white/60",
                selected === 0
                  ? "text-amber-300"
                  : "hover:bg-white/20 hover:text-amber-300"
              )}
            >
              <Star size={14} fill={selected === 0 ? "currentColor" : "none"} />
            </button>
          </Tip>
        </span>
      ) : null}
    </div>
  )
}

function ThumbsCarousel({
  media,
  selected,
  mainApi,
  onThumbsApi,
}: {
  media: ProductMedia[]
  selected: number
  mainApi: CarouselApi
  onThumbsApi: (api: CarouselApi | undefined) => void
}) {
  return (
    <Carousel setApi={onThumbsApi} opts={{ direction: "rtl" }}>
      <CarouselContent className="px-2 pt-2 pb-1">
        {media.map((item, index) => (
          <CarouselItem key={item.id} className="basis-24 ps-3">
            <Tip
              label={item.alt?.trim() || `رسانه ${toFaNumber(index + 1)}`}
              side="bottom"
            >
              <button
                type="button"
                aria-label={`رسانه ${index + 1}`}
                aria-current={index === selected}
                onClick={() => mainApi?.scrollTo(index)}
                className={cn(
                  "block size-20 overflow-hidden rounded-xl bg-muted ring-offset-2 ring-offset-card transition outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  index === selected
                    ? "ring-2 ring-primary"
                    : "opacity-70 hover:opacity-100"
                )}
              >
                {item.kind === "video" ? (
                  <span className="relative block size-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        item.poster ??
                        `https://picsum.photos/seed/${item.id}/128/128`
                      }
                      alt=""
                      className="size-full object-cover"
                      draggable={false}
                    />
                    <span className="absolute inset-0 grid place-items-center bg-black/40 text-white">
                      <Play size={16} />
                    </span>
                  </span>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.src}
                    alt=""
                    className="size-full object-cover"
                    draggable={false}
                  />
                )}
              </button>
            </Tip>
          </CarouselItem>
        ))}
      </CarouselContent>
    </Carousel>
  )
}

function MediaEditDialog({ mutations }: { mutations: GalleryMutations }) {
  const {
    editIndex,
    setEditIndex,
    editSrc,
    setEditSrc,
    editPoster,
    setEditPoster,
    saveEdit,
  } = mutations
  return (
    <ResponsiveDialog
      open={editIndex != null}
      onOpenChange={(open) => {
        if (!open) setEditIndex(null)
      }}
    >
      <ResponsiveDialogPopup dir="rtl" className="lg:max-w-sm">
        <ResponsiveDialogHeader className="text-right">
          <ResponsiveDialogTitle>ویرایش رسانه</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <ResponsiveDialogPanel className="space-y-4 px-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">فایل</span>
            <FileUpload
              accept="image/*,video/*"
              maxFiles={1}
              maxSize={MAX_MEDIA_BYTES}
              onValidate={(file) =>
                file.size > MAX_MEDIA_BYTES
                  ? "حداکثر حجم ۱۰ مگابایت است."
                  : null
              }
              onReject={(_file, message) =>
                toastManager.add({ title: message, type: "error" })
              }
              onUpload={(file, helpers) =>
                readMediaToDataUrl(file, helpers, setEditSrc)
              }
              onValueChange={(files) => {
                if (files.length === 0) setEditSrc("")
              }}
            >
              <FileUploadDropzone />
              <FileUploadList />
            </FileUpload>
            <span className="text-xs text-muted-foreground">
              یا نشانی دانلود زیر را وارد کنید.
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">نشانی</span>
            <Input
              value={editSrc}
              onChange={(event) => setEditSrc(event.target.value)}
              dir="ltr"
              size="lg"
              className="text-left font-mono"
              aria-label="نشانی رسانه"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">پوستر ویدیو</span>
            <Input
              value={editPoster}
              onChange={(event) => setEditPoster(event.target.value)}
              dir="ltr"
              size="lg"
              className="text-left font-mono"
              placeholder="-"
              aria-label="پوستر ویدیو"
            />
          </div>
        </ResponsiveDialogPanel>
        <ResponsiveDialogFooter className="px-4">
          <Button
            disabled={!editSrc.trim()}
            onClick={saveEdit}
            className="w-full sm:w-fit sm:justify-self-end"
          >
            ذخیره
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogPopup>
    </ResponsiveDialog>
  )
}

/**
 * The dashed «افزودن رسانه» tile that leads the grid. It is deliberately not a
 * media tile - no `data-media-tile`, so the drag never measures it as a slot
 * and the reorder indices keep matching the gallery order. A drop on it adds
 * media too, the same way the edit dialog's dropzone does.
 */
function AddMediaTile({
  onAdd,
}: {
  onAdd: (dataUrl: string, file: File) => void
}) {
  return (
    <FileUpload
      className="flex flex-col gap-2 rounded-xl border border-dashed border-border/70 bg-card/40 p-2.5 transition-colors hover:border-foreground/25"
      accept="image/*,video/*"
      maxFiles={1}
      maxSize={MAX_MEDIA_BYTES}
      onValidate={(file) =>
        file.size > MAX_MEDIA_BYTES ? "حداکثر حجم ۱۰ مگابایت است." : null
      }
      onReject={(_file, message) =>
        toastManager.add({ title: message, type: "error" })
      }
      onUpload={(file, helpers) =>
        readMediaToDataUrl(file, helpers, (dataUrl) => onAdd(dataUrl, file))
      }
    >
      <FileUploadDropzone
        forceMount
        className="flex-col gap-2 border-0 bg-transparent p-0 hover:bg-transparent"
      >
        <span className="grid aspect-square w-full place-items-center rounded-lg bg-muted/50">
          <Plus size={20} className="text-muted-foreground" />
        </span>
        <span className="flex h-8 items-center justify-center text-xs font-medium text-muted-foreground">
          افزودن رسانه
        </span>
      </FileUploadDropzone>
    </FileUpload>
  )
}

/**
 * The one physics the whole grid shares: the dragged tile settling back and its
 * neighbours gliding into their slots use the same spring, so a reorder reads
 * as a single surface moving rather than as unrelated tiles jumping.
 */
const GALLERY_SPRING = { type: "spring", duration: 0.5, bounce: 0.2 } as const

/** Pointer position in client space, for mouse, pen and touch drags alike. */
function dragPoint(event: MouseEvent | TouchEvent | PointerEvent) {
  if ("clientX" in event) return { x: event.clientX, y: event.clientY }
  const touch = event.touches[0] ?? event.changedTouches[0]
  return touch ? { x: touch.clientX, y: touch.clientY } : null
}

/**
 * One gallery tile. The grip in the corner owns the gesture - the tile keeps
 * its own drag listener off, so the attach select and the cover/delete buttons
 * stay clickable and a finger anywhere else still scrolls the grid. Neighbours
 * glide out of the way through `layout` while the tile follows the pointer, and
 * then it springs into the slot it was dropped on.
 */
function SortableMediaTile({
  item,
  index,
  total,
  product,
  canDrag,
  reduceMotion,
  onDragStart,
  onDragMove,
  onNudge,
  onMakeFirst,
  onAttach,
  onAlt,
  onRemove,
}: {
  item: ProductMedia
  /** Position in the whole gallery, not just the visible slice. */
  index: number
  total: number
  product: Product
  /** Dragging is off while a search filters the grid. */
  canDrag: boolean
  /** `useReducedMotion` reads the media query on the client, so it can be null
      on the very first paint. */
  reduceMotion: boolean | null
  onDragStart: () => void
  onDragMove: (id: string, point: { x: number; y: number }) => void
  onNudge: (id: string, delta: -1 | 1) => void
  onMakeFirst: (id: string) => void
  onAttach: (src: string, variantId: string | null) => void
  onAlt: (id: string, alt: string) => void
  onRemove: (id: string) => void
}) {
  const controls = useDragControls()
  // The tile's transform lives in motion values so it can spring back to zero
  // when the gesture ends instead of snapping home.
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const [dragging, setDragging] = React.useState(false)
  const attachedTo = product.variants.find((v) => v.image === item.src)

  return (
    <motion.div
      data-media-tile={item.id}
      layout={!reduceMotion}
      // Reflow and settle share the grid's spring, but the lift itself is press
      // feedback and lands fast - a half-second scale-up reads as sluggish.
      transition={{
        layout: GALLERY_SPRING,
        scale: { duration: 0.18, ease: [0.23, 1, 0.32, 1] },
      }}
      drag={canDrag}
      dragListener={false}
      dragControls={controls}
      dragMomentum={false}
      style={{ x, y }}
      whileDrag={reduceMotion ? undefined : { scale: 1.03 }}
      onDragStart={() => {
        setDragging(true)
        onDragStart()
      }}
      onDrag={(event) => {
        const point = dragPoint(event)
        if (point) onDragMove(item.id, point)
      }}
      onDragEnd={() => {
        setDragging(false)
        // Settle into the slot the neighbours made room for; under reduced
        // motion it is fewer and gentler - land instantly, no spring.
        if (reduceMotion) {
          x.set(0)
          y.set(0)
        } else {
          animate(x, 0, GALLERY_SPRING)
          animate(y, 0, GALLERY_SPRING)
        }
      }}
      className={cn(
        "group relative flex flex-col gap-2 rounded-xl border border-border/60 bg-card p-2.5 shadow-xs outline-none select-none",
        // The lifted tile must clear its neighbours, but `zIndex` is applied
        // once per gesture rather than tweened - only transform and opacity
        // are ever animated.
        dragging && "z-30 shadow-lg"
      )}
    >
      <span className="relative block aspect-square overflow-hidden rounded-lg bg-muted">
        {item.kind === "video" ? (
          <span className="grid size-full place-items-center bg-black text-white">
            <Play size={22} />
          </span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.src}
            alt=""
            className="size-full object-cover"
            draggable={false}
          />
        )}
        <span className="absolute start-1.5 top-1.5 rounded-full bg-black/60 px-2 py-0.5 font-mono text-xss text-white tabular-nums">
          {toFaNumber(index + 1)}
        </span>
        {item.kind === "video" ? (
          <span className="absolute start-1.5 bottom-1.5 rounded-full bg-black/60 px-2 py-0.5 text-xss text-white">
            ویدیو
          </span>
        ) : null}
        {/* Single-slot nudges: the keyboard and one-finger path to reordering,
            revealed on hover or focus. Off while a search hides part of the
            order, since «one slot» would then be a lie. */}
        <span className="absolute end-1.5 top-1.5 flex items-center gap-0.5 rounded-full bg-black/60 p-0.5 text-white opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
          <Tip label="یک جایگاه به عقب">
            <button
              type="button"
              aria-label="یک جایگاه به عقب"
              disabled={!canDrag || index === 0}
              onClick={() => onNudge(item.id, -1)}
              className="grid size-6 place-items-center rounded-full transition hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-40"
            >
              <ChevronRight size={13} />
            </button>
          </Tip>
          <Tip label="یک جایگاه به جلو">
            <button
              type="button"
              aria-label="یک جایگاه به جلو"
              disabled={!canDrag || index >= total - 1}
              onClick={() => onNudge(item.id, 1)}
              className="grid size-6 place-items-center rounded-full transition hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-40"
            >
              <ChevronLeft size={13} />
            </button>
          </Tip>
        </span>
        {/* The grip is pointer-only - the nudge buttons above are the keyboard
            path - so it stays out of the tab order and off the a11y tree. */}
        {canDrag ? (
          <Tip label="برای جابه‌جایی بکشید">
            <button
              type="button"
              aria-hidden="true"
              tabIndex={-1}
              onPointerDown={(event) => {
                event.preventDefault()
                controls.start(event)
              }}
              className="absolute end-1.5 bottom-1.5 grid size-7 cursor-grab touch-none place-items-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80 focus-visible:ring-2 focus-visible:ring-white/60 active:cursor-grabbing"
            >
              <GripVertical size={14} />
            </button>
          </Tip>
        ) : null}
      </span>
      {/* The caption search engines and screen readers read out - the one
          thing a gallery usually forgets. Saved with the rest of the working
          copy, so a drag and an alt text land in the same write. */}
      <Input
        value={item.alt ?? ""}
        onChange={(event) => onAlt(item.id, event.target.value)}
        placeholder="متن جایگزین (alt)…"
        aria-label={`متن جایگزین رسانه ${toFaNumber(index + 1)}`}
        className="h-7 px-2 text-xs select-text"
      />
      <span className="flex items-center gap-1.5">
        <Tip label={index === 0 ? "کاور فعلی" : "کاور محصول شود"} side="bottom">
          <button
            type="button"
            aria-label={index === 0 ? "کاور فعلی" : "کاور شود"}
            aria-pressed={index === 0}
            onClick={() => onMakeFirst(item.id)}
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-full border transition outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
              index === 0
                ? "border-amber-400/50 bg-amber-400/15 text-amber-500"
                : "border-border text-muted-foreground hover:text-amber-500"
            )}
          >
            <Star size={14} fill={index === 0 ? "currentColor" : "none"} />
          </button>
        </Tip>
        <Select
          value={attachedTo?.id ?? "__none"}
          onValueChange={(value) =>
            onAttach(item.src, value === "__none" ? null : value)
          }
        >
          <SelectTrigger className="h-8 min-w-0 flex-1">
            <span className="truncate text-xs">
              {attachedTo
                ? variantTitle(
                    attachedTo,
                    product.classId,
                    product.customValues
                  )
                : "ترکیب…"}
            </span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none">بدون ترکیب</SelectItem>
            {product.variants.map((v) => (
              <SelectItem key={v.id} value={v.id}>
                {variantTitle(v, product.classId, product.customValues)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Tip label="حذف رسانه" side="bottom">
          <button
            type="button"
            aria-label="حذف رسانه"
            onClick={() => onRemove(item.id)}
            className="grid size-7 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition outline-none hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <Trash2 size={14} />
          </button>
        </Tip>
      </span>
    </motion.div>
  )
}

/** Full gallery manager: drag to reorder, set cover, delete, search, and
    attach an image to one specific variant. */
function GalleryManagerDialog({
  product,
  open,
  onOpenChange,
}: {
  product: Product
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const media = product.gallery
  const [order, setOrder] = React.useState<ProductMedia[] | null>(null)
  const [search, setSearch] = React.useState("")
  const reduceMotion = useReducedMotion()
  const gridRef = React.useRef<HTMLDivElement | null>(null)
  /** Tile centres in grid space, frozen once per gesture (see `beginDrag`). */
  const dragSlots = React.useRef<{ x: number; y: number }[]>([])

  // Fresh working copy per open (render-phase reset, no effect) - closing
  // without saving discards drags, deletes and the search draft.
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setOrder(null)
      setSearch("")
    }
  }
  const items = order ?? media
  // A reordered tile and a rewritten alt both count as unsaved work.
  const dirty =
    order != null &&
    (order.length !== media.length ||
      order.some(
        (item, index) =>
          item.id !== media[index]?.id ||
          (item.alt ?? "") !== (media[index]?.alt ?? "")
      ))

  const save = () => {
    patchProduct(product.id, {
      gallery: items,
      image: items[0]?.src ?? product.image,
    })
    toastManager.add({ title: "گالری ذخیره شد", type: "success" })
    onOpenChange(false)
  }

  const q = search.trim().toLowerCase()
  const searchActive = q !== ""
  // While searching, the grid filters (no DnD - order is meaningless across a
  // filter); each visible tile keeps its real position number. The haystack is
  // the media id, src, kind and the alt text the seller wrote.
  const visibleItems = React.useMemo(() => {
    if (!searchActive) return items.map((item, index) => ({ item, index }))
    return items
      .map((item, index) => ({ item, index }))
      .filter(({ item }) =>
        `${item.id} ${item.src} ${item.kind} ${item.alt ?? ""}`
          .toLowerCase()
          .includes(q)
      )
  }, [items, searchActive, q])

  const missingAlt = items.filter(
    (item) => item.kind === "image" && !(item.alt ?? "").trim()
  ).length

  const removeLocal = (id: string) => {
    if (items.length <= 1) {
      toastManager.add({
        title: "آخرین رسانه را نمی‌شود حذف کرد",
        type: "error",
      })
      return
    }
    setOrder(items.filter((item) => item.id !== id))
  }

  /** Added media joins the working copy, so it is saved - or dropped - with the
      rest of the drags and deletes in this session. */
  const addMedia = (dataUrl: string, file: File) => {
    setOrder((prev) => {
      const list = prev ?? media
      return [
        ...list,
        {
          id: `med-add-${list.length + 1}-${Date.now()}`,
          kind: file.type.startsWith("video/") ? "video" : "image",
          src: dataUrl,
          poster: null,
          alt: null,
        } satisfies ProductMedia,
      ]
    })
    toastManager.add({
      title: "رسانه افزوده شد",
      description: "برای ثبت، گالری را ذخیره کنید.",
      type: "success",
    })
  }

  /** Alt edits stay in the working copy, like a drag - saved by «ذخیره گالری». */
  const setAlt = React.useCallback(
    (id: string, alt: string) => {
      setOrder((prev) =>
        (prev ?? media).map((item) =>
          item.id === id ? { ...item, alt: alt === "" ? null : alt } : item
        )
      )
    },
    [media]
  )

  const makeFirst = (id: string) => {
    const item = items.find((m) => m.id === id)
    if (!item || items[0]?.id === id) return
    setOrder([item, ...items.filter((m) => m.id !== id)])
  }

  /** Moves an item into a grid slot (an index in the current order). */
  const moveToSlot = React.useCallback(
    (id: string, slot: number) => {
      setOrder((prev) => {
        const list = prev ?? media
        const from = list.findIndex((m) => m.id === id)
        if (from < 0) return prev
        const target = Math.max(0, Math.min(slot, list.length - 1))
        if (from === target) return prev
        const next = [...list]
        const [moved] = next.splice(from, 1)
        if (!moved) return prev
        next.splice(target, 0, moved)
        return next
      })
    },
    [media]
  )

  /** Single-slot nudge - the keyboard and one-finger alternative to dragging. */
  const moveBy = React.useCallback(
    (id: string, delta: -1 | 1) => {
      setOrder((prev) => {
        const list = prev ?? media
        const from = list.findIndex((m) => m.id === id)
        const target = from + delta
        if (from < 0 || target < 0 || target >= list.length) return prev
        const next = [...list]
        const [moved] = next.splice(from, 1)
        if (!moved) return prev
        next.splice(target, 0, moved)
        return next
      })
    },
    [media]
  )

  // ── Drag geometry ─────────────────────────────────────────────────
  // Slot centres are measured once when the gesture starts and every pointer
  // move resolves to the nearest of those *fixed* slots. Tiles therefore never
  // have to guess a moving neighbour's bounds, which is what kept the old
  // native-DnD version oscillating between two slots mid-drag.
  const beginDrag = React.useCallback(() => {
    const grid = gridRef.current
    if (!grid) return
    const gridRect = grid.getBoundingClientRect()
    dragSlots.current = Array.from(
      grid.querySelectorAll<HTMLElement>("[data-media-tile]")
    ).map((tile) => {
      const rect = tile.getBoundingClientRect()
      return {
        x: rect.left + rect.width / 2 - gridRect.left,
        y: rect.top + rect.height / 2 - gridRect.top,
      }
    })
  }, [])

  const dragMove = React.useCallback(
    (id: string, point: { x: number; y: number }) => {
      const slots = dragSlots.current
      const grid = gridRef.current
      if (!grid || slots.length === 0) return
      // Slots are frozen in grid space, so re-measuring the grid each move keeps
      // the target honest when the dialog's scroll area shifts under the drag.
      const gridRect = grid.getBoundingClientRect()
      const local = { x: point.x - gridRect.left, y: point.y - gridRect.top }
      let closest = -1
      let closestDistance = Number.POSITIVE_INFINITY
      for (let index = 0; index < slots.length; index += 1) {
        const slot = slots[index]
        if (!slot) continue
        const dx = local.x - slot.x
        const dy = local.y - slot.y
        const distance = dx * dx + dy * dy
        if (distance < closestDistance) {
          closestDistance = distance
          closest = index
        }
      }
      if (closest >= 0) moveToSlot(id, closest)
    },
    [moveToSlot]
  )

  const attachTo = (src: string, variantId: string | null) => {
    patchProduct(product.id, {
      variants: product.variants.map((v) =>
        v.id === variantId
          ? { ...v, image: src }
          : v.image === src && variantId !== null
            ? { ...v, image: null }
            : v
      ),
    })
    toastManager.add({ title: "تصویر ترکیب ثبت شد", type: "success" })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* No initial focus - the search input stays unfocused on open. */}
      <DialogPopup
        fullScreen
        showCloseButton={false}
        dir="rtl"
        initialFocus={false}
      >
        <LazyMotion features={domMax} strict>
          <div className="flex flex-col items-start gap-3 border-b p-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-sm font-medium">
                مدیریت گالری
                {missingAlt > 0 ? (
                  <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-600 tabular-nums">
                    {toFaNumber(missingAlt)} بدون متن جایگزین
                  </span>
                ) : null}
              </h2>
            </div>
            <div className="ms-auto flex w-full shrink-0 items-center gap-2 sm:w-auto">
              <InputGroup size="sm" className="w-full min-w-0 sm:w-56">
                <InputGroupInput
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="جست‌وجو در گالری…"
                  aria-label="جست‌وجو در گالری"
                />
                <InputGroupAddon align="inline-start">
                  <Search size={14} />
                </InputGroupAddon>
              </InputGroup>
              <DialogClose
                render={<Button variant="ghost" size="sm" type="button" />}
              >
                انصراف
              </DialogClose>
              <Button size="sm" type="button" disabled={!dirty} onClick={save}>
                ذخیره گالری
              </Button>
            </div>
          </div>

          <ScrollArea className="min-h-0 flex-1">
            <div
              ref={gridRef}
              className="grid grid-cols-2 items-start gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6"
            >
              {/* The add tile leads the grid, and only when the whole gallery is
                on screen - a filtered view has no «first» slot to add into. */}
              {searchActive ? null : <AddMediaTile onAdd={addMedia} />}
              {visibleItems.map(({ item, index }) => (
                <SortableMediaTile
                  key={item.id}
                  item={item}
                  index={index}
                  total={items.length}
                  product={product}
                  canDrag={!searchActive}
                  reduceMotion={reduceMotion}
                  onDragStart={beginDrag}
                  onDragMove={dragMove}
                  onNudge={moveBy}
                  onMakeFirst={makeFirst}
                  onAttach={attachTo}
                  onAlt={setAlt}
                  onRemove={removeLocal}
                />
              ))}
            </div>
            {searchActive && visibleItems.length === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">
                رسانه‌ای با این عبارت پیدا نشد.
              </p>
            ) : null}
          </ScrollArea>
        </LazyMotion>
      </DialogPopup>
    </Dialog>
  )
}

export function GalleryBody({ product }: { product: Product }) {
  const media = product.gallery.length > 0 ? product.gallery : []
  const [mainApi, setMainApi] = React.useState<CarouselApi>()
  const [thumbsApi, setThumbsApi] = React.useState<CarouselApi>()
  const [current, setCurrent] = React.useState(0)
  const mutations = useGalleryMutations(product, media)
  const [managerOpen, setManagerOpen] = React.useState(false)

  React.useEffect(() => {
    if (!mainApi) return
    const onSelect = () => {
      const index = mainApi.selectedScrollSnap()
      setCurrent(index)
      thumbsApi?.scrollTo(index)
    }
    // Initial read from the Embla API (an external store) on attach.
    onSelect()
    mainApi.on("select", onSelect)
    return () => {
      mainApi.off("select", onSelect)
    }
  }, [mainApi, thumbsApi])

  // The carousel selection follows the media list, never the reverse.
  const selected = Math.min(current, Math.max(0, media.length - 1))

  return (
    <div className="flex min-w-0 flex-col">
      {media.length === 0 ? (
        <p className="p-8 text-center text-sm text-muted-foreground">
          هنوز رسانه‌ای ثبت نشده است.
        </p>
      ) : (
        <div>
          <MainCarousel
            product={product}
            media={media}
            selected={selected}
            onApi={setMainApi}
            onRemove={(index) => mutations.setDeleteIndex(index)}
            onEdit={mutations.openEdit}
            onCover={mutations.makeCover}
          />
          <ThumbsCarousel
            media={media}
            selected={selected}
            mainApi={mainApi}
            onThumbsApi={setThumbsApi}
          />
        </div>
      )}
      <Button
        leadingIcon={LayoutGrid}
        size="lg"
        variant="outline"
        className="mt-3 w-full"
        onClick={() => setManagerOpen(true)}
      >
        مدیریت گالری
      </Button>
      <MediaEditDialog mutations={mutations} />
      <GalleryManagerDialog
        product={product}
        open={managerOpen}
        onOpenChange={setManagerOpen}
      />

      <ResponsiveAlertDialog
        open={mutations.deleteIndex != null}
        onOpenChange={(open) => {
          if (!open) mutations.setDeleteIndex(null)
        }}
      >
        <ResponsiveAlertDialogContent>
          <ResponsiveAlertDialogHeader>
            <ResponsiveAlertDialogMedia>
              <Trash2 className="size-6 text-destructive" />
            </ResponsiveAlertDialogMedia>
            <ResponsiveAlertDialogTitle>
              حذف این رسانه؟
            </ResponsiveAlertDialogTitle>
            <ResponsiveAlertDialogDescription>
              رسانه از گالری حذف می‌شود. اگر کاور باشد، رسانه بعدی کاور می‌گردد.
            </ResponsiveAlertDialogDescription>
          </ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogFooter>
            <ResponsiveAlertDialogCancel variant="ghost">
              انصراف
            </ResponsiveAlertDialogCancel>
            <ResponsiveAlertDialogAction
              variant="destructive"
              onClick={() => {
                if (mutations.deleteIndex != null)
                  mutations.removeAt(mutations.deleteIndex)
              }}
            >
              حذف رسانه
            </ResponsiveAlertDialogAction>
          </ResponsiveAlertDialogFooter>
        </ResponsiveAlertDialogContent>
      </ResponsiveAlertDialog>
    </div>
  )
}
