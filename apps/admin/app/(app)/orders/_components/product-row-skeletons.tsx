import { Skeleton } from "@workspace/ui/components/skeleton"

/** Loading rows for product hover panels - shared by the orders table and
    the user order rows so the skeleton markup lives in one place. */
export function ProductRowSkeletons({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        // Skeleton rows carry no id and the static count never reorders.
        <div
          key={`skeleton-${i}`}
          className="flex items-center gap-2.5 border-b px-3 py-2 last:border-b-0"
        >
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-4 w-16 shrink-0" />
        </div>
      ))}
    </>
  )
}
