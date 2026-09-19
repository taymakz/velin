"use client"

import * as React from "react"

import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox"
import { CheckIcon, ChevronDownIcon, PlusIcon, XIcon } from "lucide-react"
import { Virtuoso, type VirtuosoHandle } from "react-virtuoso"
import { cva, type VariantProps } from "class-variance-authority"

import { Hitbox } from "@workspace/ui/components/hitbox"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { cn } from "@workspace/ui/lib/utils"

/**
 * ComboboxContent renders through a Portal, so it doesn't inherit `dir` from
 * a nearby wrapper (only from document.documentElement). ComboboxInputGroup
 * measures the ambient direction where it's actually rendered and pushes it
 * here so ComboboxContent can apply it explicitly to the portaled popup.
 */
const ComboboxDirContext = React.createContext<{
  dir: "ltr" | "rtl"
  setDir: (dir: "ltr" | "rtl") => void
}>({ dir: "ltr", setDir: () => {} })

/**
 * The scrollable viewport element behind ComboboxContent's ScrollArea.
 * ComboboxVirtualList reads this to drive react-virtuoso's
 * `customScrollParent`, so it needs the real DOM node, not ScrollArea's
 * Radix-style wrapper.
 */
const ComboboxViewportContext = React.createContext<HTMLDivElement | null>(null)

/**
 * Re-exported so consumers can store stable IDs while rendering and
 * filtering on full records - the derived label is what the input shows:
 * `createComboboxItems(users, { getValue: (u) => u.id, getLabel: (u) => u.name })`.
 */
const createComboboxItems = ComboboxPrimitive.createItems

interface ComboboxVirtualizerHandle {
  scrollToIndex: (index: number) => void
}

/**
 * Bridges keyboard highlight events on the (possibly distant) Combobox Root
 * down to whichever ComboboxVirtualList is currently mounted inside it, so
 * arrowing onto an item that's scrolled out of the virtualized window still
 * scrolls it into view. A ref (not state) on purpose: it's written by a
 * descendant after Root has already rendered, and reading it happens inside
 * an event callback, not during render.
 */
const ComboboxVirtualizerContext =
  React.createContext<React.RefObject<ComboboxVirtualizerHandle | null> | null>(
    null
  )

/**
 * The live input query, mirrored here by the Combobox root wrapper (Base UI
 * only exposes it through root props). ComboboxCreate reads it to show a
 * create row for the typed text.
 */
const ComboboxQueryContext = React.createContext("")

/**
 * The chips field registers its root element here so ComboboxContent can
 * anchor the popup to the FIELD instead of the inner input - the input
 * shrinks as chips fill the rows, which would otherwise resize the popup
 * on every selection. The value lives on the Combobox root wrapper (set by
 * ComboboxChips), so every part under the root - content included - sees it.
 */
const ComboboxAnchorContext = React.createContext<HTMLElement | null>(null)
const ComboboxAnchorSetterContext = React.createContext<
  ((element: HTMLElement | null) => void) | null
>(null)

/** Value of a string-or-`{ value }` item, for selection comparisons. */
function comboboxItemValue(item: unknown): unknown {
  if (typeof item === "string" || typeof item === "number") return item
  if (typeof item === "object" && item !== null && "value" in item) {
    return (item as { value: unknown }).value
  }
  return item
}

function Combobox<
  Value,
  Multiple extends boolean | undefined = false,
  Item = Value,
