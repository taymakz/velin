"use client"

import * as React from "react"
import {
  ArrowDown as ArrowDownIcon,
  ArrowUp as ArrowUpIcon,
  Image as ImageIcon,
  MoreHorizontal as MoreHorizontalIcon,
  Pencil as PencilIcon,
  Plus as PlusIcon,
  SearchX as SearchXIcon,
  Trash2 as TrashIcon,
} from "lucide-react"
import {
  AnimatePresence,
  domMax,
  LazyMotion,
  m as motion,
  useReducedMotion,
} from "motion/react"
import { AngleDown, SearchNormal } from "reicon-react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { DeleteConfirmDialog } from "@workspace/ui/components/delete-confirm-dialog"
import {
  ResponsiveMenu,
  ResponsiveMenuContent,
  ResponsiveMenuItem,
  ResponsiveMenuSeparator,
  ResponsiveMenuTrigger,
} from "@workspace/ui/components/responsive-menu"
import {
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
} from "@workspace/ui/components/table"
import { toastManager } from "@workspace/ui/components/toast"
import { toEnDigits, toFaNumber } from "@workspace/ui/lib/format"
import { cn } from "@workspace/ui/lib/utils"

import { useEditableProductList } from "../../_data/product-store"
import { RegistryTableHeader } from "../../_components/registry-table-header"
import {
  buildCategoryTree,
  categorySubtreeSize,
  deleteCategory,
  moveCategory,
  moveCategoryRelative,
  useCategoryRegistry,
  type Category,
  type CategoryNode,
} from "../../_data/category-store"
import {
  CategoryFormDialog,
  CreateCategoryButton,
} from "../../_components/category-form-dialog"

/** Indentation step per tree level, in pixels. */
const INDENT = 20

// ── tree maths ───────────────────────────────────────────────────────────────

type CategoryStats = {
  /** Products filed directly on this node. */
  own: number
  /** `own` plus every descendant's. */
  total: number
  /** Direct children. */
  childCount: number
}

/**
 * Counts every node once, deepest first, so a parent's total can roll up what
 * its whole branch holds. Runs over the full tree, not just the visible rows -
 * a collapsed branch still reports its numbers.
 */
function collectStats(
  nodes: CategoryNode[],
  countOf: (name: string) => number,
  out = new Map<string, CategoryStats>()
): Map<string, CategoryStats> {
  for (const node of nodes) {
    const own = countOf(node.category.name)
    const stats: CategoryStats = {
      own,
      total: own,
      childCount: node.children.length,
    }
    out.set(node.category.id, stats)
    collectStats(node.children, countOf, out)
    stats.total += node.children.reduce(
      (sum, child) => sum + (out.get(child.category.id)?.total ?? 0),
      0
    )
  }
  return out
}

/** Folds case, ZWNJ and Arabic letter variants, as the other searches do. */
function fold(value: string): string {
  return toEnDigits(value.toLowerCase())
    .replace(/[\u200c\u200e\u200f]/g, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[آأإ]/g, "ا")
    .trim()
}

function matchesNode(node: CategoryNode, needle: string): boolean {
  const haystack = fold(
    `${node.category.name} ${node.category.nameEn} ${node.category.slug}`
  )
  return needle.split(/\s+/).every((token) => haystack.includes(token))
}

/**
 * Marks every node that matches and every ancestor on the way to it, so a hit
 * deep in the tree is still shown with the path that leads to it.
 * Returns whether anything in this subtree was kept.
 */
function markMatches(
  nodes: CategoryNode[],
  needle: string,
  keep: Set<string>
): boolean {
  let kept = false
  for (const node of nodes) {
    const childKept = markMatches(node.children, needle, keep)
    if (matchesNode(node, needle) || childKept) {
      keep.add(node.category.id)
      kept = true
    }
  }
  return kept
}

type CategoryRow = CategoryStats & {
  category: Category
  depth: number
  hasChildren: boolean
  /** Edges come from the real sibling list, so they stay honest while searching. */
  canMoveUp: boolean
  canMoveDown: boolean
}

