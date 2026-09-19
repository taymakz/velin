"use client"

// Sidebar meta boxes for the post editor, WordPress-style: publish flow,
// category, tags, featured image and excerpt. All state lives in the screen;
// boxes receive the draft plus mutation callbacks.

import * as React from "react"
import type { Value } from "platejs"
import {
  Archive,
  CalendarClock,
  Check,
  Clock,
  Eye,
  ImagePlus,
  MessageSquare,
  PenLine,
  Plus,
  Send,
  Shuffle,
  Sparkles,
  Tags,
  Trash,
  User,
  X,
} from "lucide-react"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import {
  DateTimePicker,
  type DateTimePickerValue,
} from "@workspace/ui/components/date-picker"
import { Input } from "@workspace/ui/components/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Textarea } from "@workspace/ui/components/textarea"
import { toastManager } from "@workspace/ui/components/toast"
import { formatDate } from "@workspace/ui/lib/persian-date"
import { toFaNumber } from "@workspace/ui/lib/format"
import { useTimeAgo } from "@workspace/ui/hooks/use-time-ago"

import { StatusBadge } from "./posts-table"
import {
  addCategory,
  allCategories,
  allTags,
  excerptOf,
  getPostAuthor,
  type EditablePost,
  type PostStatus,
} from "../_data/post-store"

export type DraftPatch = (patch: Partial<EditablePost>) => void

export function PanelBox({
  icon,
  title,
  action,
  children,
}: {
  icon: React.ReactNode
  title: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <header className="flex items-center gap-2 border-b border-border/60 px-4 py-2.5 text-sm font-medium">
        <span className="text-muted-foreground [&_svg]:size-4">{icon}</span>
        {title}
        {action && <span className="ms-auto flex items-center">{action}</span>}
      </header>
      <div className="flex flex-col gap-3 p-4">{children}</div>
    </section>
  )
}

function MetaRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className="inline-flex items-center gap-1.5 text-muted-foreground [&_svg]:size-3.5">
        {icon}
        {label}
      </span>
      <span className="min-w-0 truncate font-medium tabular-nums">
        {children}
      </span>
    </div>
  )
}

const STATUS_HINT: Record<PostStatus, string> = {
  draft: "فقط شما می‌توانید این نوشته را ببینید.",
  scheduled: "در زمان مقرر به‌صورت خودکار منتشر می‌شود.",
  published: "هم‌اکنون برای همه قابل مشاهده است.",
  archived: "از سایت پنهان شده و بایگانی است.",
}

