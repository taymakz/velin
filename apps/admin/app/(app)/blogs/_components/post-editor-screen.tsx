"use client"

// Full WordPress-style post editor screen: sticky action bar, title,
// permalink hint, rich content editor with fullscreen + read-only preview,
// and a sidebar of meta boxes (publish flow, category, tags, cover, excerpt,
// SEO). Everything persists locally through the post store - no endpoints.

import * as React from "react"
import { browser, createPortal } from "react-dom"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, PenLine, RotateCcw } from "lucide-react"

import { RichEditor } from "@/components/rich-editor/rich-editor"
import type { EditorViewMode } from "@/components/rich-editor/rich-editor-toolbar"

import { Button } from "@workspace/ui/components/button"
import { SidebarToggle } from "@/components/layout/sidebar-toggle"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { toastManager } from "@workspace/ui/components/toast"
import { TooltipProvider } from "@workspace/ui/components/tooltip"
import { toFaNumber } from "@workspace/ui/lib/format"
import { matchesKey } from "@workspace/ui/lib/keyboard"
import { useDebouncedCallback } from "@workspace/ui/hooks/use-debounced-callback"
import { useTimeAgo } from "@workspace/ui/hooks/use-time-ago"
import { cn } from "@workspace/ui/lib/utils"
import { KEYS, type Value } from "platejs"

import type { PostStatus } from "../_data/post-store"
import { StatusBadge } from "./posts-table"
import {
  CategoryBox,
  CoverBox,
  ExcerptBox,
  PublishBox,
  TagsBox,
  type DraftPatch,
} from "./post-panels"
import { SeoPanel } from "./post-seo-panel"
import {
  autosaveMatchesPost,
  clearAutosave,
  readAutosave,
  writeAutosave,
  type AutosaveData,
} from "../_data/post-autosave"
import {
  countWords,
  deletePost,
  excerptOf,
  readingMinutesOf,
  savePost,
  slugTaken,
  useEditablePostBySlugOrId,
  valueToText,
  type EditablePost,
} from "../_data/post-store"

/** Empty document for null-safe content stats before the post resolves. */ const EMPTY_DOC =
  [{ type: KEYS.p, children: [{ text: "" }] }] as Value
/** Null-safe stand-in for the action hook's parameter types; the actions are
    only reachable from UI rendered after the `!post` guard. */
const EMPTY_POST = {
  id: "",
  slug: "",
  title: "",
  excerpt: "",
  cover: "",
  category: "",
  tags: [],
  status: "draft",
  views: 0,
  readingMinutes: 0,
  createdAt: new Date(0),
  publishedAt: null,
  authorId: "",
  content: EMPTY_DOC,
  seo: {
    metaTitle: "",
    metaDescription: "",
    canonical: "",
    focusKeyword: "",
    noindex: false,
    nofollow: false,
    ogTitle: "",
    ogDescription: "",
    ogImage: "",
  },
} as unknown as EditablePost

/** Word/reading-time/save-state summary under the editor (and in the
    fullscreen bottom strip). */
function EditorStatsRow({
  words,
  readingMinutes,
  dirty,
  lastSavedAt,
  savedAgo,
}: {
  words: number
  readingMinutes: number
  dirty: boolean
  lastSavedAt: Date | null
  savedAgo: string | null
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
      <span>{toFaNumber(words)} کلمه</span>
      <span>{toFaNumber(readingMinutes)} دقیقه مطالعه</span>
      <span className="inline-flex items-center gap-1.5">
        <span
          className={cn(
            "size-1.5 rounded-full",
            dirty ? "bg-amber-500" : "bg-emerald-500"
          )}
        />
        {dirty
          ? "تغییرات ذخیره نشده"
          : lastSavedAt
            ? `ذخیره شده ${savedAgo ?? ""}`
            : "بدون تغییر"}
      </span>
    </div>
  )
}