/** Depth-first walk that honours `collapsed` and the search filter. */
function flattenVisible(
  nodes: CategoryNode[],
  stats: Map<string, CategoryStats>,
  options: {
    collapsed: Set<string>
    searching: boolean
    keep: Set<string> | null
  },
  depth = 0,
  out: CategoryRow[] = []
): CategoryRow[] {
  const { collapsed, searching, keep } = options
  for (const node of nodes) {
    if (keep && !keep.has(node.category.id)) continue
    const counted = stats.get(node.category.id) ?? {
      own: 0,
      total: 0,
      childCount: node.children.length,
    }
    out.push({
      category: node.category,
      depth,
      ...counted,
      hasChildren: node.children.length > 0,
      canMoveUp: node.index > 0,
      canMoveDown: node.index < node.siblingCount - 1,
    })
    // A search opens every branch that survived the filter: hiding a match
    // behind a collapsed parent would make the result list lie.
    const open = searching || !collapsed.has(node.category.id)
    if (open && node.children.length > 0) {
      flattenVisible(node.children, stats, options, depth + 1, out)
    }
  }
  return out
}

/** Every node id that has children - the set «بستن همه» collapses. */
function branchIds(
  nodes: CategoryNode[],
  out = new Set<string>()
): Set<string> {
  for (const node of nodes) {
    if (node.children.length > 0) out.add(node.category.id)
    branchIds(node.children, out)
  }
  return out
}

// ── drag & drop ──────────────────────────────────────────────────────────────

/** Where the dragged row would land, relative to the hovered row. */
type DropTarget = { id: string; place: "before" | "after" }

// ── row actions ──────────────────────────────────────────────────────────────

function CategoryRowActions({
  row,
  onAddChild,
  onEdit,
}: {
  row: CategoryRow
  onAddChild: () => void
  onEdit: () => void
}) {
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const subtreeSize = confirmOpen ? categorySubtreeSize(row.category.id) : 1

  return (
    <>
      <div className="flex items-center justify-end gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`انتقال «${row.category.name}» به بالا`}
          title="انتقال به بالا"
          disabled={!row.canMoveUp}
          onClick={() => moveCategory(row.category.id, "up")}
        >
          <ArrowUpIcon className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`انتقال «${row.category.name}» به پایین`}
          title="انتقال به پایین"
          disabled={!row.canMoveDown}
          onClick={() => moveCategory(row.category.id, "down")}
        >
          <ArrowDownIcon className="size-4" />
        </Button>

        <ResponsiveMenu>
          <ResponsiveMenuTrigger
            render={<Button variant="ghost" size="icon-sm" />}
          >
            <span className="sr-only">اقدام‌های دسته</span>
            <MoreHorizontalIcon className="size-4" />
          </ResponsiveMenuTrigger>
          <ResponsiveMenuContent align="end">
            <ResponsiveMenuItem onClick={onAddChild}>
              <PlusIcon size={16} />
              افزودن زیردسته
            </ResponsiveMenuItem>
            <ResponsiveMenuItem onClick={onEdit}>
              <PencilIcon size={16} />
              ویرایش
            </ResponsiveMenuItem>
            <ResponsiveMenuSeparator />
            <ResponsiveMenuItem
              variant="destructive"
              disabled={!row.category.custom}
              onClick={() => setConfirmOpen(true)}
            >
              <TrashIcon size={16} />
              حذف
            </ResponsiveMenuItem>
          </ResponsiveMenuContent>
        </ResponsiveMenu>
      </div>

      <DeleteConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`حذف «${row.category.name}»؟`}
        description={
          subtreeSize > 1
            ? `این دسته و ${toFaNumber(subtreeSize - 1)} زیردسته‌اش حذف می‌شوند. دسته‌های پیش‌فرض دست‌نخورده می‌مانند.`
            : "این دسته از درخت حذف می‌شود؛ دسته‌های پیش‌فرض دست‌نخورده می‌مانند."
        }
        confirmLabel="حذف دسته"
        onConfirm={() => {
          const removed = deleteCategory(row.category.id)
          if (removed === 0) return
          toastManager.add({
            title: `دسته «${row.category.name}» حذف شد`,
            description:
              removed > 1
                ? `${toFaNumber(removed - 1)} زیردسته هم حذف شد.`
                : undefined,
            type: "success",
          })
        }}
      />
    </>
  )
}

// ── table ────────────────────────────────────────────────────────────────────

const EXIT_TRANSITION = { duration: 0.12, ease: "easeOut" } as const
/** Row slides below an opening/closing branch, and rows glide when a drag
    reorder reflows the list - one transition covers both. */
const ROW_TRANSITION = { duration: 0.2, ease: [0.23, 1, 0.32, 1] } as const

