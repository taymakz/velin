// Category tree - how the catalog is filed. A category carries a Persian
// name, an English title, a Latin kebab-case slug, an optional image and its
// place in the tree (`parentId` plus a `position` among its siblings).
//
// The tree has no depth limit: any node can hold both products and children.
// Products in the mock catalog reference a category *by name*, and the seeded
// roots below mirror `PRODUCT_CATEGORIES` exactly, so nothing had to move when
// this became a tree - the children start empty and fill up as they are used.
//
// Seeded rows are editable (stored as patches, so the seed itself stays
// intact) but never deletable; locally created subtrees are the only ones that
// can be removed.
//
// Intentionally *no* "use client" directive: the pure helpers and the seeded
// snapshot are import-safe on the server, while the hooks and mutations run in
// client components. Browser-only access is guarded by `typeof window`.

import * as React from "react"

import { createLocalStore } from "@/lib/local-store"

/** A category image, inlined as a data URL so the registry stays a single
    self-contained local record - the same shape the brand logo uses. */
export type CategoryImage = {
  dataUrl: string
  /** Original file name, shown in the upload list. */
  name: string
  /** Bytes. */
  size: number
}

export type Category = {
  id: string
  /** Persian display name, e.g. «لوازم جانبی». */
  name: string
  /** English title the slug is derived from, e.g. `Accessories`. */
  nameEn: string
  /** Latin kebab-case key, unique across the whole tree. */
  slug: string
  /** Null until an image is uploaded. */
  image: CategoryImage | null
  /** Null for a root category. */
  parentId: string | null
  /** Order among siblings, ascending. */
  position: number
  /** True when created in the admin - only these can be deleted. */
  custom: boolean
}

export type NewCategoryInput = {
  name: string
  nameEn: string
  slug: string
  image: CategoryImage | null
  parentId: string | null
}

/** The mutable part of a category row: everything an edit dialog can change. */
export type CategoryEditInput = Pick<
  Category,
  "name" | "nameEn" | "slug" | "image"
>

/** Slug shape accepted by the add form: latin kebab-case, no edge dashes. */
export const CATEGORY_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const STORAGE_KEY = "velin.categories.v1"

type StoredState = {
  created: Category[]
  /** Edits to seeded rows, keyed by id. */
  patches: Record<string, CategoryEditInput>
  /**
   * Manual order, keyed by id. Kept separate from the rows themselves so a
   * seeded category can be reordered without rewriting the seed.
   */
  order: Record<string, number>
  /**
   * Monotonic counter for locally created ids. No tombstone list is kept - a
   * delete simply drops the row (and its subtree's patches and order entries),
   * and ids are never reused.
   */
  seq: number
}

const EMPTY_STATE: StoredState = {
  created: [],
  patches: {},
  order: {},
  seq: 0,
}

/** One seed node: name, English title, slug and its children. */
type SeedNode = readonly [
  name: string,
  nameEn: string,
  slug: string,
  children?: readonly SeedNode[],
]

/**
 * Seeded tree. The roots are exactly `PRODUCT_CATEGORIES`, in the same order -
 * that list is what the product mock and the products filter match against, so
 * renaming a root here would orphan products. The children are plausible
 * sub-shelves that start with no products of their own; the counts column
 * shows that honestly and the parent rows roll the totals up.
 */