>({
  items,
  hideSelected = false,
  value,
  multiple,
  onInputValueChange,
  onItemHighlighted,
  ...props
}: ComboboxPrimitive.Root.Props<Value, Multiple, Item> & {
  /** Multiple mode only: picked values leave the suggestion list. Requires a
   *  controlled `value` array (it drives the filtering). */
  hideSelected?: boolean
  /** Reported when the user commits the typed query via ComboboxCreate. */
  onCreate?: (query: string) => void
}) {
  const [query, setQuery] = React.useState("")
  const [dir, setDir] = React.useState<"ltr" | "rtl">("ltr")
  const [anchorElement, setAnchorElement] = React.useState<HTMLElement | null>(
    null
  )
  const dirContextValue = React.useMemo(() => ({ dir, setDir }), [dir])
  const virtualizerHandleRef = React.useRef<ComboboxVirtualizerHandle | null>(
    null
  )

  const effectiveItems = React.useMemo(() => {
    if (!hideSelected || !multiple || !Array.isArray(value) || !items) {
      return items
    }
    const selected = value as readonly unknown[]
    return (items as readonly unknown[]).filter(
      (item) => !selected.includes(comboboxItemValue(item))
    ) as typeof items
  }, [hideSelected, multiple, value, items])

  return (
    <ComboboxDirContext.Provider value={dirContextValue}>
      <ComboboxAnchorContext.Provider value={anchorElement}>
        <ComboboxAnchorSetterContext.Provider value={setAnchorElement}>
          <ComboboxQueryContext.Provider value={query}>
            <ComboboxVirtualizerContext.Provider value={virtualizerHandleRef}>
              <ComboboxPrimitive.Root
                data-slot="combobox"
                items={effectiveItems}
                value={value}
                multiple={multiple}
                onInputValueChange={(inputValue, eventDetails) => {
                  setQuery(inputValue)
                  onInputValueChange?.(inputValue, eventDetails)
                }}
                onItemHighlighted={(itemValue, eventDetails) => {
                  onItemHighlighted?.(itemValue, eventDetails)
                  if (eventDetails.reason === "keyboard") {
                    virtualizerHandleRef.current?.scrollToIndex(
                      eventDetails.index
                    )
                  }
                }}
                {...props}
              />
            </ComboboxVirtualizerContext.Provider>
          </ComboboxQueryContext.Provider>
        </ComboboxAnchorSetterContext.Provider>
      </ComboboxAnchorContext.Provider>
    </ComboboxDirContext.Provider>
  )
}

const comboboxInputGroupVariants = cva(
  "relative flex w-full items-center gap-1.5 rounded-lg border border-border bg-muted/60 outline-none focus-within:border-input-lighter hover:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_2%)] has-[input:disabled]:pointer-events-none has-[input:disabled]:opacity-50",
  {
    variants: {
      size: {
        sm: "h-7 px-2 text-xs",
        default: "h-8 px-2.5 text-sm",
        lg: "h-11 px-3 text-base",
      },
    },
    defaultVariants: {
      size: "default",
    },
  }
)

function ComboboxInputGroup({
  className,
  size,
  ...props
}: ComboboxPrimitive.InputGroup.Props &
  VariantProps<typeof comboboxInputGroupVariants>) {
  const ref = React.useRef<HTMLDivElement>(null)
  const { setDir } = React.useContext(ComboboxDirContext)

  React.useEffect(() => {
    function update() {
      if (!ref.current) return
      setDir(getComputedStyle(ref.current).direction === "rtl" ? "rtl" : "ltr")
    }

    update()

    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["dir"],
      subtree: true,
    })

    return () => observer.disconnect()
  }, [setDir])

  return (
    <ComboboxPrimitive.InputGroup
      ref={ref}
      data-slot="combobox-input-group"
      className={cn(comboboxInputGroupVariants({ size }), className)}
      {...props}
    />
  )
}