/**
 * The catalog tree as a table: one row per visible node, indented by depth
 * with a chevron on branches that have children. Counts roll up, so a parent
 * reports what its whole branch holds even while collapsed.
 *
 * Expanding and collapsing runs through `AnimatePresence` (rows fade and
 * slide) with `layout` on every row, so the rows below a branch glide into
 * place instead of snapping. Drag & drop reorders within a sibling list:
 * HTML5 drag on the row, an inset drop line marking where the row will land,
 * and the same sibling-only rule the arrow buttons follow.
 */
/**
 * Row drag & drop for the tree. Reordering is sibling-only, exactly like the
 * arrow buttons: a drop is offered only when the hovered row has the same
 * parent as the dragged one, which also rules out dropping a branch into
 * itself for free.
 */
function useRowDrag({
  rows,
  searching,
}: {
  rows: CategoryRow[]
  searching: boolean
}) {
  /** The row being dragged, and where it would land. */
  const [dragId, setDragId] = React.useState<string | null>(null)
  const [dropTarget, setDropTarget] = React.useState<DropTarget | null>(null)

  const draggedRow = React.useMemo(
    () =>
      dragId ? (rows.find((row) => row.category.id === dragId) ?? null) : null,
    [dragId, rows]
  )

  const endDrag = React.useCallback(() => {
    setDragId(null)
    setDropTarget(null)
  }, [])

  /** Begins an HTML5 drag of a row. Attached natively (see the effect below). */
  const beginDrag = React.useCallback(
    (row: CategoryRow, event: DragEvent) => {
      if (searching) {
        event.preventDefault()
        return
      }
      // Buttons and menus stay click-only: a drag starting on one is a
      // misclick, not a reorder.
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("button, a, [role=menu], [role=menuitem]")
      ) {
        event.preventDefault()
        return
      }
      if (!event.dataTransfer) return
      event.dataTransfer.effectAllowed = "move"
      // Firefox requires something on the dataTransfer to start a drag.
      event.dataTransfer.setData("text/plain", row.category.id)
      setDragId(row.category.id)
    },
    [searching]
  )

  /** Drops the hover highlight once the pointer leaves the row entirely. */
  const clearDropTarget = React.useCallback((id: string) => {
    setDropTarget((prev) => (prev?.id === id ? null : prev))
  }, [])

  const handleDragOver = (row: CategoryRow, event: React.DragEvent) => {
    if (!draggedRow || row.category.id === dragId) return
    if (row.category.parentId !== draggedRow.category.parentId) {
      event.dataTransfer.dropEffect = "none"
      setDropTarget((prev) => (prev ? null : prev))
      return
    }
    event.preventDefault()
    event.dataTransfer.dropEffect = "move"
    const rect = event.currentTarget.getBoundingClientRect()
    const place =
      event.clientY < rect.top + rect.height / 2 ? "before" : "after"
    setDropTarget((prev) =>
      prev?.id === row.category.id && prev.place === place
        ? prev
        : { id: row.category.id, place }
    )
  }

  const handleDrop = (row: CategoryRow, event: React.DragEvent) => {
    event.preventDefault()
    if (
      draggedRow &&
      dropTarget?.id === row.category.id &&
      row.category.parentId === draggedRow.category.parentId
    ) {
      moveCategoryRelative(dragId!, dropTarget.id, dropTarget.place)
    }
    endDrag()
  }

  return {
    dragId,
    dropTarget,
    beginDrag,
    endDrag,
    clearDropTarget,
    handleDragOver,
    handleDrop,
  }
}

/** Search box, result count and the expand/collapse-all pair. */
function CategoriesToolbar({
  search,
  onSearchChange,
  resultCount,
  collapsedCount,
  branchCount,
  onExpandAll,
  onCollapseAll,
}: {
  search: string
  onSearchChange: (next: string) => void
  /** Rows left after the filter - only shown while searching. */
  resultCount: number
  collapsedCount: number
  branchCount: number
  onExpandAll: () => void
  onCollapseAll: () => void
}) {
  const searching = search !== ""

  return (
    <div className="flex flex-wrap items-center gap-2">
      <InputGroup size="sm" className="min-w-0 flex-1 sm:max-w-xs">
        <InputGroupInput
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="جست‌وجو در نام و اسلاگ…"
          aria-label="جست‌وجو در دسته‌بندی‌ها"
        />
        <InputGroupAddon align="inline-start">
          <SearchNormal size={14} />
        </InputGroupAddon>
      </InputGroup>
      {searching && (
        <span className="text-xs text-muted-foreground">
          {toFaNumber(resultCount)} نتیجه
        </span>
      )}
      <div className="ms-auto flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={collapsedCount === 0}
          onClick={onExpandAll}
        >
          باز کردن همه
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={collapsedCount >= branchCount}
          onClick={onCollapseAll}
        >
          بستن همه
        </Button>
      </div>
    </div>
  )
}