/** Non-fullscreen action bar: back link, status, live title. */
function PostTopBar({ status, title }: { status: PostStatus; title: string }) {
  return (
    <div className="sticky top-0 z-30 flex h-11 shrink-0 items-center gap-1 border-b border-border/60 bg-background-2 px-2">
      <SidebarToggle />
      <Button
        leadingIcon={ArrowRight}
        variant="ghost"
        size="sm"
        nativeButton={false}
        render={<Link href="/blogs" />}
        className="shrink-0 gap-1 px-2 text-muted-foreground"
      >
        <span className="hidden sm:inline">نوشته‌ها</span>
      </Button>
      <div className="flex min-w-0 items-center gap-2 ps-1">
        <StatusBadge status={status} />
        <h2 className="min-w-0 truncate text-sm font-medium">
          {title.trim() || "نوشته بدون عنوان"}
        </h2>
      </div>
    </div>
  )
}

/** Crash-recovery banner for a newer localStorage autosave snapshot. */
function RecoveryBanner({
  foundAgo,
  onRestore,
  onDiscard,
}: {
  foundAgo: string | null
  onRestore: () => void
  onDiscard: () => void
}) {
  return (
    <div className="mx-4 mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs lg:mx-6">
      <span className="inline-flex items-center gap-1.5 font-medium">
        <RotateCcw size={14} />
        تغییرات ذخیره‌نشده‌ای از {foundAgo || "…"} پیدا شد
      </span>
      <span className="ms-auto flex items-center gap-2">
        <Button size="sm" onClick={onRestore}>
          بازیابی تغییرات
        </Button>
        <Button size="sm" variant="ghost" onClick={onDiscard}>
          نادیده گرفتن
        </Button>
      </span>
    </div>
  )
}

/** Title input + permalink hint above the editor. */
function TitleBlock({
  title,
  slug,
  onTitleChange,
}: {
  title: string
  slug: string
  onTitleChange: (title: string) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <input
        value={title}
        dir="rtl"
        onChange={(event) => onTitleChange(event.target.value)}
        placeholder="عنوان نوشته…"
        aria-label="عنوان نوشته"
        className="w-full bg-transparent text-xl leading-9 font-bold outline-none placeholder:text-muted-foreground placeholder:opacity-60 md:text-2xl md:leading-10"
      />
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <span>پیوند یکتا:</span>
        <span dir="ltr" className="font-mono">
          /blogs/{slug || "…"}
        </span>
        <span className="text-muted-foreground opacity-70">
          (ویرایش از بخش سئو)
        </span>
      </div>
    </div>
  )
}

/** Read-only hint for the preview / markdown view modes. */
function ViewModeHint({ view }: { view: EditorViewMode }) {
  if (view === "preview") {
    return (
      <p className="rounded-lg border border-dashed px-3 py-2 text-xs leading-5 text-muted-foreground">
        حالت پیش‌نمایش - متن فقط خواندنی است؛ برای ادامه ویرایش از دکمه‌های نوار
        ابزار ویرایشگر استفاده کنید.
      </p>
    )
  }
  if (view === "code") {
    return (
      <p className="rounded-lg border border-dashed px-3 py-2 text-xs leading-5 text-muted-foreground">
        حالت Markdown - نمایش خام متن فقط برای بازبینی است؛ برای ویرایش به حالت
        متن برگردید.
      </p>
    )
  }
  return null
}

/** Publish/category/tags/cover/excerpt/SEO meta boxes. Keyed by post id at
    the call site so inner state restarts clean between posts. */
function PostMetaSidebar({
  live,
  words,
  readingMinutes,
  lastSavedAt,
  content,
  actions,
}: {
  live: EditablePost
  words: number
  readingMinutes: number
  lastSavedAt: Date | null
  content: Value
  actions: {
    onSave: () => void
    onPublishNow: () => void
    onSchedule: (at: Date) => void
    onDraft: () => void
    onArchive: () => void
    onDelete: () => void
    onPatch: DraftPatch
  }
}) {
  return (
    <aside className="flex min-w-0 flex-col gap-4">
      <PublishBox
        post={live}
        words={words}
        readingMinutes={readingMinutes}
        lastSavedAt={lastSavedAt}
        onSave={actions.onSave}
        onPublishNow={actions.onPublishNow}
        onSchedule={actions.onSchedule}
        onDraft={actions.onDraft}
        onArchive={actions.onArchive}
        onDelete={actions.onDelete}
      />
      <CategoryBox post={live} onPatch={actions.onPatch} />
      <TagsBox post={live} onPatch={actions.onPatch} />
      <CoverBox post={live} onPatch={actions.onPatch} />
      <ExcerptBox post={live} content={content} onPatch={actions.onPatch} />
      <SeoPanel
        post={live}
        content={content}
        words={words}
        onPatch={actions.onPatch}
      />
    </aside>
  )
}