function ComboboxInput({ className, ...props }: ComboboxPrimitive.Input.Props) {
  return (
    <ComboboxPrimitive.Input
      data-slot="combobox-input"
      /* Chrome ignores "off" for address-ish fields and still offers profile
         autofill; an unrecognized token is the only reliable shut-off. */
      autoComplete="nope"
      className={cn(
        "w-full min-w-0 truncate bg-transparent text-sm outline-none placeholder:text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

function ComboboxIcon({ className, ...props }: ComboboxPrimitive.Icon.Props) {
  return (
    <ComboboxPrimitive.Icon
      data-slot="combobox-icon"
      className={cn(
        "flex shrink-0 items-center justify-center text-muted-foreground",
        className
      )}
      {...props}
    >
      <ChevronDownIcon className="size-4" />
    </ComboboxPrimitive.Icon>
  )
}

/**
 * A clear affordance sized for the chips row: fixed footprint, so adding or
 * removing chips never resizes or shifts it. Base UI hides it while there is
 * nothing to clear.
 */
function ComboboxChipsClear({
  className,
  ...props
}: ComboboxPrimitive.Clear.Props) {
  return (
    <ComboboxPrimitive.Clear
      data-slot="combobox-chips-clear"
      className={cn(
        "absolute inset-e-7 top-1 flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-foreground/10 hover:text-foreground",
        className
      )}
      {...props}
    >
      <XIcon className="size-3.5" />
    </ComboboxPrimitive.Clear>
  )
}

/**
 * The chips-row chevron: pinned to the start edge of the LAST flex line
 * (right after the flex-1 input), so wrapping chips above it never resize
 * or displace it the way it would inside a single-wrap row.
 */
function ComboboxChipsIcon({
  className,
  ...props
}: ComboboxPrimitive.Icon.Props) {
  return (
    <ComboboxPrimitive.Icon
      data-slot="combobox-chips-icon"
      className={cn(
        "absolute inset-e-2 top-1 flex size-5 items-center justify-center text-muted-foreground",
        className
      )}
      {...props}
    >
      <ChevronDownIcon className="size-4" />
    </ComboboxPrimitive.Icon>
  )
}

function ComboboxClear({ className, ...props }: ComboboxPrimitive.Clear.Props) {
  return (
    <ComboboxPrimitive.Clear
      data-slot="combobox-clear"
      className={cn(
        "shrink-0 text-muted-foreground hover:text-foreground",
        className
      )}
      {...props}
    >
      <XIcon className="size-3.5" />
    </ComboboxPrimitive.Clear>
  )
}

function ComboboxContent({
  className,
  sideOffset = 6,
  children,
  ...props
}: ComboboxPrimitive.Positioner.Props & {
  sideOffset?: number
}) {
  const { dir } = React.useContext(ComboboxDirContext)
  const anchorElement = React.useContext(ComboboxAnchorContext)
  const [viewportElement, setViewportElement] =
    React.useState<HTMLDivElement | null>(null)
  // The chips field's width is the popup's width - measured, not derived,
  // so the popup can never inherit the inner input's shrunken width.
  const [anchorWidth, setAnchorWidth] = React.useState<number | null>(null)
  React.useEffect(() => {
    if (!anchorElement) return
    const update = () => setAnchorWidth(anchorElement.offsetWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(anchorElement)
    return () => observer.disconnect()
  }, [anchorElement])

  return (
    <ComboboxPrimitive.Portal>
      <ComboboxPrimitive.Positioner
        dir={dir}
        data-slot="combobox-positioner"
        sideOffset={sideOffset}
        anchor={anchorElement ?? undefined}
        className="z-50 outline-none"
        {...props}
      >
        <ComboboxPrimitive.Popup
          data-slot="combobox-content"
          style={anchorWidth != null ? { width: anchorWidth } : undefined}
          className={cn(
            "flex max-h-80 w-(--anchor-width) min-w-40 origin-(--transform-origin) flex-col overflow-hidden rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md duration-150 **:data-[slot=scroll-area-viewport]:pe-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
        >
          <ScrollArea
            className="min-h-0 flex-1"
            viewportRef={setViewportElement}
          >
            <ComboboxViewportContext.Provider value={viewportElement}>
              {children}
            </ComboboxViewportContext.Provider>
          </ScrollArea>
        </ComboboxPrimitive.Popup>
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  )
}

function ComboboxList({ className, ...props }: ComboboxPrimitive.List.Props) {
  return (
    <ComboboxPrimitive.List
      data-slot="combobox-list"
      className={cn("flex flex-col gap-0.5", className)}
      {...props}
    />
  )
}

function ComboboxCollection(props: ComboboxPrimitive.Collection.Props) {
  return <ComboboxPrimitive.Collection {...props} />
}

/**
 * A windowed alternative to `ComboboxList`, for lists with enough items that
 * rendering them all as DOM nodes becomes a real cost (see the "virtualize
 * lists exceeding 50 items" guideline). Opt in per-usage by swapping
 * `ComboboxList` for this component - everything else about `Combobox`
 * composition stays the same.
 *
 * Must be used with `<Combobox virtualized>` on the root so Base UI hands
 * scroll-position and typeahead bookkeeping over to the virtualizer instead
 * of assuming every item is mounted.
 *
 * Reads the currently filtered items directly from Base UI's internal
 * filtering (`Combobox.useFilteredItems`) rather than taking an `items` prop,
 * so it always windows exactly what the root would otherwise render - typing
 * a search query re-windows automatically.
 */
function ComboboxVirtualList<T>({
  estimateSize = 36,
  overscan = 8,
  className,
  children,
  ...props
}: {
  /** Estimated row height in pixels, used before an item's real height is measured on mount. @default 36 */
  estimateSize?: number
  /** Extra pixels rendered outside the visible viewport, in each direction, to reduce blank flashes while scrolling fast. @default 8 */
  overscan?: number
  children: (item: T, index: number) => React.ReactNode
} & Omit<ComboboxPrimitive.List.Props, "children">) {
  const items = ComboboxPrimitive.useFilteredItems<T>()
  const viewportElement = React.useContext(ComboboxViewportContext)
  const virtualizerHandleRef = React.useContext(ComboboxVirtualizerContext)
  const virtuosoRef = React.useRef<VirtuosoHandle>(null)

  React.useEffect(() => {
    if (!virtualizerHandleRef) return
    virtualizerHandleRef.current = {
      scrollToIndex: (index) =>
        virtuosoRef.current?.scrollIntoView({ index, behavior: "auto" }),
    }
    return () => {
      virtualizerHandleRef.current = null
    }
  }, [virtualizerHandleRef])

  return (
    <ComboboxPrimitive.List
      data-slot="combobox-list"
      className={cn("relative", className)}
      {...props}
    >
      {/* customScrollParent falls back to Virtuoso's own self-contained
          scrolling until the outer ScrollArea's viewport DOM node is
          available, instead of rendering nothing while it waits - gating
          the whole list on that ref could leave it permanently empty if
          the ref never resolved in time. `style` height is only used in
          that fallback case; Virtuoso ignores it once customScrollParent
          is set. */}
      <Virtuoso
        ref={virtuosoRef}
        customScrollParent={viewportElement ?? undefined}
        style={{ height: "20rem" }}
        totalCount={items.length}
        overscan={overscan}
        defaultItemHeight={estimateSize}
        itemContent={(index) => children(items[index] as T, index)}
      />
    </ComboboxPrimitive.List>
  )
}

/**
 * The create row (fluid-style multi-select): renders inside the content when
 * the typed query is non-empty and no filtered item matches it exactly. It
 * behaves like any item - selecting it commits the query string as a value -
 * and reports the query through `onCreate` so the consumer can turn it into a
 * real record. Hidden entirely when the query is empty or already matches.
 */
function ComboboxCreate({
  query: queryProp,
  onCreate,
  children,
  className,
  ...props
}: {
  /** Overrides the live input query (usually unnecessary). */
  query?: string
  onCreate?: (query: string) => void
  /** Row content; defaults to the query text itself. */
  children?: React.ReactNode
} & ComboboxPrimitive.Item.Props) {
  const contextQuery = React.useContext(ComboboxQueryContext)
  const query = queryProp ?? contextQuery
  const filteredItems = ComboboxPrimitive.useFilteredItems()
  const exists =
    query === "" ||
    filteredItems.some((item) => {
      if (typeof item === "string" || typeof item === "number") {
        return String(item) === query
      }
      if (typeof item === "object" && item !== null) {
        const { value, label } = item as { value?: unknown; label?: unknown }
        return [value, label].some(
          (candidate) => candidate != null && String(candidate) === query
        )
      }
      return false
    })
  if (exists) return null
  return (
    <ComboboxItem
      value={query as never}
      className={cn("text-foreground", className)}
      onClick={() => onCreate?.(query)}
      {...props}
    >
      {children ?? (
        <>
          <PlusIcon className="size-3.5" />
          ایجاد «{query}»
        </>
      )}
    </ComboboxItem>
  )
}

function ComboboxEmpty({ className, ...props }: ComboboxPrimitive.Empty.Props) {
  return (
    <ComboboxPrimitive.Empty
      data-slot="combobox-empty"
      className={cn(
        "py-6 text-center text-sm text-muted-foreground empty:m-0 empty:p-0",
        className
      )}
      {...props}
    />
  )
}

function ComboboxItem({
  className,
  children,
  ...props
}: ComboboxPrimitive.Item.Props) {
  return (
    <ComboboxPrimitive.Item
      data-slot="combobox-item"
      className={cn(
        "relative flex cursor-default items-center gap-2 rounded-md py-1.5 ps-7 pe-2 text-sm text-muted-foreground outline-none select-none data-highlighted:bg-muted data-highlighted:text-foreground data-selected:text-foreground data-disabled:pointer-events-none data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <ComboboxPrimitive.ItemIndicator className="absolute inset-s-2 inline-flex items-center justify-center">
        <CheckIcon className="size-3.5" />
      </ComboboxPrimitive.ItemIndicator>
      {children}
    </ComboboxPrimitive.Item>
  )
}

function ComboboxGroup({ className, ...props }: ComboboxPrimitive.Group.Props) {
  return (
    <ComboboxPrimitive.Group
      data-slot="combobox-group"
      className={cn("flex flex-col gap-0.5", className)}
      {...props}
    />
  )
}

function ComboboxGroupLabel({
  className,
  ...props
}: ComboboxPrimitive.GroupLabel.Props) {
  return (
    <ComboboxPrimitive.GroupLabel
      data-slot="combobox-group-label"
      className={cn(
        "px-2 py-1.5 text-xs font-medium text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

function ComboboxSeparator({
  className,
  ...props
}: ComboboxPrimitive.Separator.Props) {
  return (
    <ComboboxPrimitive.Separator
      data-slot="combobox-separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  )
}

const comboboxChipsVariants = cva(
  "relative flex w-full flex-wrap items-center gap-1 rounded-lg border border-border bg-muted/60 px-2 py-1 pe-14 outline-none focus-within:border-input-lighter hover:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_2%)]",
  {
    variants: {
      size: {
        sm: "min-h-7 text-xs",
        default: "min-h-8 text-sm",
        lg: "min-h-11 text-base",
      },
    },
    defaultVariants: {
      size: "default",
    },
  }
)

function ComboboxChips({
  className,
  size,
  ...props
}: ComboboxPrimitive.Chips.Props & VariantProps<typeof comboboxChipsVariants>) {
  const ref = React.useRef<HTMLDivElement>(null)
  const setAnchorElement = React.useContext(ComboboxAnchorSetterContext)
  const { setDir } = React.useContext(ComboboxDirContext)

  React.useEffect(() => {
    function update() {
      if (!ref.current) return
      setDir(getComputedStyle(ref.current).direction === "rtl" ? "rtl" : "ltr")
    }

    update()

    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["dir"],
      subtree: true,
    })

    return () => observer.disconnect()
  }, [setDir])

  return (
    <ComboboxPrimitive.Chips
      ref={(node) => {
        ref.current = node
        setAnchorElement?.(node)
      }}
      data-slot="combobox-chips"
      className={cn(comboboxChipsVariants({ size }), className)}
      {...props}
    />
  )
}

function ComboboxValue(props: ComboboxPrimitive.Value.Props) {
  return <ComboboxPrimitive.Value {...props} />
}

function ComboboxChip({
  className,
  children,
  ...props
}: ComboboxPrimitive.Chip.Props) {
  return (
    <ComboboxPrimitive.Chip
      data-slot="combobox-chip"
      className={cn(
        "inline-flex items-center gap-1 rounded-md bg-muted py-0.5 ps-2 pe-1 text-xs text-foreground",
        className
      )}
      {...props}
    >
      {children}
      <Hitbox size="sm" radius="sm">
        <ComboboxPrimitive.ChipRemove className="inline-flex size-4 items-center justify-center rounded-sm hover:bg-foreground/10">
          <XIcon className="size-3" />
        </ComboboxPrimitive.ChipRemove>
      </Hitbox>
    </ComboboxPrimitive.Chip>
  )
}

function ComboboxChipsInput({
  className,
  ...props
}: ComboboxPrimitive.Input.Props) {
  return (
    <ComboboxPrimitive.Input
      data-slot="combobox-chips-input"
      /* See ComboboxInput: "off" is ignored by Chrome for address fields. */
      autoComplete="nope"
      className={cn(
        "min-w-16 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Combobox,
  ComboboxCreate,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsClear,
  ComboboxChipsIcon,
  ComboboxChipsInput,
  ComboboxClear,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxIcon,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
  ComboboxSeparator,
  ComboboxValue,
  ComboboxVirtualList,
  comboboxChipsVariants,
  comboboxInputGroupVariants,
  createComboboxItems,
}