/** The body row shown when the tree is empty, or when the filter matches nothing. */
function CategoriesEmptyState({
  hasCategories,
  onClearSearch,
}: {
  hasCategories: boolean
  onClearSearch: () => void
}) {
  return (
    <TableEmpty colSpan={4}>
      {hasCategories ? (
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchXIcon size={16} />
          </EmptyMedia>
          <EmptyTitle>دسته‌ای با این جست‌وجو پیدا نشد.</EmptyTitle>
          <EmptyDescription>
            نام فارسی، نام انگلیسی یا اسلاگ را متفاوت بنویسید.
          </EmptyDescription>
        </EmptyHeader>
      ) : (
        <>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon size={16} />
            </EmptyMedia>
            <EmptyTitle>دسته‌ای وجود ندارد.</EmptyTitle>
            <EmptyDescription>
              با دکمه‌ی «دسته جدید» اولین دسته را بسازید.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <CreateCategoryButton />
          </EmptyContent>
        </>
      )}
      {hasCategories && (
        <EmptyContent>
          <Button variant="outline" size="sm" onClick={onClearSearch}>
            پاک کردن جست‌وجو
          </Button>
        </EmptyContent>
      )}
    </TableEmpty>
  )
}

/**
 * One row of the tree: the indented name cell with its expander, the rolled-up
 * product counts and the row actions.
 *
 * The HTML5 drag lifecycle is attached natively here, on the row that owns the
 * element: `motion` consumes `onDragStart`/`onDragEnd` for its own gesture
 * system and strips them from the rendered element, so they cannot be passed as
 * props. The row still renders `draggable`, and dragover/leave/drop stay
 * declarative - motion does not claim those.
 */