/** Fullscreen writing mode: a body portal overlaying the whole app shell.
    Playground-style layout - the toolbar is the top row (top-0), the surface
    fills the rest, and the title/status/stats live in the bottom strip.

    Must render through a portal: ancestors of the page shell (scroll
    containers, animated/transformed wrappers) would otherwise clip
    `fixed inset-0` to themselves instead of the viewport. Fullscreen is
    only reachable via client interaction, so `document` is never touched
    during the server render. */
function FullscreenEditor({
  live,
  status,
  editorKey,
  value,
  onContentChange,
  view,
  onViewChange,
  onExit,
  onTitleChange,
  statsRow,
}: {
  live: EditablePost
  status: PostStatus
  editorKey: string
  value: Value
  onContentChange: (value: Value) => void
  view: EditorViewMode
  onViewChange: (view: EditorViewMode) => void
  onExit: () => void
  onTitleChange: (title: string) => void
  statsRow: React.ReactNode
}) {
  // Browser-only rendering through the platform API: on the server
  // use(browser()) defers this subtree to the browser instead of a
  // hand-rolled `typeof document` guard. Fullscreen is only reachable from
  // client interaction, so the server pass never renders this subtree.
  React.use(browser())
  return createPortal(
    // Opaque page base: `bg-background-1` has no token in this theme
    // (only --background-1/2), so it would render transparent and let
    // the shell show through.
    <div className="fixed inset-0 z-50 flex min-h-0 flex-col bg-background-1">
      <div className="flex min-h-0 flex-1 flex-col">
        <RichEditor
          key={editorKey}
          value={value}
          onChange={onContentChange}
          view={view}
          onViewChange={onViewChange}
          fullscreen
          onToggleFullscreen={onExit}
          bare
        />
      </div>
      <div className="flex shrink-0 items-center gap-3 border-t border-border/60 px-4 py-1.5">
        <input
          value={live.title}
          dir="rtl"
          onChange={(event) => onTitleChange(event.target.value)}
          placeholder="عنوان نوشته…"
          aria-label="عنوان نوشته"
          className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:text-muted-foreground placeholder:opacity-60"
        />
        <StatusBadge status={status} />
        <div className="hidden shrink-0 md:block">{statsRow}</div>
      </div>
    </div>,
    // eslint-disable-next-line react-doctor/no-unguarded-browser-global-in-render-or-hook-init -- unreachable on the server: use(browser()) above throws the recoverable error before createPortal's arguments evaluate.
    document.body
  )
}

function PostNotFound() {
  return (
    <div className="flex min-h-full flex-col gap-6">
      <div className="px-4 pt-6 pb-6 lg:px-6">
        <Empty className="rounded-xl border bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <PenLine size={16} />
            </EmptyMedia>
            <EmptyTitle>نوشته‌ای با این شناسه پیدا نشد.</EmptyTitle>
            <EmptyDescription>
              ممکن است حذف شده باشد یا آدرس اشتباه وارد شده باشد.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/blogs" />}
            >
              بازگشت به نوشته‌ها
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    </div>
  )
}

/** All mutation handlers for the working copy, extracted so the screen
    component stays a thin render. Owns validation toasts, persistence,
    autosave bookkeeping and slug-follows-title URL rewrites. */
