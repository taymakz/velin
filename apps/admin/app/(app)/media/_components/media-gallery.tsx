"use client"

import * as React from "react"
import { LazyMotion, domAnimation } from "motion/react"
import { useQueryStates } from "nuqs"

import { Filters } from "@workspace/ui/components/filters/filters"
import type { FilterQuery } from "@workspace/ui/components/filters/filters-types"
import {
  createFilterQuery,
  flattenFilterRules,
} from "@workspace/ui/components/filters/filters-query"
import {
  FA_FILTER_LABELS,
  FA_FILTER_OPERATOR_LABELS,
} from "@workspace/ui/components/filters/filters-fa"
import { useInfiniteQuery } from "@tanstack/react-query"

import { queryStaleTimes } from "@/lib/query-config"
import { mediaService } from "@/services/media.service"

import { type MediaItem } from "../_data/media"
import {
  MEDIA_FILTER_FIELDS,
  SINGLE_RULE_FIELDS,
  mediaFiltersConfig,
  paramsKey,
  paramsToQuery,
  queryToParams,
  type MediaListParams,
} from "./media-filters"
import { MediaDetailDialog } from "./media-detail-dialog"
import { MediaGrid } from "./media-grid"
import { MediaLightbox } from "./media-lightbox"
import { useThumbWarmup } from "./use-thumb-warmup"

/** The library streams in 60-item pages (server-filtered) through an infinite
    query. Like the two log tables this deliberately does NOT suspend: filter
    params are nuqs-driven and their shallow updates render outside React
    transitions, so a suspense swap here would splash the whole page on every
    filter click. First load and filter changes show the skeleton masonry;
    infinite-scroll fetches append tail skeletons. */
const MEDIA_PAGE_SIZE = 60

export function MediaGallery() {
  const [selected, setSelected] = React.useState<MediaItem | null>(null)
  const [lightbox, setLightbox] = React.useState<MediaItem | null>(null)

  // ── Filters ↔ URL (same wiring as the users table) ───────────────────────
  const [filters, setFilters] = useQueryStates(mediaFiltersConfig)
  const [query, setQuery] = React.useState<FilterQuery>(() =>
    paramsToQuery({
      q: filters.q,
      qneg: filters.qneg ?? false,
      type: filters.type,
      smin: filters.smin,
      smax: filters.smax,
    })
  )
  const handleQueryChange = React.useCallback(
    (next: FilterQuery) => {
      setQuery(next)
      setFilters(queryToParams(next))
    },
    [setFilters]
  )
  const handleBeforeQueryChange = React.useCallback((next: FilterQuery) => {
    const seen = new Set<string>()
    for (const rule of flattenFilterRules(next)) {
      const field = rule.path[0] ?? ""
      if (SINGLE_RULE_FIELDS.includes(field) && seen.has(field)) {
        return false
      }
      seen.add(field)
    }
    return true
  }, [])
  const currentParams = React.useMemo<MediaListParams>(
    () => ({
      q: filters.q,
      qneg: filters.qneg ?? false,
      type: filters.type,
      smin: filters.smin,
      smax: filters.smax,
    }),
    [filters.q, filters.qneg, filters.type, filters.smin, filters.smax]
  )
  const queryKey = paramsKey(queryToParams(query))
  const currentParamsKey = paramsKey(currentParams)
  React.useEffect(() => {
    // URL moved without the bar (back/forward) - rebuild the bar from
    // params. Done in an effect, never during render.
    if (queryKey !== currentParamsKey) {
      setQuery(paramsToQuery(currentParams))
    }
  }, [queryKey, currentParamsKey, currentParams])

  const params = React.useMemo(() => queryToParams(query), [query])

  const listQuery = useInfiniteQuery({
    queryKey: ["media", "list", currentParams],
    queryFn: ({ pageParam }) =>
      mediaService.list({
        page: pageParam,
        pageSize: MEDIA_PAGE_SIZE,
        q: currentParams.q,
        qneg: currentParams.qneg,
        type: currentParams.type,
        smin: currentParams.smin,
        smax: currentParams.smax,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    staleTime: queryStaleTimes.normal,
  })
  const hasActiveFilters = Boolean(
    params.q ||
    params.type?.length ||
    params.smin !== null ||
    params.smax !== null
  )
  const items = React.useMemo(
    () => listQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [listQuery.data]
  )
  const total = listQuery.data?.pages.at(-1)?.total ?? 0
  useThumbWarmup(items)

  const handleLoadMore = React.useCallback(() => {
    if (!listQuery.hasNextPage || listQuery.isFetchingNextPage) return
    void listQuery.fetchNextPage()
  }, [listQuery])

  const handleClearFilters = React.useCallback(() => {
    setFilters({ q: null, qneg: null, type: null, smin: null, smax: null })
    setQuery(createFilterQuery([]))
  }, [setFilters])

  return (
    <LazyMotion features={domAnimation} strict>
      <div className="flex min-w-0 flex-col gap-4">
        <Filters
          fields={MEDIA_FILTER_FIELDS}
          query={query}
          onQueryChange={handleQueryChange}
          onBeforeQueryChange={handleBeforeQueryChange}
          labels={FA_FILTER_LABELS}
          operatorLabels={FA_FILTER_OPERATOR_LABELS}
          showClear
          className="min-w-0"
        />

        <MediaGrid
          items={items}
          total={total}
          loading={listQuery.isPending || listQuery.isFetchingNextPage}
          hasMore={listQuery.hasNextPage}
          onLoadMore={handleLoadMore}
          remeasureKey={queryKey}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={handleClearFilters}
          onOpen={setSelected}
          onFullscreen={setLightbox}
        />

        <MediaDetailDialog
          item={selected}
          onOpenChange={(open) => {
            if (!open) setSelected(null)
          }}
          onFullscreen={(item) => {
            setSelected(null)
            setLightbox(item)
          }}
        />
        <MediaLightbox item={lightbox} onClose={() => setLightbox(null)} />
      </div>
    </LazyMotion>
  )
}
