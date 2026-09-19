/** Tiered stale times so screens feel live without hammering the API. */
export const queryStaleTimes = {
  realtime: 30_000,
  frequent: 2 * 60_000,
  normal: 5 * 60_000,
  config: 10 * 60_000,
  static: 15 * 60_000,
} as const

export const queryConfig = {
  defaultOptions: {
    queries: {
      staleTime: queryStaleTimes.normal,
      gcTime: 10 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
} satisfies {
  defaultOptions: {
    queries: {
      staleTime: number
      gcTime: number
      retry: number
      refetchOnWindowFocus: boolean
    }
  }
}
