// Local post store - the blog has no backend in this template, so drafts
// created in the admin, edits to the mock posts and deletions all live in
// localStorage (key below) and are merged over the seeded `posts` mock.
//
// Intentionally *no* "use client" directive: the pure helpers and the seeded
// snapshot are imported by the server `[id]` page for the first paint, while
// the hooks and mutations run in client components. Every browser-only access
// is guarded by `typeof window`, and server snapshots return the seeds only.

import * as React from "react"
import { KEYS, type Value } from "platejs"

import { createLocalStore } from "@/lib/local-store"
import { users } from "../../users/_data/users"
import {
  findPostById,
  POST_CATEGORIES,
  posts,
  type Post,
  type PostStatus,
} from "./posts"

export type { PostStatus }
export type { Post }
export { getPostAuthor } from "./posts"
export {
  POST_CATEGORIES,
  postStatusLabels,
  postStatusDotClass,
  POST_STATUSES,
  statusRank,
} from "./posts"

export type PostSeo = {
  metaTitle: string
  metaDescription: string
  canonical: string
  focusKeyword: string
  noindex: boolean
  nofollow: boolean
  ogTitle: string
  ogDescription: string
  ogImage: string
}

/** A post plus everything the editor owns: tags, Plate content and SEO. */
export type EditablePost = Post & {
  tags: string[]
  content: Value
  seo: PostSeo
}

const STORAGE_KEY = "velin.blog.v1"

type StoredState = {
  /** Full snapshots of posts created in the admin (dates as ISO strings). */
  created: StoredEditablePost[]
  /** Whole-post overrides for edited seed posts, keyed by id. */
  patches: Record<string, StoredEditablePost>
  deleted: string[]
  /** Categories added in the admin. */
  categories: string[]
}

type StoredEditablePost = Omit<EditablePost, "createdAt" | "publishedAt"> & {
  createdAt: string
  publishedAt: string | null
}

const EMPTY_STATE: StoredState = {
  created: [],
  patches: {},
  deleted: [],
  categories: [],
}

// ── text helpers ─────────────────────────────────────────────────────────────

const TAG_POOL = [
  "سئو",
  "آموزش",
  "فروشگاه اینترنتی",
  "بازاریابی",
  "طراحی رابط کاربری",
  "تولید محتوا",
  "تجارت الکترونیک",
  "سرعت سایت",
  "شبکه‌های اجتماعی",
  "تجربه کاربری",
]

const SEED_PARAGRAPHS = [
  "در این نوشته به‌صورت کاربردی و قدم‌به‌قدم سراغ موضوع رفته‌ایم؛ از مفاهیم پایه شروع می‌کنیم و بعد با مثال‌های واقعی جلو می‌رویم تا بتوانید همین امروز در فروشگاه خودتان پیاده‌سازی کنید.",
  "نکته مهم این است که هیچ فرمول جادویی وجود ندارد؛ چیزی که جواب می‌دهد ترکیبِ شناخت مخاطب، آزمون مداوم و اندازه‌گیری دقیق نتایج است. در ادامه هر سه را با هم بررسی می‌کنیم.",
  "اگر بخواهیم یک جمع‌بندی کوتاه داشته باشیم: اول وضعیت فعلی را بسنجید، بعد کوچک‌ترین تغییری که بیشترین اثر را دارد پیدا کنید و در نهایت نتیجه را اندازه بگیرید و تکرار کنید.",
  "تجربه تیم ما نشان می‌دهد تمرکز روی همین چند اصل ساده، در بلندمدت اختلاف بزرگی با رقبا می‌سازد؛ به‌شرطی که مستمر و منظم اجرا شوند نه مقطعی و هیجانی.",
]

function seedIndexOf(post: Post): number {
  const match = /^post-(\d+)$/.exec(post.id)
  if (match) return Number(match[1])
  let hash = 0
  for (const char of post.id) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return Math.abs(hash)
}

function textBlock(type: string, text: string) {
  return { type, children: [{ text }] }
}

/** Deterministic starter content so every seeded post opens as a real article. */
export function seedContent(post: Post): Value {
  const i = seedIndexOf(post)
  const pick = (n: number) => SEED_PARAGRAPHS[(i + n) % SEED_PARAGRAPHS.length]!
  return [
    textBlock(KEYS.p, post.excerpt),
    textBlock(KEYS.h2, "نکته‌های کلیدی این نوشته"),
    textBlock(KEYS.p, pick(1)),
    {
      type: KEYS.blockquote,
      children: [{ type: KEYS.p, children: [{ text: pick(3) }] }],
    },
    textBlock(KEYS.p, pick(2)),
  ] as Value
}