export function PublishBox({
  post,
  words,
  readingMinutes,
  lastSavedAt,
  onSave,
  onPublishNow,
  onSchedule,
  onDraft,
  onArchive,
  onDelete,
}: {
  post: EditablePost
  words: number
  readingMinutes: number
  lastSavedAt: Date | null
  onSave: () => void
  onPublishNow: () => void
  onSchedule: (at: Date) => void
  onDraft: () => void
  onArchive: () => void
  onDelete: () => void
}) {
  const author = getPostAuthor(post)
  const savedAgo = useTimeAgo(lastSavedAt ?? post.createdAt, {
    updateInterval: 15000,
  })
  const [confirmDelete, setConfirmDelete] = React.useState(false)
  const [schedulerOpen, setSchedulerOpen] = React.useState(
    post.status === "scheduled"
  )
  const [scheduleValue, setScheduleValue] = React.useState<DateTimePickerValue>(
    () => {
      const base =
        post.status === "scheduled" && post.publishedAt
          ? new Date(post.publishedAt)
          : new Date(Date.now() + 24 * 60 * 60 * 1000)
      return {
        date: base,
        time: { hour: base.getHours(), minute: base.getMinutes() },
      }
    }
  )

  const handleSchedule = () => {
    if (!scheduleValue.date) {
      toastManager.add({ title: "تاریخ انتشار را انتخاب کنید", type: "error" })
      return
    }
    const at = new Date(scheduleValue.date)
    at.setHours(scheduleValue.time.hour, scheduleValue.time.minute, 0, 0)
    if (at.getTime() <= Date.now()) {
      toastManager.add({
        title: "زمان انتشار باید در آینده باشد",
        type: "error",
      })
      return
    }
    onSchedule(at)
    setSchedulerOpen(false)
  }

  return (
    <PanelBox
      icon={<Send />}
      title="انتشار"
      action={<StatusBadge status={post.status} />}
    >
      <p className="text-xs leading-5 text-muted-foreground">
        {STATUS_HINT[post.status]}
      </p>

      {post.status === "draft" && (
        <div className="flex flex-col gap-2">
          <Button onClick={onSave} variant="secondary" className="w-full">
            ذخیره پیش‌نویس
          </Button>
          <Button leadingIcon={Send} onClick={onPublishNow} className="w-full">
            منتشر کردن
          </Button>
        </div>
      )}
      {post.status === "scheduled" && post.publishedAt && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-xs tabular-nums">
            <CalendarClock className="size-4 text-muted-foreground" />
            انتشار در {formatDate(post.publishedAt, "yyyy/MM/dd - HH:mm")}
          </div>
          <Button leadingIcon={Send} onClick={onPublishNow} className="w-full">
            انتشار فوری
          </Button>
          <Button
            leadingIcon={PenLine}
            onClick={onDraft}
            variant="outline"
            className="w-full"
          >
            برگشت به پیش‌نویس
          </Button>
        </div>
      )}
      {post.status === "published" && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-xs tabular-nums">
            <Check className="size-4 text-emerald-500" />
            منتشر شده در{" "}
            {post.publishedAt
              ? formatDate(post.publishedAt, "yyyy/MM/dd - HH:mm")
              : "-"}
          </div>
          <Button onClick={onSave} className="w-full">
            به‌روزرسانی
          </Button>
          <div className="flex gap-2">
            <Button
              leadingIcon={PenLine}
              onClick={onDraft}
              variant="outline"
              className="flex-1"
            >
              پیش‌نویس
            </Button>
            <Button
              leadingIcon={Archive}
              onClick={onArchive}
              variant="outline"
              className="flex-1"
            >
              بایگانی
            </Button>
          </div>
        </div>
      )}
      {post.status === "archived" && (
        <div className="flex flex-col gap-2">
          <Button leadingIcon={Send} onClick={onPublishNow} className="w-full">
            منتشر کردن دوباره
          </Button>
          <Button
            leadingIcon={PenLine}
            onClick={onDraft}
            variant="outline"
            className="w-full"
          >
            برگشت به پیش‌نویس
          </Button>
        </div>
      )}

      {post.status !== "published" && (
        <div className="flex flex-col gap-2 rounded-lg border border-dashed p-3">
          <button
            type="button"
            onClick={() => setSchedulerOpen((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground"
          >
            <Clock className="size-3.5" />
            {schedulerOpen ? "بستن زمان‌بندی" : "زمان‌بندی انتشار"}
          </button>
          {schedulerOpen && (
            <div className="flex flex-col gap-2">
              <DateTimePicker
                value={scheduleValue}
                onValueChange={setScheduleValue}
                placeholder="تاریخ و ساعت انتشار"
              />
              <Button
                leadingIcon={CalendarClock}
                size="sm"
                variant="secondary"
                onClick={handleSchedule}
              >
                زمان‌بندی انتشار
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2 border-t border-border/60 pt-3">
        <MetaRow icon={<User />} label="نویسنده">
          <span className="inline-flex items-center gap-1.5">
            <Avatar className="size-5 after:hidden">
              <AvatarFallback className="text-[10px]">
                {author.name.charAt(0)}
              </AvatarFallback>
            </Avatar>
            {author.name}
          </span>
        </MetaRow>
        <MetaRow icon={<CalendarClock />} label="ایجاد">
          {formatDate(post.createdAt, "yyyy/MM/dd")}
        </MetaRow>
        {post.publishedAt && (
          <>
            <MetaRow icon={<Eye />} label="بازدید">
              {toFaNumber(post.views)}
            </MetaRow>
            <MetaRow icon={<MessageSquare />} label="دیدگاه">
              {toFaNumber(post.comments)}
            </MetaRow>
          </>
        )}
        <MetaRow icon={<PenLine />} label="کلمات / مطالعه">
          {toFaNumber(words)} کلمه - {toFaNumber(readingMinutes)} دقیقه
        </MetaRow>
        <MetaRow icon={<Clock />} label="آخرین ذخیره">
          {lastSavedAt ? (savedAgo ?? "…") : "هنوز ذخیره نشده"}
        </MetaRow>
      </div>

      <Button
        leadingIcon={Trash}
        variant="ghost"
        size="sm"
        onClick={() => setConfirmDelete(true)}
        className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        حذف نوشته
      </Button>

      <ResponsiveAlertDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
      >
        <ResponsiveAlertDialogContent>
          <ResponsiveAlertDialogHeader>
            <ResponsiveAlertDialogMedia>
              <Trash size={24} className="text-destructive" />
            </ResponsiveAlertDialogMedia>
            <ResponsiveAlertDialogTitle>
              حذف «{post.title || "نوشته بدون عنوان"}»؟
            </ResponsiveAlertDialogTitle>
            <ResponsiveAlertDialogDescription>
              این نوشته به سطل زباله منتقل می‌شود و تا ۳۰ روز قابل بازیابی است.
            </ResponsiveAlertDialogDescription>
          </ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogFooter>
            <ResponsiveAlertDialogCancel>انصراف</ResponsiveAlertDialogCancel>
            <ResponsiveAlertDialogAction
              variant="destructive"
              onClick={() => {
                onDelete()
                setConfirmDelete(false)
              }}
            >
              حذف نوشته
            </ResponsiveAlertDialogAction>
          </ResponsiveAlertDialogFooter>
        </ResponsiveAlertDialogContent>
      </ResponsiveAlertDialog>
    </PanelBox>
  )
}

export function CategoryBox({
  post,
  onPatch,
}: {
  post: EditablePost
  onPatch: DraftPatch
}) {
  const [categories, setCategories] = React.useState(allCategories)
  const [adding, setAdding] = React.useState(false)
  const [name, setName] = React.useState("")

  const handleAdd = () => {
    if (addCategory(name)) {
      setCategories(allCategories())
      onPatch({ category: name.trim() })
      setName("")
      setAdding(false)
      toastManager.add({ title: "دسته‌بندی اضافه شد", type: "success" })
    }
  }

  return (
    <PanelBox
      icon={<Tags />}
      title="دسته‌بندی"
      action={
        <Button
          leadingIcon={Plus}
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => setAdding((v) => !v)}
        >
          جدید
        </Button>
      }
    >
      <Select
        value={post.category}
        onValueChange={(value) => {
          if (typeof value === "string") onPatch({ category: value })
        }}
      >
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger>
          {categories.map((category) => (
            <SelectItem key={category} value={category}>
              {category}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {adding && (
        <div className="flex gap-2">
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="نام دسته جدید…"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault()
                handleAdd()
              }
            }}
          />
          <Button size="sm" onClick={handleAdd} disabled={!name.trim()}>
            افزودن
          </Button>
        </div>
      )}
    </PanelBox>
  )
}

export function TagsBox({
  post,
  onPatch,
}: {
  post: EditablePost
  onPatch: DraftPatch
}) {
  const [input, setInput] = React.useState("")
  const suggestions = React.useMemo(() => {
    const used = new Set(post.tags)
    return allTags()
      .filter((tag) => !used.has(tag))
      .filter((tag) => !input.trim() || tag.includes(input.trim()))
      .slice(0, 6)
  }, [post.tags, input])

  const addTag = (raw: string) => {
    const tag = raw.trim().replace(/،/g, "")
    if (!tag || post.tags.includes(tag)) return
    onPatch({ tags: [...post.tags, tag] })
  }

  const commitInput = () => {
    if (!input.trim()) return
    // Support pasting "a, b، c" in one go.
    for (const part of input.split(/[,،]/)) addTag(part)
    setInput("")
  }

  const removeTag = (tag: string) => {
    onPatch({ tags: post.tags.filter((t) => t !== tag) })
  }

  return (
    <PanelBox icon={<Tags />} title="برچسب‌ها">
      {post.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {post.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => removeTag(tag)}
              title={`حذف برچسب ${tag}`}
              aria-label={`حذف برچسب ${tag}`}
              className="inline-flex items-center gap-1 rounded-full border border-transparent bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground transition-colors outline-none hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/50 [&_svg]:size-3"
            >
              {tag}
              <X aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
      <InputGroup>
        <InputGroupInput
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="برچسب جدید"
          aria-label="برچسب جدید"
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault()
              commitInput()
            } else if (
              event.key === "Backspace" &&
              !input &&
              post.tags.length > 0
            ) {
              removeTag(post.tags[post.tags.length - 1]!)
            }
          }}
          onBlur={commitInput}
        />
        <InputGroupAddon align="inline-end">
          {/* No `disabled` here: a disabled button stamps `data-disabled`,
              which the InputGroup turns into pointer-events-none + opacity
              for the WHOLE group - locking the input itself. Empty submits
              are already a no-op in commitInput. */}
          <InputGroupButton
            type="button"
            variant="secondary"
            onClick={commitInput}
          >
            ثبت
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => addTag(tag)}
              className="rounded-full border border-dashed px-2 py-0.5 text-xs text-muted-foreground transition-colors outline-none hover:border-solid hover:text-foreground"
            >
              + {tag}
            </button>
          ))}
        </div>
      )}
    </PanelBox>
  )
}