const SEED_TREE: readonly SeedNode[] = [
  [
    "لپ‌تاپ و کامپیوتر",
    "Laptops & Computers",
    "computers",
    [
      ["لپ‌تاپ", "Laptops", "laptops"],
      ["مانیتور", "Monitors", "monitors"],
      ["قطعات و سخت‌افزار", "Components", "components"],
      ["کیبورد و ماوس", "Keyboards & Mice", "peripherals"],
    ],
  ],
  [
    "موبایل و تبلت",
    "Mobile & Tablets",
    "mobile",
    [
      ["گوشی موبایل", "Smartphones", "smartphones"],
      ["تبلت", "Tablets", "tablets"],
    ],
  ],
  [
    "هدفون و صدا",
    "Audio",
    "audio",
    [
      ["هدفون", "Headphones", "headphones"],
      ["هندزفری", "Earbuds", "earbuds"],
      ["اسپیکر", "Speakers", "speakers"],
    ],
  ],
  [
    "ساعت و مچ‌بند هوشمند",
    "Wearables",
    "wearables",
    [
      ["ساعت هوشمند", "Smartwatches", "smartwatches"],
      ["مچ‌بند", "Fitness Bands", "fitness-bands"],
    ],
  ],
  [
    "لوازم جانبی",
    "Accessories",
    "accessories",
    [
      // A third level, so the tree is not just one generation deep.
      [
        "کابل و شارژر",
        "Cables & Chargers",
        "cables-chargers",
        [
          ["کابل", "Cables", "cables"],
          ["شارژر", "Chargers", "chargers"],
        ],
      ],
      ["پاوربانک", "Power Banks", "power-banks"],
      ["کیف و قاب", "Bags & Cases", "bags-cases"],
    ],
  ],
  [
    "کنسول و بازی",
    "Gaming",
    "gaming",
    [
      ["کنسول", "Consoles", "consoles"],
      ["دسته بازی", "Controllers", "controllers"],
      ["بازی", "Games", "games"],
    ],
  ],
  [
    "پوشاک",
    "Apparel",
    "apparel",
    [
      ["تی‌شرت", "T-Shirts", "t-shirts"],
      ["شلوار", "Trousers", "trousers"],
      ["کفش", "Shoes", "shoes"],
    ],
  ],
  [
    "لوازم مصرفی",
    "Consumables",
    "consumables",
    [
      ["باتری", "Batteries", "batteries"],
      ["جوهر و تونر", "Ink & Toner", "ink-toner"],
    ],
  ],
  [
    "نرم‌افزار",
    "Software",
    "software",
    [
      ["سیستم‌عامل", "Operating Systems", "operating-systems"],
      ["امنیت", "Security", "security"],
      ["اداری", "Productivity", "productivity"],
    ],
  ],
  [
    "اشتراک",
    "Subscriptions",
    "subscriptions",
    [
      ["پخش فیلم و موسیقی", "Streaming", "streaming"],
      ["اشتراک نرم‌افزار", "Software Subscriptions", "software-subscriptions"],
    ],
  ],
]

/** Flattens the seed tree into rows, numbering each sibling list in order. */
function buildSeedRows(): Category[] {
  const rows: Category[] = []
  const visit = (nodes: readonly SeedNode[], parentId: string | null) => {
    nodes.forEach((node, index) => {
      const [name, nameEn, slug, children] = node
      const id = `cat-${slug}`
      rows.push({
        id,
        name,
        nameEn,
        slug,
        image: null,
        parentId,
        position: index,
        custom: false,
      })
      if (children?.length) visit(children, id)
    })
  }
  visit(SEED_TREE, null)
  return rows
}

/** Seed rows, keyed by slug so ids survive a reorder of the list above. */
const SEED_ROWS: Category[] = buildSeedRows()

// ── persistence ──────────────────────────────────────────────────────────────

const categoryStore = createLocalStore<StoredState>({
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
      order:
        parsed.order && typeof parsed.order === "object" ? parsed.order : {},
      seq: typeof parsed.seq === "number" ? parsed.seq : 0,
    }
  },
})

function getStored(): StoredState {
  return categoryStore.read()
}

/** Persistence + notify, after in-place mutation of the state object. */
function emit() {
  categoryStore.write(categoryStore.read())
}

// ── public API ───────────────────────────────────────────────────────────────

function snapshot(): Category[] {
  const state = typeof window === "undefined" ? EMPTY_STATE : getStored()
  const seeds = SEED_ROWS.map((seed) => {
    // Assigning field by field rather than spreading the patch: a spread of a
    // possibly-missing record entry widens every property to optional.
    const patch = state.patches[seed.id]
    return {
      id: seed.id,
      name: patch?.name ?? seed.name,
      nameEn: patch?.nameEn ?? seed.nameEn,
      slug: patch?.slug ?? seed.slug,
      image: patch?.image ?? seed.image,
      parentId: seed.parentId,
      position: state.order[seed.id] ?? seed.position,
      custom: false,
    }
  })
  const created = state.created.map((category) => ({
    ...category,
    position: state.order[category.id] ?? category.position,
  }))
  return [...seeds, ...created]
}

/** Every node in the tree, seeds first. Use `buildCategoryTree` for ordering. */
export function listCategories(): Category[] {
  return snapshot()
}