function usePostEditorActions({
  post,
  draft,
  effective,
  effectiveContent,
  text,
  recovery,
  debouncedAutosave,
  setDraft,
  setContent,
  setDirty,
  setRecovery,
  setLastSavedAt,
}: {
  post: EditablePost
  draft: EditablePost | null
  effective: EditablePost
  effectiveContent: Value
  text: string
  recovery: { at: Date; data: AutosaveData } | null
  debouncedAutosave: {
    cancel: () => void
    call: (id: string, data: AutosaveData) => void
  }
  setDraft: React.Dispatch<React.SetStateAction<EditablePost | null>>
  setContent: React.Dispatch<React.SetStateAction<Value | null>>
  setDirty: React.Dispatch<React.SetStateAction<boolean>>
  setRecovery: React.Dispatch<
    React.SetStateAction<{ at: Date; data: AutosaveData } | null>
  >
  setLastSavedAt: React.Dispatch<React.SetStateAction<Date | null>>
}) {
  const router = useRouter()

  const applyPatch: DraftPatch = (partial) => {
    setDraft((current) => ({ ...(current ?? post), ...partial }))
    setDirty(true)
  }

  /** Persists the working copy; returns false when validation blocks it. */
  const persist = (overrides: Partial<EditablePost> = {}): boolean => {
    const next: EditablePost = {
      ...post,
      ...(draft ?? {}),
      ...overrides,
      slug: (overrides.slug ?? draft?.slug ?? post.slug)
        .trim()
        .toLowerCase()
        .replace(/[\s_]+/g, "-"),
      title: (overrides.title ?? draft?.title ?? post.title).trim(),
      content: effectiveContent,
      readingMinutes: readingMinutesOf(effectiveContent),
      excerpt:
        (overrides.excerpt ?? draft?.excerpt ?? post.excerpt).trim() ||
        excerptOf(effectiveContent, 160),
    }
    if (!next.slug) {
      toastSlugEmpty()
      return false
    }
    if (slugTaken(next.slug, next.id)) {
      toastSlugTaken()
      return false
    }
    savePost(next)
    debouncedAutosave.cancel()
    clearAutosave(next.id)
    setRecovery(null)
    setDraft(null)
    setContent(null)
    setDirty(false)
    setLastSavedAt(new Date())
    // The detail URL follows slug edits (multi-segment slugs can't be a
    // single route param, so those keep their id-based URL).
    if (next.slug !== post.slug && !next.slug.includes("/")) {
      router.replace("/blogs/" + next.slug)
    }
    return true
  }

  const needsContent = (): boolean => {
    if (!effective.title.trim()) {
      toastTitleMissing()
      return false
    }
    if (!text) {
      toastContentEmpty()
      return false
    }
    return true
  }

  const handleSave = () => {
    if (persist()) toastSaved()
  }

  const handlePublishNow = () => {
    if (!needsContent()) return
    if (persist({ status: "published", publishedAt: new Date() })) {
      toastPublished()
    }
  }

  const handleSchedule = (at: Date) => {
    if (!needsContent()) return
    if (persist({ status: "scheduled", publishedAt: at })) {
      toastScheduled()
    }
  }

  const handleDraft = () => {
    if (persist({ status: "draft", publishedAt: null })) {
      toastToDraft()
    }
  }

  const handleArchive = () => {
    if (persist({ status: "archived" })) {
      toastArchived()
    }
  }

  const handleDelete = () => {
    deletePost(post.id)
    clearAutosave(post.id)
    toastDeleted()
    router.push("/blogs")
  }

  const handleRestoreAutosave = () => {
    if (!recovery) return
    const { data } = recovery
    setDraft({
      ...(draft ?? post),
      title: data.title,
      excerpt: data.excerpt,
      cover: data.cover,
      category: data.category,
      tags: data.tags,
      seo: data.seo,
    })
    setContent(data.content)
    setDirty(true)
    setRecovery(null)
    toastRecovered()
  }

  const handleDiscardAutosave = () => {
    clearAutosave(post.id)
    setRecovery(null)
  }

  return {
    applyPatch,
    handleSave,
    handlePublishNow,
    handleSchedule,
    handleDraft,
    handleArchive,
    handleDelete,
    handleRestoreAutosave,
    handleDiscardAutosave,
  }
}

/** Escape closes an active overlay (fullscreen editor). */
function useEscapeToExit(active: boolean, onExit: () => void) {
  React.useEffect(() => {
    if (!active) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onExit()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [active, onExit])
}

/** Locks the page scroll while an active overlay is up. */
function useBodyScrollLock(active: boolean) {
  React.useEffect(() => {
    if (!active) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [active])
}

/** Ctrl/Cmd+S triggers the latest save handler. */
function useSaveShortcut(onSave: () => void) {
  const onSaveRef = React.useRef(onSave)
  React.useEffect(() => {
    onSaveRef.current = onSave
  })
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && matchesKey(event, "s")) {
        event.preventDefault()
        onSaveRef.current()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])
}

/** Working copy + crash-recovery state for one post, including the
    render-time resets for navigation between posts. */
