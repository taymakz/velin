"use client"

// Crash-safe editing drafts: while the editor holds unsaved changes they are
// mirrored (debounced) into localStorage under a separate key from the real
// store, so a reload / dead battery never loses work. Records are keyed by
// POST ID (stable for the post's lifetime) - never by slug, which is editable.
// A record is cleared on every real save and when its recovery is dismissed.

import type { Value } from "platejs"

import { valueToText, type EditablePost, type PostSeo } from "./post-store"

export type AutosaveData = {
  title: string
  excerpt: string
  cover: string
  category: string
  tags: string[]
  content: Value
  seo: PostSeo
}

export type AutosaveRecord = {
  at: string
  data: AutosaveData
}

const STORAGE_KEY = "velin.blog.autosave.v1"

function loadAll(): Record<string, AutosaveRecord> {
  if (typeof window === "undefined") return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, AutosaveRecord>
    return parsed && typeof parsed === "object" ? parsed : {}
  } catch {
    return {}
  }
}

function writeAll(state: Record<string, AutosaveRecord>) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Quota exceeded - the in-memory edit session is unaffected; the next
    // successful save clears the slot anyway.
  }
}

function isValidRecord(record: unknown): record is AutosaveRecord {
  if (typeof record !== "object" || record === null) return false
  const candidate = record as Record<string, unknown>
  return (
    typeof candidate.at === "string" &&
    typeof candidate.data === "object" &&
    candidate.data !== null
  )
}

export function writeAutosave(postId: string, data: AutosaveData) {
  const all = loadAll()
  all[postId] = { at: new Date().toISOString(), data }
  writeAll(all)
}

export function readAutosave(
  postId: string
): { at: Date; data: AutosaveData } | null {
  const record = loadAll()[postId]
  if (!isValidRecord(record)) return null
  const at = new Date(record.at)
  if (Number.isNaN(at.getTime())) return null
  return { at, data: record.data }
}

export function clearAutosave(postId: string) {
  const all = loadAll()
  if (all[postId]) {
    delete all[postId]
    writeAll(all)
  }
}

type SavedFields = Pick<
  EditablePost,
  "title" | "excerpt" | "cover" | "category" | "tags" | "content" | "seo"
>

/** True when the snapshot holds nothing beyond what is already saved. */
export function autosaveMatchesPost(
  data: AutosaveData,
  post: SavedFields
): boolean {
  return (
    data.title === post.title &&
    data.excerpt === post.excerpt &&
    data.cover === post.cover &&
    data.category === post.category &&
    JSON.stringify(data.tags) === JSON.stringify(post.tags) &&
    JSON.stringify(data.seo) === JSON.stringify(post.seo) &&
    valueToText(data.content) === valueToText(post.content)
  )
}