function CategoryTableRow({
  row,
  isOpen,
  isDragged,
  dropPlace,
  searching,
  reduceMotion,
  onToggle,
  onBeginDrag,
  onEndDrag,
  onDragOver,
  onDragLeaveRow,
  onDrop,
  onAddChild,
  onEdit,
}: {
  row: CategoryRow
  /** False only for a collapsed branch - searching forces every branch open. */
  isOpen: boolean
  isDragged: boolean
  /** Which edge a drop would land on, when this row is the drop target. */
  dropPlace: DropTarget["place"] | null
  searching: boolean
  reduceMotion: boolean
  onToggle: (id: string) => void
  onBeginDrag: (row: CategoryRow, event: DragEvent) => void
  onEndDrag: () => void
  onDragOver: (row: CategoryRow, event: React.DragEvent) => void
  onDragLeaveRow: (id: string) => void
  onDrop: (row: CategoryRow, event: React.DragEvent) => void
  onAddChild: (parentId: string) => void
  onEdit: (category: Category) => void
}) {
  const id = row.category.id
  const childProducts = row.total - row.own
  const elementRef = React.useRef<HTMLTableRowElement | null>(null)

  // Effect events keep the listeners bound once per row: the dragstart
  // listener is what *sets* `dragId`, so gating it on that state would
  // deadlock, and re-binding on every drag would drop the gesture mid-flight.
  const beginDrag = React.useEffectEvent((event: DragEvent) =>
    onBeginDrag(row, event)
  )
  const endDrag = React.useEffectEvent(() => onEndDrag())

  React.useEffect(() => {
    const element = elementRef.current
    if (!element) return
    const onStart = (event: DragEvent) => beginDrag(event)
    const onEnd = () => endDrag()
    element.addEventListener("dragstart", onStart)
    element.addEventListener("dragend", onEnd)
    return () => {
      element.removeEventListener("dragstart", onStart)
      element.removeEventListener("dragend", onEnd)
    }
  }, [])

  return (
    <motion.tr
      ref={elementRef}
      layout={!reduceMotion}
      initial={reduceMotion ? false : { opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={
        reduceMotion ? undefined : { opacity: 0, transition: EXIT_TRANSITION }
      }
      transition={ROW_TRANSITION}
      data-slot="table-row"
      data-dragging={isDragged ? "" : undefined}
      className={cn(
        // The stock row styles, restated for motion.tr: card cells carry their
        // own background, and the hover tint lives on the cells like the card
        // variant's css does.
        "[&:hover>td]:bg-[color-mix(in_srgb,var(--card),var(--color-black)_2%)] dark:[&:hover>td]:bg-[color-mix(in_srgb,var(--card),var(--color-white)_2%)] [&:not(:last-child)>td]:after:absolute [&:not(:last-child)>td]:after:inset-x-0 [&:not(:last-child)>td]:after:bottom-0 [&:not(:last-child)>td]:after:h-px [&:not(:last-child)>td]:after:bg-border/33 [&:not(:last-child)>td]:after:content-[''] [&>td]:relative [&>td]:bg-card",
        "cursor-grab data-dragging:cursor-grabbing data-dragging:opacity-40",
        // The drop line: an inset shadow across every cell of the target row,
        // on the edge the row would land on.
        dropPlace === "before" &&
          "[&>td]:shadow-[inset_0_2px_0_0_var(--primary)]",
        dropPlace === "after" &&
          "[&>td]:shadow-[inset_0_-2px_0_0_var(--primary)]"
      )}
      draggable={!searching}
      onDragOver={(event) => onDragOver(row, event)}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
          return
        }
        onDragLeaveRow(id)
      }}
      onDrop={(event) => onDrop(row, event)}
    >
      <TableCell>
        {/* One dashed guide per ANCESTOR level (the row's own rung is the
            elbow below), spanning the full cell so consecutive rows draw a
            continuous rail down each level of the tree. */}
        {Array.from({ length: row.depth }).map((_, level) => (
          <span
            key={level}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-px border-s border-dashed border-border/70"
            style={{ insetInlineStart: (level + 1) * INDENT + 14 }}
          />
        ))}
        <div
          className="flex items-start gap-2"
          style={{ paddingInlineStart: row.depth * INDENT }}
        >
          {row.hasChildren ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              // 14px of real in-flow space between the ancestor rails (which
              // sit at (level+1)*INDENT+14) and the toggle: keeps the button
              // off the lines without painting over the image gap.
              className="ms-3.5 shrink-0"
              aria-expanded={isOpen}
              aria-label={
                isOpen
                  ? `بستن زیردسته‌های «${row.category.name}»`
                  : `باز کردن زیردسته‌های «${row.category.name}»`
              }
              // While searching every branch is forced open, so the chevron
              // would be a lie - disable it instead.
              disabled={searching}
              onClick={() => onToggle(id)}
            >
              <AngleDown
                size={16}
                className={cn("transition-transform", !isOpen && "-rotate-90")}
              />
            </Button>
          ) : (
            // Keeps leaf names aligned with their parent rows.
            <span aria-hidden="true" className="ms-3.5 size-7 shrink-0" />
          )}
          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
            {row.category.image ? (
              // An uploaded data URL skips the optimizer the same way local
              // previews do.
              <img
                src={row.category.image.dataUrl}
                alt=""
                className="size-4 object-contain"
              />
            ) : (
              <ImageIcon size={12} className="text-muted-foreground/60" />
            )}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="flex items-center gap-1.5">
              <span className="text-sm font-medium">{row.category.name}</span>
              {row.category.custom && <Badge variant="outline">جدید</Badge>}
            </span>
            <span
              dir="ltr"
              className="truncate text-right text-xs text-muted-foreground"
            >
              {row.category.nameEn}
              <span className="mx-1 opacity-50">·</span>
              <span className="font-mono">{row.category.slug}</span>
            </span>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <span className="flex flex-col gap-0.5">
          <span
            className={cn(
              "text-sm tabular-nums",
              row.total === 0 && "text-muted-foreground"
            )}
          >
            {toFaNumber(row.total)}
          </span>
          {childProducts > 0 && (
            <span className="text-xs text-muted-foreground">
              {toFaNumber(childProducts)} در زیردسته‌ها
            </span>
          )}
        </span>
      </TableCell>
      <TableCell>
        {row.childCount > 0 ? (
          <span className="text-sm tabular-nums">
            {toFaNumber(row.childCount)}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">-</span>
        )}
      </TableCell>
      <TableCell>
        <CategoryRowActions
          row={row}
          onAddChild={() => onAddChild(id)}
          onEdit={() => onEdit(row.category)}
        />
      </TableCell>
    </motion.tr>
  )
}