function usePostDraft(
  postId: string,
  storedPost: EditablePost | null,
  initialPost: EditablePost | null
) {
  const post = storedPost ?? initialPost

  // Working copy - null means "pristine, read from the store".
  const [draft, setDraft] = React.useState<EditablePost | null>(null)
  const [content, setContent] = React.useState<Value | null>(null)
  const [dirty, setDirty] = React.useState(false)
  const [view, setView] = React.useState<EditorViewMode>("edit")
  const [fullscreen, setFullscreen] = React.useState(false)
  const [lastSavedAt, setLastSavedAt] = React.useState<Date | null>(null)
  const savedAgo = useTimeAgo(lastSavedAt ?? "", { updateInterval: 15000 })

  // Crash recovery: an autosave snapshot newer than the saved post offers a
  // restore banner (render-time sync, guarded like the draft reset below).
  const [recoveryFor, setRecoveryFor] = React.useState<string | null>(null)
  const [recovery, setRecovery] = React.useState<{
    at: Date
    data: AutosaveData
  } | null>(null)
  if (recoveryFor !== postId) {
    setRecoveryFor(postId)
    const base = storedPost ?? initialPost
    const snapshot = readAutosave(postId)
    setRecovery(
      snapshot && base && !autosaveMatchesPost(snapshot.data, base)
        ? snapshot
        : null
    )
  }
  const recoveryAgo = useTimeAgo(recovery?.at ?? "", { updateInterval: 15000 })

  // Navigating between posts resets the working copy - render-time
  // adjustment (sanctioned prev-comparison pattern), not an effect.
  const [editingId, setEditingId] = React.useState(postId)
  if (editingId !== postId) {
    setEditingId(postId)
    setDraft(null)
    setContent(null)
    setDirty(false)
    setView("edit")
    setFullscreen(false)
    setLastSavedAt(null)
  }

  return {
    post,
    draft,
    setDraft,
    content,
    setContent,
    dirty,
    setDirty,
    view,
    setView,
    fullscreen,
    setFullscreen,
    lastSavedAt,
    setLastSavedAt,
    savedAgo,
    recovery,
    setRecovery,
    recoveryAgo,
  }
}