/** Case-insensitive uniqueness check on the Persian or English name. */
export function categoryNameTaken(name: string, exceptId?: string): boolean {
  const needle = name.trim().toLowerCase()
  if (!needle) return false
  return snapshot().some(
    (category) =>
      category.id !== exceptId &&
      (category.name.trim().toLowerCase() === needle ||
        category.nameEn.trim().toLowerCase() === needle)
  )
}

/** Case-insensitive uniqueness check on the slug. */
export function categorySlugTaken(slug: string, exceptId?: string): boolean {
  const needle = slug.trim().toLowerCase()
  if (!needle) return false
  return snapshot().some(
    (category) =>
      category.id !== exceptId && category.slug.trim().toLowerCase() === needle
  )
}

/** Direct children of a node, in display order. */
export function categoryChildren(parentId: string | null): Category[] {
  return snapshot()
    .filter((category) => category.parentId === parentId)
    .sort((a, b) => a.position - b.position)
}

/** The node with its ancestors, root first - the path shown in the dialog. */
export function categoryPath(id: string | null): Category[] {
  const all = snapshot()
  const byId = new Map(all.map((category) => [category.id, category]))
  const path: Category[] = []
  let current = id ? byId.get(id) : undefined
  while (current) {
    path.unshift(current)
    current = current.parentId ? byId.get(current.parentId) : undefined
  }
  return path
}

/** Ids of every descendant of `id`, deepest last. */
function descendantIds(id: string): string[] {
  const all = snapshot()
  const out: string[] = []
  const walk = (parentId: string) => {
    for (const category of all) {
      if (category.parentId !== parentId) continue
      out.push(category.id)
      walk(category.id)
    }
  }
  walk(id)
  return out
}

/** How many rows a delete would take with it - the node itself plus children. */
export function categorySubtreeSize(id: string): number {
  return 1 + descendantIds(id).length
}

/** The row, without building the whole tree. */
export function findCategory(id: string): Category | undefined {
  return snapshot().find((category) => category.id === id)
}

/** Creates a locally stored category at the end of its sibling list. */
export function createCategory(input: NewCategoryInput): Category {
  const state = getStored()
  state.seq += 1
  const siblings = categoryChildren(input.parentId)
  const created: Category = {
    id: `cat-local-${state.seq}`,
    name: input.name.trim(),
    nameEn: input.nameEn.trim(),
    slug: input.slug.trim().toLowerCase(),
    image: input.image,
    parentId: input.parentId,
    position:
      siblings.length > 0
        ? Math.max(...siblings.map((sibling) => sibling.position)) + 1
        : 0,
    custom: true,
  }
  state.created.unshift(created)
  emit()
  return created
}

/** Writes an edit back: created rows are replaced, seeded rows become patches. */
export function updateCategory(id: string, input: CategoryEditInput): void {
  const state = getStored()
  const existing = snapshot().find((category) => category.id === id)
  if (!existing) return
  const next: CategoryEditInput = {
    name: input.name.trim(),
    nameEn: input.nameEn.trim(),
    slug: input.slug.trim().toLowerCase(),
    image: input.image,
  }
  const index = state.created.findIndex((category) => category.id === id)
  const created = index >= 0 ? state.created[index] : undefined
  if (created) {
    state.created[index] = { ...created, ...next }
    emit()
    return
  }
  state.patches[id] = next
  emit()
}

/**
 * Removes a created category and everything under it. Seeded rows are
 * immutable - the caller only offers delete for `custom` nodes - and the
 * return value says how many rows actually went.
 */
export function deleteCategory(id: string): number {
  const state = getStored()
  const target = snapshot().find((category) => category.id === id)
  if (!target || !target.custom) return 0
  const subtree = [id, ...descendantIds(id)]
  const removable = new Set(
    subtree.filter(
      (candidate) =>
        state.created.some((category) => category.id === candidate) ?? false
    )
  )
  if (removable.size === 0) return 0
  state.created = state.created.filter(
    (category) => !removable.has(category.id)
  )
  for (const removed of removable) {
    delete state.patches[removed]
    delete state.order[removed]
  }
  emit()
  return removable.size
}

/**
 * Swaps a category with the sibling above or below it. The children need no
 * bookkeeping: they point at the node, so a whole subtree moves as a unit.
 */
