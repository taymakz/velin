"use client"

import * as React from "react"

import { IRAN_PROVINCE_SHAPES } from "@workspace/ui/lib/iran-map-data"

/**
 * Map flight queue - the dashboard map renders these; producers (the live
 * orders feed, and anything else later) push events via `addEvent`.
 * At most `MAP_MAX_FLIGHTS` run concurrently; overflow waits in a FIFO
 * queue and launches as slots free up.
 */

export type MapFlightKind =
  "submit" | "send" | "cancel" | "returned" | "delivered"

export interface MapFlight {
  /** Origin province for submit, destination for send, marked province
   *  for cancel/returned/delivered. */
  iso: string
  /** The hub on the other end of an arc (unused for marks). */
  hub: string
  nonce: number
  kind: MapFlightKind
  /** Parallel-arc lane - same-route flights each get their own lane. */
  lane: number
  /** CSS animation offset (ms) for an organic feel. */
  delay: number
  /** End-of-flight fade running (marks only - arcs retract, never fade). */
  faded: boolean
}

/** At most this many animations run at once; the rest queue up. */
export const MAP_MAX_FLIGHTS = 15

/** 5s retract animation + margin. */
const ARC_LIFETIME_MS = 5200
/** 3s X mark + margin. */
const MARK_LIFETIME_MS = 3400
const MARK_FADE_AT_MS = 2400

function centroidOfPath(d: string): { x: number; y: number } {
  const nums = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? []
  let sumX = 0
  let sumY = 0
  let count = 0
  for (let i = 0; i + 1 < nums.length; i += 2) {
    sumX += nums[i]!
    sumY += nums[i + 1]!
    count += 1
  }
  return count > 0 ? { x: sumX / count, y: sumY / count } : { x: 0, y: 0 }
}

export const CENTROIDS = new Map(
  IRAN_PROVINCE_SHAPES.map((shape) => [shape.id, centroidOfPath(shape.d)])
)

const isoByFaName = (fa: string) =>
  IRAN_PROVINCE_SHAPES.find((shape) => shape.fa === fa)?.id

/** The three HQ hubs: Tehran, Isfahan, Mashhad (Razavi Khorasan). */
export const HQ_ISOS: string[] = ["تهران", "اصفهان", "خراسان رضوی"]
  .map(isoByFaName)
  .filter((iso): iso is string => Boolean(iso))

/** Nearest hub to a province - optionally excluding one (inter-hub sends). */
export function nearestHubIso(iso: string, excludeIso?: string): string {
  const from = CENTROIDS.get(iso)
  let best = HQ_ISOS[0] ?? iso
  let bestDist = Infinity
  for (const hub of HQ_ISOS) {
    if (hub === excludeIso) continue
    const to = CENTROIDS.get(hub)
    if (!from || !to) continue
    const dist = Math.hypot(to.x - from.x, to.y - from.y)
    if (dist < bestDist) {
      bestDist = dist
      best = hub
    }
  }
  return best
}

export function useMapFlights() {
  const [flights, setFlights] = React.useState<MapFlight[]>([])
  const nonceRef = React.useRef(0)
  const activeRef = React.useRef(0)
  const timers = React.useRef<number[]>([])
  const queue = React.useRef<
    { kind: MapFlightKind; iso: string; hub: string }[]
  >([])

  // Ref-indirected so the removal timeout below never closes over a
  // callback before it is declared (and always sees the latest one).
  const drainRef = React.useRef(() => {})

  const spawn = React.useCallback(
    (kind: MapFlightKind, iso: string, hub: string, delay: number) => {
      const nonce = (nonceRef.current += 1)
      activeRef.current += 1
      setFlights((prev) => {
        const lane = prev.filter(
          (active) => active.iso === iso && active.kind === kind
        ).length
        return [...prev, { iso, hub, nonce, kind, lane, delay, faded: false }]
      })
      const isMark =
        kind === "cancel" || kind === "returned" || kind === "delivered"
      if (isMark) {
        timers.current.push(
          window.setTimeout(() => {
            setFlights((prev) =>
              prev.map((active) =>
                active.nonce === nonce ? { ...active, faded: true } : active
              )
            )
          }, MARK_FADE_AT_MS)
        )
      }
      const lifetime = isMark ? MARK_LIFETIME_MS : ARC_LIFETIME_MS
      timers.current.push(
        window.setTimeout(() => {
          setFlights((prev) => prev.filter((active) => active.nonce !== nonce))
          activeRef.current -= 1
          // A slot freed up - launch whatever is queued.
          drainRef.current()
        }, delay + lifetime)
      )
    },
    []
  )

  const drain = React.useCallback(() => {
    while (activeRef.current < MAP_MAX_FLIGHTS && queue.current.length > 0) {
      const next = queue.current.shift()!
      spawn(next.kind, next.iso, next.hub, 0)
    }
  }, [spawn])

  React.useEffect(() => {
    drainRef.current = drain
  }, [drain])

  /** Push one map event - spawns now, or queues behind the 15 live ones. */
  const addEvent = React.useCallback(
    (kind: MapFlightKind, iso: string, hub: string) => {
      if (activeRef.current < MAP_MAX_FLIGHTS) {
        spawn(kind, iso, hub, Math.random() * 400)
      } else {
        queue.current.push({ kind, iso, hub })
      }
    },
    [spawn]
  )

  React.useEffect(
    () => () => {
      for (const id of timers.current) window.clearTimeout(id)
      timers.current = []
    },
    []
  )

  return { flights, addEvent }
}