export function PostEditorScreen({
  postId,
  initialPost,
}: {
  postId: string
  initialPost: EditablePost | null
}) {
  const storedPost = useEditablePostBySlugOrId(postId)

  const {
    post,
    draft,
    setDraft,
    content,
    setContent,
    dirty,
    setDirty,
    view,
    setView,
    fullscreen,
    setFullscreen,
    lastSavedAt,
    setLastSavedAt,
    savedAgo,
    recovery,
    setRecovery,
    recoveryAgo,
  } = usePostDraft(postId, storedPost ?? null, initialPost)

  // Esc exits fullscreen; the page scroll stays locked behind the overlay.
  useEscapeToExit(fullscreen, () => setFullscreen(false))
  useBodyScrollLock(fullscreen)

  // Crash-safe editing: mirrors unsaved changes to localStorage (keyed by
  // post id); the write effect below paces the actual calls.
  const debouncedAutosave = useDebouncedCallback(
    (id: string, data: AutosaveData) => writeAutosave(id, data),
    { delay: 2000 }
  )

  // Everything below is null-safe so every hook runs on every render -
  // the `!post` branch comes after the hooks, never between them.
  const effective: EditablePost | null = post
    ? draft
      ? { ...post, ...draft }
      : post
    : null
  const effectiveContent = content ?? post?.content ?? EMPTY_DOC
  const text = valueToText(effectiveContent)
  const words = countWords(text)
  const readingMinutes = readingMinutesOf(effectiveContent)

  // The actions are only reachable from UI rendered after the `!post` guard,
  // so the EMPTY_POST stand-in below never surfaces.
  const actions = usePostEditorActions({
    post: post ?? EMPTY_POST,
    draft,
    effective: effective ?? EMPTY_POST,
    effectiveContent,
    text,
    recovery,
    debouncedAutosave,
    setDraft,
    setContent,
    setDirty,
    setRecovery,
    setLastSavedAt,
  })

  useSaveShortcut(actions.handleSave)

  // Runs after every render while dirty - the debounce timer does the
  // actual pacing; nothing is set here.
  React.useEffect(() => {
    const source = effective
    if (!dirty || !post || !source) return
    debouncedAutosave.call(post.id, {
      title: source.title,
      excerpt: source.excerpt,
      cover: source.cover,
      category: source.category,
      tags: source.tags,
      content: effectiveContent,
      seo: source.seo,
    })
  })

  if (!post) return <PostNotFound />

  // Past the `!post` branch `effective` is non-null; `live` carries that.
  const live = effective as EditablePost
  const handleContentChange = (value: Value) => {
    setContent(value)
    setDirty(true)
  }

  const statsRow = (
    <EditorStatsRow
      words={words}
      readingMinutes={readingMinutes}
      dirty={dirty}
      lastSavedAt={lastSavedAt}
      savedAgo={savedAgo}
    />
  )

  // Plate hooks (toolbar, floating link) need the editor context, so the
  // tooltip provider wraps everything including the bar.
  return (
    <TooltipProvider delay={300}>
      {fullscreen ? (
        <FullscreenEditor
          live={live}
          status={post.status}
          editorKey={post.id}
          value={effectiveContent}
          onContentChange={handleContentChange}
          view={view}
          onViewChange={setView}
          onExit={() => setFullscreen(false)}
          onTitleChange={(title) => actions.applyPatch({ title })}
          statsRow={statsRow}
        />
      ) : (
        <div className="flex min-h-full flex-col">
          <PostTopBar status={post.status} title={live.title} />
          {recovery && (
            <RecoveryBanner
              foundAgo={recoveryAgo}
              onRestore={actions.handleRestoreAutosave}
              onDiscard={actions.handleDiscardAutosave}
            />
          )}
          <div className="grid flex-1 gap-4 px-4 py-4 pb-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-6">
            <div className="flex min-w-0 flex-col gap-4">
              <TitleBlock
                title={live.title}
                slug={live.slug}
                onTitleChange={(title) => actions.applyPatch({ title })}
              />
              <ViewModeHint view={view} />
              <div className="overflow-hidden rounded-xl border bg-card">
                <RichEditor
                  key={post.id}
                  value={effectiveContent}
                  onChange={handleContentChange}
                  view={view}
                  onViewChange={setView}
                  fullscreen={fullscreen}
                  onToggleFullscreen={() => setFullscreen((v) => !v)}
                />
              </div>
              {statsRow}
            </div>
            {/* Keyed by post so every box (scheduler, tag input, slug check,
                OG collapsible…) restarts clean when navigating between posts. */}
            <PostMetaSidebar
              key={post.id}
              live={live}
              words={words}
              readingMinutes={readingMinutes}
              lastSavedAt={lastSavedAt}
              content={effectiveContent}
              actions={{
                onSave: actions.handleSave,
                onPublishNow: actions.handlePublishNow,
                onSchedule: actions.handleSchedule,
                onDraft: actions.handleDraft,
                onArchive: actions.handleArchive,
                onDelete: actions.handleDelete,
                onPatch: actions.applyPatch,
              }}
            />
          </div>
        </div>
      )}
    </TooltipProvider>
  )
}

// Toast helpers kept at module scope so the screen body stays lean.
function toastSaved() {
  toastManager.add({ title: "ذخیره شد", type: "success" })
}
function toastSlugEmpty() {
  toastManager.add({ title: "نامک نمی‌تواند خالی باشد", type: "error" })
}
function toastSlugTaken() {
  toastManager.add({
    title: "این نامک قبلاً استفاده شده است",
    description: "از بخش سئو یک نامک یکتا انتخاب کنید.",
    type: "error",
  })
}
function toastTitleMissing() {
  toastManager.add({ title: "اول یک عنوان بنویسید", type: "error" })
}
function toastContentEmpty() {
  toastManager.add({ title: "متن نوشته خالی است", type: "error" })
}
function toastPublished() {
  toastManager.add({ title: "نوشته منتشر شد", type: "success" })
}
function toastScheduled() {
  toastManager.add({ title: "انتشار زمان‌بندی شد", type: "success" })
}
function toastToDraft() {
  toastManager.add({ title: "به پیش‌نویس برگشت", type: "success" })
}
function toastArchived() {
  toastManager.add({ title: "نوشته بایگانی شد", type: "success" })
}
function toastDeleted() {
  toastManager.add({ title: "نوشته حذف شد", type: "success" })
}
function toastRecovered() {
  toastManager.add({ title: "تغییرات بازیابی شد", type: "success" })
}