export function moveCategory(id: string, direction: "up" | "down"): boolean {
  const all = snapshot()
  const node = all.find((category) => category.id === id)
  if (!node) return false
  const siblings = all
    .filter((category) => category.parentId === node.parentId)
    .sort(
      (a, b) => a.position - b.position || a.name.localeCompare(b.name, "fa")
    )
  const index = siblings.findIndex((sibling) => sibling.id === id)
  const swapWith = direction === "up" ? index - 1 : index + 1
  const other = siblings[swapWith]
  if (!other) return false

  const state = getStored()
  // Positions may tie on the untouched rows, so write both swapped rows
  // explicitly rather than trusting their previous numbers.
  const writeOrder = (id: string, position: number) => {
    // A row that lands back on its seeded position keeps no override - moving
    // something up and then down again should leave the registry untouched.
    const seed = SEED_ROWS.find((row) => row.id === id)
    if (seed && seed.position === position) delete state.order[id]
    else state.order[id] = position
  }
  writeOrder(node.id, swapWith)
  writeOrder(other.id, index)
  emit()
  return true
}

/**
 * Moves `id` and its whole subtree so it sits before or after `targetId` -
 * the drop resolution for drag & drop reordering. The drop is refused (returns
 * `false`, nothing changes) when it would drop a node into its own subtree,
 * since that would cut the branch off from the tree.
 *
 * The moved node keeps its `parentId`: this is reordering among existing
 * siblings, not reparenting - a cross-parent move would silently change what
 * the category means.
 */
export function moveCategoryRelative(
  id: string,
  targetId: string,
  place: "before" | "after"
): boolean {
  if (id === targetId) return false
  const all = snapshot()
  const node = all.find((category) => category.id === id)
  const target = all.find((category) => category.id === targetId)
  if (!node || !target) return false
  if (node.parentId !== target.parentId) return false
  // Dropping into the moved node's own subtree would orphan the branch.
  if (descendantIds(id).includes(targetId)) return false

  const siblings = all
    .filter((category) => category.parentId === node.parentId)
    .sort(
      (a, b) => a.position - b.position || a.name.localeCompare(b.name, "fa")
    )
  const from = siblings.findIndex((sibling) => sibling.id === id)
  const to = siblings.findIndex((sibling) => sibling.id === targetId)
  if (from < 0 || to < 0) return false

  const order = siblings.map((sibling) => sibling.id)
  order.splice(from, 1)
  const insertAt = order.indexOf(targetId) + (place === "after" ? 1 : 0)
  order.splice(insertAt, 0, id)

  const state = getStored()
  order.forEach((rowId, position) => {
    // A row that lands back on its seeded position keeps no override -
    // dragging straight back should leave the registry untouched.
    const seed = SEED_ROWS.find((row) => row.id === rowId)
    if (seed && seed.position === position) delete state.order[rowId]
    else state.order[rowId] = position
  })
  emit()
  return true
}

// ── tree ─────────────────────────────────────────────────────────────────────

export type CategoryNode = {
  category: Category
  /** 0 for a root. */
  depth: number
  children: CategoryNode[]
  /** Index among siblings, in display order. */
  index: number
  /** How many siblings this node has, itself included. */
  siblingCount: number
}

/**
 * Orders the flat rows into a tree. Depth is unbounded, so the caller gets a
 * structure it can walk recursively instead of a pre-flattened list.
 */
export function buildCategoryTree(categories: Category[]): CategoryNode[] {
  const byParent = new Map<string | null, Category[]>()
  for (const category of categories) {
    const list = byParent.get(category.parentId)
    if (list) list.push(category)
    else byParent.set(category.parentId, [category])
  }

  const walk = (parentId: string | null, depth: number): CategoryNode[] => {
    const siblings = (byParent.get(parentId) ?? [])
      .slice()
      .sort(
        (a, b) => a.position - b.position || a.name.localeCompare(b.name, "fa")
      )
    return siblings.map((category, index) => ({
      category,
      depth,
      index,
      siblingCount: siblings.length,
      children: walk(category.id, depth + 1),
    }))
  }

  return walk(null, 0)
}

// ── React bindings ───────────────────────────────────────────────────────────

const listCache: { key: string; result: Category[] } = { key: "", result: [] }

function getCachedList(): Category[] {
  const key = categoryStore.getSnapshot()
  if (listCache.key !== key) {
    listCache.key = key
    listCache.result = snapshot()
  }
  return listCache.result
}

export function useCategoryRegistry(): Category[] {
  return React.useSyncExternalStore(
    categoryStore.subscribe,
    getCachedList,
    () => SEED_ROWS
  )
}