export function CoverBox({
  post,
  onPatch,
}: {
  post: EditablePost
  onPatch: DraftPatch
}) {
  // Uncommitted input; null means "showing the saved cover".
  const [pendingUrl, setPendingUrl] = React.useState<string | null>(null)
  const url = pendingUrl ?? post.cover

  const applyUrl = () => {
    const trimmed = url.trim()
    setPendingUrl(null)
    if (trimmed !== post.cover) onPatch({ cover: trimmed })
  }

  const shuffle = () => {
    const seed = Math.random().toString(36).slice(2, 8)
    onPatch({ cover: `https://picsum.photos/seed/velin-${seed}/1280/720` })
  }

  return (
    <PanelBox icon={<ImagePlus />} title="تصویر شاخص">
      {post.cover ? (
        <img
          src={post.cover}
          alt=""
          className="aspect-video w-full rounded-lg border border-border object-cover"
        />
      ) : (
        <div className="flex aspect-video w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-muted-foreground">
          <ImagePlus className="size-5" />
          <span className="text-xs">بدون تصویر شاخص</span>
        </div>
      )}
      <Input
        dir="ltr"
        value={url}
        onChange={(event) => setPendingUrl(event.target.value)}
        placeholder="https://…"
        className="text-left font-mono text-xs"
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault()
            applyUrl()
          }
        }}
        onBlur={applyUrl}
      />
      <div className="flex gap-2">
        <Button
          leadingIcon={Shuffle}
          size="sm"
          variant="outline"
          className="flex-1"
          onClick={shuffle}
        >
          تصویر تصادفی
        </Button>
        {post.cover && (
          <Button
            leadingIcon={Trash}
            size="sm"
            variant="ghost"
            onClick={() => onPatch({ cover: "" })}
            className="text-destructive hover:text-destructive"
          >
            حذف
          </Button>
        )}
      </div>
    </PanelBox>
  )
}

export function ExcerptBox({
  post,
  content,
  onPatch,
}: {
  post: EditablePost
  content: Value
  onPatch: DraftPatch
}) {
  const length = post.excerpt.length
  const over = length > 160

  return (
    <PanelBox
      icon={<PenLine />}
      title="گزیده"
      action={
        <Button
          leadingIcon={Sparkles}
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => onPatch({ excerpt: excerptOf(content, 160) })}
          title="تولید خودکار از متن"
        >
          خودکار
        </Button>
      }
    >
      <Textarea
        value={post.excerpt}
        onChange={(event) => onPatch({ excerpt: event.target.value })}
        placeholder="خلاصه کوتاه نوشته برای فهرست‌ها و شبکه‌های اجتماعی…"
        rows={3}
      />
      <span
        className={`text-xs tabular-nums ${over ? "text-destructive" : "text-muted-foreground"}`}
      >
        {toFaNumber(length)} / {toFaNumber(160)} حرف
      </span>
    </PanelBox>
  )
}
