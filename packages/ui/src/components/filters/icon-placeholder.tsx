import {
  ArrowLeftRightIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  CopyIcon,
  CornerDownRightIcon,
  EllipsisVerticalIcon,
  FolderPlusIcon,
  GripVerticalIcon,
  LayersIcon,
  ListFilterIcon,
  ListFilterPlusIcon,
  LoaderCircleIcon,
  MinusIcon,
  PlusIcon,
  RefreshCwIcon,
  RotateCwIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  UngroupIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"

/**
 * Lucide-only stand-in for reui's multi-library IconPlaceholder (which
 * resolves one of lucide/tabler/hugeicons/phosphor/remixicon by prop). This
 * repo ships lucide exclusively, so only the `lucide` prop is honoured - the
 * rest are accepted and ignored to keep vendor call sites untouched.
 */
const LUCIDE: Record<string, LucideIcon> = {
  ArrowLeftRightIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  CopyIcon,
  CornerDownRightIcon,
  EllipsisVerticalIcon,
  FolderPlusIcon,
  GripVerticalIcon,
  LayersIcon,
  ListFilterIcon,
  ListFilterPlusIcon,
  LoaderCircleIcon,
  MinusIcon,
  PlusIcon,
  RefreshCwIcon,
  RotateCwIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  UngroupIcon,
  XIcon,
}

export function IconPlaceholder({
  lucide,
  className,
  tabler,
  hugeicons,
  phosphor,
  remixicon,
}: {
  lucide?: string
  tabler?: string
  hugeicons?: string
  phosphor?: string
  remixicon?: string
  className?: string
}) {
  void tabler
  void hugeicons
  void phosphor
  void remixicon
  const Icon = (lucide ? LUCIDE[lucide] : undefined) ?? null
  if (!Icon) return null
  return <Icon aria-hidden="true" className={className} />
}