export function CategoriesTable() {
  const categories = useCategoryRegistry()
  const products = useEditableProductList()
  const reduceMotion = useReducedMotion() ?? false

  /** Ids whose children are hidden. Tracking *collapsed* means everything -
      including a node created a moment ago - starts open. */
  const [collapsed, setCollapsed] = React.useState<Set<string>>(new Set())
  const [search, setSearch] = React.useState("")
  const [createUnder, setCreateUnder] = React.useState<string | null>(null)
  const [createOpen, setCreateOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Category | null>(null)

  const tree = React.useMemo(() => buildCategoryTree(categories), [categories])
  /** Every node with children - what «بستن همه» collapses. */
  const branches = React.useMemo(() => branchIds(tree), [tree])

  const countByName = React.useMemo(() => {
    const map = new Map<string, number>()
    for (const product of products) {
      map.set(product.category, (map.get(product.category) ?? 0) + 1)
    }
    return map
  }, [products])

  const stats = React.useMemo(
    () => collectStats(tree, (name) => countByName.get(name) ?? 0),
    [tree, countByName]
  )

  const needle = fold(search)
  const searching = needle !== ""
  const keep = React.useMemo(() => {
    if (!searching) return null
    const keepSet = new Set<string>()
    markMatches(tree, needle, keepSet)
    return keepSet
  }, [tree, needle, searching])

  const rows = React.useMemo(
    () => flattenVisible(tree, stats, { collapsed, searching, keep }),
    [tree, stats, collapsed, searching, keep]
  )

  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const openAddChild = (parentId: string) => {
    setCreateUnder(parentId)
    setCreateOpen(true)
  }

  // ── drag & drop ────────────────────────────────────────────────────────────
  const {
    dragId,
    dropTarget,
    beginDrag,
    endDrag,
    clearDropTarget,
    handleDragOver,
    handleDrop,
  } = useRowDrag({ rows, searching })

  const hasCategories = categories.length > 0

  return (
    <LazyMotion features={domMax} strict>
      <div className="flex min-w-0 flex-col gap-4">
        <CategoriesToolbar
          search={search}
          onSearchChange={setSearch}
          resultCount={rows.length}
          collapsedCount={collapsed.size}
          branchCount={branches.size}
          onExpandAll={() => setCollapsed(new Set())}
          onCollapseAll={() => setCollapsed(branches)}
        />

        <Table variant="card">
          <RegistryTableHeader
            columns={["دسته‌بندی", "محصولات", "زیردسته‌ها"]}
          />
          <TableBody className="relative">
            {!hasCategories || rows.length === 0 ? (
              <CategoriesEmptyState
                hasCategories={hasCategories}
                onClearSearch={() => setSearch("")}
              />
            ) : null}
            {/* Kept mounted unconditionally: an `AnimatePresence` that is
                removed together with its rows can never play their exit
                animation when the filter empties the list. */}
            <AnimatePresence initial={false}>
              {rows.map((row) => (
                <CategoryTableRow
                  key={row.category.id}
                  row={row}
                  isOpen={searching || !collapsed.has(row.category.id)}
                  isDragged={dragId === row.category.id}
                  dropPlace={
                    dropTarget?.id === row.category.id ? dropTarget.place : null
                  }
                  searching={searching}
                  reduceMotion={reduceMotion}
                  onToggle={toggle}
                  onBeginDrag={beginDrag}
                  onEndDrag={endDrag}
                  onDragOver={handleDragOver}
                  onDragLeaveRow={clearDropTarget}
                  onDrop={handleDrop}
                  onAddChild={openAddChild}
                  onEdit={setEditing}
                />
              ))}
            </AnimatePresence>
          </TableBody>
        </Table>

        {/* Creating a child is anchored to the row it was started from. */}
        <CategoryFormDialog
          open={createOpen}
          onOpenChange={(next) => {
            setCreateOpen(next)
            if (!next) setCreateUnder(null)
          }}
          parentId={createUnder}
        />

        <CategoryFormDialog
          open={editing !== null}
          onOpenChange={(next) => {
            if (!next) setEditing(null)
          }}
          initial={editing ?? undefined}
        />
      </div>
    </LazyMotion>
  )
}