export function seedTags(post: Post): string[] {
  const i = seedIndexOf(post)
  return [
    TAG_POOL[i % TAG_POOL.length]!,
    TAG_POOL[(i + 4) % TAG_POOL.length]!,
  ].filter((tag, index, all) => all.indexOf(tag) === index)
}

export function defaultSeo(): PostSeo {
  return {
    metaTitle: "",
    metaDescription: "",
    canonical: "",
    focusKeyword: "",
    noindex: false,
    nofollow: false,
    ogTitle: "",
    ogDescription: "",
    ogImage: "",
  }
}

/** Plain-text extraction for word count, reading time and SEO checks. */
export function valueToText(value: Value): string {
  const parts: string[] = []
  const walk = (nodes: unknown): void => {
    if (!Array.isArray(nodes)) return
    for (const node of nodes) {
      if (typeof node !== "object" || node === null) continue
      const record = node as Record<string, unknown>
      if (typeof record.text === "string") parts.push(record.text)
      walk(record.children)
    }
  }
  walk(value)
  return parts.join(" ").replace(/\s+/g, " ").trim()
}

export function countWords(text: string): number {
  const words = text.split(/\s+/).filter(Boolean)
  return words.length
}

export function readingMinutesOf(value: Value): number {
  return Math.max(1, Math.ceil(countWords(valueToText(value)) / 200))
}

export function excerptOf(value: Value, max = 160): string {
  const text = valueToText(value)
  return text.length > max ? `${text.slice(0, max).trim()}…` : text
}

// ── persistence ──────────────────────────────────────────────────────────────

const postStore = createLocalStore<StoredState>({
  storageKey: STORAGE_KEY,
  fallback: EMPTY_STATE,
  parse: (raw) => {
    if (typeof raw !== "object" || raw === null) return null
    const parsed = raw as Partial<StoredState>
    return {
      created: Array.isArray(parsed.created) ? parsed.created : [],
      patches:
        parsed.patches && typeof parsed.patches === "object"
          ? parsed.patches
          : {},
      deleted: Array.isArray(parsed.deleted) ? parsed.deleted : [],
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
    }
  },
})

function getStored(): StoredState {
  return postStore.read()
}

/** Persistence + notify, after in-place mutation of the state object. */
function emit() {
  postStore.write(postStore.read())
}

// ── (de)serialization ────────────────────────────────────────────────────────

function revive(storedPost: StoredEditablePost): EditablePost {
  return {
    ...storedPost,
    createdAt: new Date(storedPost.createdAt),
    publishedAt: storedPost.publishedAt
      ? new Date(storedPost.publishedAt)
      : null,
  }
}

function dehydrate(post: EditablePost): StoredEditablePost {
  return {
    ...post,
    createdAt: post.createdAt.toISOString(),
    publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
  }
}

// ── public API ───────────────────────────────────────────────────────────────

function applyPatch(post: Post): EditablePost {
  const patch = getStored().patches[post.id]
  if (!patch) {
    return {
      ...post,
      tags: seedTags(post),
      content: seedContent(post),
      seo: defaultSeo(),
    }
  }
  const revived = revive(patch)
  return {
    ...post,
    ...revived,
    id: post.id,
  }
}

/** Seed post as an editable post, without any local patch - the server's
    first-paint snapshot. */
export function toEditablePost(seed: Post): EditablePost {
  return {
    ...seed,
    tags: seedTags(seed),
    content: seedContent(seed),
    seo: defaultSeo(),
  }
}

/** Seed lookup by id or slug (slugs are unique, ids stable). Server-safe. */
export function findSeedPost(value: string): Post | undefined {
  const direct = findPostById(value)
  if (direct) return direct
  const needle = value.trim().toLowerCase()
  if (!needle) return undefined
  return posts.find((p) => p.slug.trim().toLowerCase() === needle)
}

/** Seed post merged with its local patch, or a locally created post. */
export function getEditablePost(id: string): EditablePost | undefined {
  const created = getStored().created.find((p) => p.id === id)
  if (created) return revive(created)
  const seed = findPostById(id)
  if (!seed) return undefined
  if (getStored().deleted.includes(id)) return undefined
  return applyPatch(seed)
}

/** Resolves a detail URL by post id OR slug (the URL follows slug edits). */
export function getEditablePostBySlugOrId(
  value: string
): EditablePost | undefined {
  const state = getStored()
  const needle = value.trim().toLowerCase()
  const createdMatch = state.created.find(
    (p) => p.id === value || p.slug.trim().toLowerCase() === needle
  )
  if (createdMatch) return revive(createdMatch)
  const seed = findSeedPost(value)
  if (!seed) return undefined
  if (state.deleted.includes(seed.id)) return undefined
  return applyPatch(seed)
}

/** Every visible post, newest first. Server snapshot = seeds only. */
export function listEditablePosts(): EditablePost[] {
  const state = typeof window === "undefined" ? EMPTY_STATE : getStored()
  const deleted = new Set(state.deleted)
  const rows: EditablePost[] = []
  for (const post of posts) {
    if (deleted.has(post.id)) continue
    const patch = state.patches[post.id]
    rows.push(
      patch
        ? { ...post, ...revive(patch), id: post.id }
        : {
            ...post,
            tags: seedTags(post),
            content: seedContent(post),
            seo: defaultSeo(),
          }
    )
  }
  for (const createdPost of state.created) {
    if (!deleted.has(createdPost.id)) rows.push(revive(createdPost))
  }
  return rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

export function slugTaken(slug: string, exceptId?: string): boolean {
  const needle = slug.trim().toLowerCase()
  if (!needle) return false
  return listEditablePosts().some(
    (p) => p.id !== exceptId && p.slug.trim().toLowerCase() === needle
  )
}

export function allTags(): string[] {
  const set = new Set<string>()
  for (const post of listEditablePosts()) {
    for (const tag of post.tags) {
      const trimmed = tag.trim()
      if (trimmed) set.add(trimmed)
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b, "fa"))
}

export function allCategories(): string[] {
  const set = new Set<string>([...POST_CATEGORIES])
  for (const extra of getStored().categories) {
    const trimmed = extra.trim()
    if (trimmed) set.add(trimmed)
  }
  return [...set]
}

export function addCategory(name: string): boolean {
  const trimmed = name.trim()
  if (!trimmed || allCategories().includes(trimmed)) return false
  getStored().categories.push(trimmed)
  emit()
  return true
}

/** Creates a pre-DRAFT post for the given (already validated, unique) slug. */
export function createDraftPost(slug: string): EditablePost {
  const now = new Date()
  const post: EditablePost = {
    id: slug,
    slug,
    title: "",
    excerpt: "",
    cover: `https://picsum.photos/seed/velin-${slug}/1280/720`,
    authorId: users[0]!.id,
    category: POST_CATEGORIES[0]!,
    status: "draft",
    views: 0,
    comments: 0,
    readingMinutes: 1,
    createdAt: now,
    publishedAt: null,
    tags: [],
    content: [{ type: KEYS.p, children: [{ text: "" }] }] as Value,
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
  }
  getStored().created.unshift(dehydrate(post))
  emit()
  return post
}

/** Persists an edited post - patch for seeds, snapshot for local drafts. */
export function savePost(post: EditablePost) {
  const state = getStored()
  const snapshot = dehydrate(post)
  const createdIndex = state.created.findIndex((p) => p.id === post.id)
  if (createdIndex >= 0) {
    state.created[createdIndex] = snapshot
  } else {
    state.patches[post.id] = snapshot
  }
  emit()
}

/** Moves a post to the trash. */
export function deletePost(id: string) {
  const state = getStored()
  state.created = state.created.filter((p) => p.id !== id)
  delete state.patches[id]
  if (!state.deleted.includes(id)) state.deleted.push(id)
  emit()
}

// ── React bindings ───────────────────────────────────────────────────────────

// getSnapshot must stay referentially stable between store mutations, so
// results are cached per revision - recomputing fresh objects on every call
// would re-render subscribers in a loop.
const listCache: { key: string; result: EditablePost[] } = {
  key: "",
  result: [],
}
const EMPTY_LIST: EditablePost[] = []

function getCachedList(): EditablePost[] {
  const key = postStore.getSnapshot()
  if (listCache.key !== key) {
    listCache.key = key
    listCache.result = listEditablePosts()
  }
  return listCache.result
}

const postCache = new Map<
  string,
  { key: string; result: EditablePost | undefined }
>()

function getCachedPost(
  key: string,
  resolve: (key: string) => EditablePost | undefined
): EditablePost | undefined {
  const revision = postStore.getSnapshot()
  const hit = postCache.get(key)
  if (hit && hit.key === revision) return hit.result
  const result = resolve(key)
  postCache.set(key, { key: revision, result })
  // Only live ids stay cached - navigation between posts never grows this.
  if (postCache.size > 8) {
    const oldest = postCache.keys().next()
    if (!oldest.done) postCache.delete(oldest.value)
  }
  return result
}

export function useEditablePost(id: string) {
  return React.useSyncExternalStore(
    postStore.subscribe,
    () => getCachedPost(id, getEditablePost),
    () => undefined
  )
}

export function useEditablePostBySlugOrId(value: string) {
  return React.useSyncExternalStore(
    postStore.subscribe,
    () => getCachedPost(value, getEditablePostBySlugOrId),
    () => undefined
  )
}

export function useEditablePostList() {
  return React.useSyncExternalStore(
    postStore.subscribe,
    getCachedList,
    () => EMPTY_LIST
  )
}
