"use client"

import * as React from "react"

import {
  LazyMotion,
  MotionConfig,
  domAnimation,
  m as motion,
} from "motion/react"

import { useMediaQuery } from "@workspace/ui/hooks/use-media-query"
import { toFaNumber } from "@workspace/ui/lib/format"
import {
  IRAN_MAP_VIEWBOX,
  IRAN_PROVINCE_SHAPES,
} from "@workspace/ui/lib/iran-map-data"
import { Badge } from "@workspace/ui/components/badge"
import { TomanIcon } from "@workspace/ui/components/toman-icon"

import { useOrderList } from "../orders/_data/order-store"
import {
  getOrderCustomer,
  stageLabels,
  type Order,
  type OrderStage,
} from "../orders/_data/orders"
import { orderProvinceIso, provinceFaName } from "../orders/_data/provinces"
import {
  CENTROIDS,
  HQ_ISOS,
  nearestHubIso,
  useMapFlights,
  type MapFlight,
  type MapFlightKind,
} from "./use-map-flights"

/**
 * Provincial orders map - a bespoke unlabeled SVG (boundaries + viewBox
 * reused from `@workspace/ui/lib/iran-map-data`; the registry
 * `IranMapPicker` can't render a choreographed flight).
 *
 * Outline only (transparent fill, border stroke). No labels, no hover
 * chrome, no selection - the map is fully static; the only text is the
 * native `<title>` tooltip with the province name. The live orders feed
 * streams strictly one order at a time into `useMapFlights` (max 15
 * concurrent, the rest wait) while an independent filler holds the map at
 * ~12 live events: submit (green, province → nearest HQ), send (blue,
 * HQ → province), cancel (red X), returned (yellow X) and delivered
 * (green check) - the three marks pin to the order province for 3s with
 * no arc, nudged aside when the province is itself a hub. Three HQ hubs: Tehran, Isfahan, Mashhad. Each
 * arc grows FROM → TO at 2x speed (3s), holds 1s, then its tail retracts
 * into the destination like a tape measure - no fade-out. Opposite
 * directions bow to opposite sides and same-route flights spread across
 * parallel lanes, so arcs never sit on top of each other. All motion is
 * CSS (dynamically mounted SMIL often never starts). Reduced motion
 * shows routes statically and runs no loop.
 */

/** Arched route between two centroids. `lane` spreads same-route flights
 *  across parallel arcs (alternating sides, growing distance) and `flip`
 *  mirrors the bow to the other side - sends bow opposite to submits, so
 *  opposite directions between one pair never share a curve. */
function flightPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
  lane = 0,
  flip = false
) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy) || 1
  const midX = (from.x + to.x) / 2
  const midY = (from.y + to.y) / 2
  const dir = flip ? -1 : 1
  const lift = len * 0.18 * (1 + lane * 0.05)
  const side = lane === 0 ? 0 : lane % 2 === 1 ? 1 : -1
  const magnitude = Math.ceil(lane / 2) * 16
  const px = -dy / len
  const py = dx / len
  const cx = midX + px * side * magnitude * dir
  const cy = midY + py * side * magnitude * dir - lift * dir
  return `M ${from.x} ${from.y} Q ${cx} ${cy} ${to.x} ${to.y}`
}

interface ProvinceRow {
  iso: string
  count: number
  name: string
}

/** Override-aware per-province counters, heaviest first. */
function useProvinceCounts(): { rows: ProvinceRow[]; total: number } {
  const orders = useOrderList()
  return React.useMemo(() => {
    const counts = new Map<string, number>()
    let billable = 0
    for (const order of orders) {
      if (order.stage === "cancelled") continue
      billable += 1
      const iso = orderProvinceIso(order)
      counts.set(iso, (counts.get(iso) ?? 0) + 1)
    }
    const sorted = [...counts.entries()]
      .map(([iso, count]) => ({ iso, count, name: provinceFaName(iso) }))
      .sort((a, b) => b.count - a.count)
    return { rows: sorted, total: billable }
  }, [orders])
}

const FLIGHT_COLORS: Record<"submit" | "send", string> = {
  /** Submitted order: province → nearest HQ. */
  submit: "var(--color-emerald-500)",
  /** Sent order: HQ → province. */
  send: "var(--color-blue-500)",
}

const MARK_STYLES: Record<
  "cancel" | "returned" | "delivered",
  { color: string; icon: "x" | "check" }
> = {
  /** Cancelled: red X. Returned: yellow X. Delivered: green check. */
  cancel: { color: "var(--color-red-500)", icon: "x" },
  returned: { color: "var(--color-yellow-500)", icon: "x" },
  delivered: { color: "var(--color-emerald-500)", icon: "check" },
}

/** Mark pinned on the order province for 3 seconds - X for
 *  cancel/returned, check for delivered. Never covers a hub marker:
 *  marks on HQ provinces are nudged aside. */
function Mark({ flight }: { flight: MapFlight }) {
  const center = CENTROIDS.get(flight.iso)
  if (!center) return null
  const style = MARK_STYLES[flight.kind as "cancel" | "returned" | "delivered"]
  const s = 7
  const offHub = HQ_ISOS.includes(flight.iso)
  const cx = center.x + (offHub ? 16 : 0)
  const cy = center.y - (offHub ? 16 : 0)
  const d =
    style.icon === "x"
      ? `M ${cx - s} ${cy - s} L ${cx + s} ${cy + s} M ${cx + s} ${cy - s} L ${cx - s} ${cy + s}`
      : `M ${cx - s} ${cy + 1} L ${cx - 2} ${cy + s - 1} L ${cx + s} ${cy - s}`
  return (
    <g
      className="transition-opacity duration-500"
      style={{
        opacity: flight.faded ? 0 : 1,
        transformBox: "fill-box",
        transformOrigin: "center",
        animation: `cancel-x 3s ease-out ${flight.delay}ms both`,
      }}
    >
      <path
        d={d}
        fill="none"
        stroke={style.color}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  )
}

function FlightArc({
  flight,
  reduceMotion,
}: {
  flight: MapFlight
  reduceMotion: boolean
}) {
  if (
    flight.kind === "cancel" ||
    flight.kind === "returned" ||
    flight.kind === "delivered"
  ) {
    if (reduceMotion) return null
    return <Mark flight={flight} />
  }
  const hub = CENTROIDS.get(flight.hub)
  const province = CENTROIDS.get(flight.iso)
  if (!province || !hub) return null
  const from = flight.kind === "send" ? hub : province
  const to = flight.kind === "send" ? province : hub
  // Sends bow to the opposite side so opposite directions between one pair
  // never share a curve.
  const d = flightPath(from, to, flight.lane, flight.kind === "send")
  const color = FLIGHT_COLORS[flight.kind]
  const delay = `${flight.delay}ms`
  const maskId = `flight-grow-${flight.nonce}`

  if (reduceMotion) {
    return (
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeOpacity={0.5}
        strokeWidth={1.5}
        strokeDasharray="5 5"
        strokeLinecap="round"
      />
    )
  }

  // All CSS (no SMIL): dynamically mounted SMIL often never starts, so
  // only the first flights grew - CSS mount animations always run.
  // No fade-out: the mask tail retracts and the node is removed.
  return (
    <g>
      {/* Origin pulses once. */}
      <circle
        cx={from.x}
        cy={from.y}
        r={5}
        fill="none"
        stroke={color}
        strokeWidth={2}
        style={{
          transformBox: "fill-box",
          transformOrigin: "center",
          animation: `origin-pulse 1.1s ease-out ${delay} both`,
        }}
      />
      {/* Growth + retract - the mask stroke draws itself FROM → TO (3s),
          holds 1s, then its tail collects into the destination like a tape
          measure (1s). No fade-out. */}
      <mask id={maskId}>
        <path
          d={d}
          pathLength={1}
          fill="none"
          stroke="white"
          strokeWidth={6}
          strokeDasharray={1}
          style={{ animation: `flight-grow 5s linear ${delay} both` }}
        />
      </mask>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeOpacity={0.75}
        strokeWidth={1.5}
        strokeDasharray="5 5"
        strokeLinecap="round"
        mask={`url(#${maskId})`}
        style={{ animation: `dash-march 0.5s linear ${delay} infinite` }}
      />
      {/* Order dot rides the arc to the destination (3s), then the
          1s hold + fade completes the flight. */}
      <circle
        r={3}
        fill={color}
        stroke="var(--card)"
        strokeWidth={1.5}
        style={{
          offsetPath: `path("${d}")`,
          animation: `flight-dot 3s linear ${delay} both`,
        }}
      />
    </g>
  )
}

function ProvinceMap({
  flights,
  reduceMotion,
}: {
  flights: MapFlight[]
  reduceMotion: boolean
}) {
  return (
    <div className="relative min-w-0 md:col-span-3">
      <svg
        role="img"
        aria-label="نقشه استان‌های ایران"
        viewBox={`0 0 ${IRAN_MAP_VIEWBOX.width} ${IRAN_MAP_VIEWBOX.height}`}
        className="mx-auto max-h-[70dvh] w-full"
      >
        {/* Outline only - transparent fill, border stroke. Static. */}
        {IRAN_PROVINCE_SHAPES.map((province) => (
          <path
            key={province.id}
            d={province.d}
            fill="none"
            stroke="var(--border)"
            strokeWidth={1}
          >
            {/* Native tooltip only - no custom hover chrome. */}
            <title>{province.fa}</title>
          </path>
        ))}

        {flights.map((flight) => (
          <FlightArc
            key={flight.nonce}
            flight={flight}
            reduceMotion={reduceMotion}
          />
        ))}

        {/* HQ hub markers: Tehran, Isfahan, Mashhad. */}
        {HQ_ISOS.map((hq) => {
          const center = CENTROIDS.get(hq)
          if (!center) return null
          return (
            <g key={hq} pointerEvents="none">
              <circle
                cx={center.x}
                cy={center.y}
                r={7}
                fill="none"
                stroke="var(--foreground)"
                strokeWidth={1.5}
                opacity={0.7}
              />
              <circle
                cx={center.x}
                cy={center.y}
                r={3}
                fill="var(--foreground)"
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

const liveNumberFormatter = new Intl.NumberFormat("fa-IR")

/** Seconds → Persian relative label for a live-feed entry. */
function liveAgo(liveAt: number): string {
  const seconds = Math.max(0, Math.round((Date.now() - liveAt) / 1000))
  if (seconds < 10) return "لحظاتی پیش"
  if (seconds < 60) return `${toFaNumber(seconds)} ثانیه پیش`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${toFaNumber(minutes)} دقیقه پیش`
  return `${toFaNumber(Math.floor(minutes / 60))} ساعت پیش`
}

const LIVE_BATCH = 10
const LIVE_TICK_MS = 700

interface LiveEntry {
  key: number
  order: Order
  liveAt: number
}

// Badge tints mirror the map animations: submit green, send blue,
// cancel red, returned yellow - the rest keep neutral tints.
const stageBadgeClass: Record<OrderStage, string> = {
  ordered: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  packed: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  shipped: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  delivered: "bg-green-500/10 text-green-600 dark:text-green-400",
  cancelled: "bg-red-500/10 text-red-600 dark:text-red-400",
  returned: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400",
}

// Memoized: on every tick only the newcomer mounts - the resting cards
// skip re-render (their `entry` identity is stable, `now` ticks rarely).
const LiveOrderCard = React.memo(function LiveOrderCard({
  entry,
  now,
}: {
  entry: LiveEntry
  now: number
}) {
  const { order } = entry
  const customer = getOrderCustomer(order)
  const iso = orderProvinceIso(order)
  // `now` re-renders the card every tick so the relative time stays fresh.
  void now
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 500, damping: 40 }}
      className="px-1 py-2"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
          کاربر {customer.name}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-xss text-muted-foreground tabular-nums">
          <span dir="ltr" className="font-mono">
            {order.id}
          </span>
          <span aria-hidden="true">·</span>
          <span>{liveAgo(entry.liveAt)}</span>
        </span>
      </div>
      <div className="mt-1.5 flex min-w-0 items-center gap-1.5">
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium tabular-nums">
          {liveNumberFormatter.format(order.total)}
          <TomanIcon className="size-3 text-muted-foreground" />
        </span>
        <Badge
          className={`shrink-0 border-transparent px-1.5 py-0 text-xss ${stageBadgeClass[order.stage]}`}
        >
          {stageLabels[order.stage]}
        </Badge>
        <span
          title={provinceFaName(iso)}
          className="ms-auto shrink-0 truncate rounded-full border border-border/60 px-1.5 py-px text-[10px] leading-4 text-muted-foreground"
        >
          {provinceFaName(iso)}
        </span>
      </div>
    </motion.li>
  )
})

/**
 * Live orders feed - replaces the top-provinces ranking on the visual left.
 * A fixed rolling window of the 10 latest submitted orders: strictly one
 * new random order streams in at the top per tick and the oldest drops
 * off, so only what fits the wrapper is ever shown - no scroll container.
 * Every order shown (seed + stream) is also reported through `onOrder` so
 * the map animation stays in sync with the feed.
 */
function LiveOrdersSide({ onOrder }: { onOrder: (order: Order) => void }) {
  const pool = useOrderList()
  const [entries, setEntries] = React.useState<LiveEntry[]>([])
  const [now, setNow] = React.useState(() => Date.now())
  const keyRef = React.useRef(1)
  const seededRef = React.useRef(false)

  // Seed: newest orders, staggered a few seconds apart so the feed reads live.
  // Map events stagger in behind (one every ~300ms) - no mount burst.
  React.useEffect(() => {
    if (pool.length === 0 || seededRef.current) return
    seededRef.current = true
    const startedAt = Date.now()
    const initial = pool.slice(0, LIVE_BATCH)
    setEntries(
      initial.map((order, index) => ({
        key: keyRef.current++,
        order,
        liveAt: startedAt - 8000 - index * 25000,
      }))
    )
    const ids = initial.map((order, index) =>
      window.setTimeout(() => onOrder(order), index * 300)
    )
    return () => {
      for (const id of ids) window.clearTimeout(id)
    }
  }, [pool, onOrder])

  // Fresh submissions stream in at the top, strictly one per tick; the
  // oldest drops off. ~0.7s cadence × ~5s flight life ≈ 7 live map events.
  React.useEffect(() => {
    if (pool.length === 0) return
    const id = window.setInterval(() => {
      const order = pool[Math.floor(Math.random() * pool.length)]
      if (!order) return
      const key = keyRef.current++
      setEntries((prev) =>
        [{ key, order, liveAt: Date.now() }, ...prev].slice(0, LIVE_BATCH)
      )
      onOrder(order)
    }, LIVE_TICK_MS)
    return () => window.clearInterval(id)
  }, [pool, onOrder])

  // Relative-time ticker.
  React.useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="flex min-w-0 flex-col md:col-span-2">
      <div
        aria-live="polite"
        className="[mask-image:linear-gradient(to_bottom,black_80%,transparent)]"
      >
        {entries.length === 0 ? (
          <p className="rounded-lg border border-border/60 bg-muted/30 p-3 text-center text-xs text-muted-foreground">
            سفارشی برای نمایش نیست
          </p>
        ) : (
          <MotionConfig reducedMotion="user">
            <LazyMotion features={domAnimation} strict>
              <ul className="flex min-w-0 flex-col divide-y divide-border/50">
                {entries.map((entry) => (
                  <LiveOrderCard key={entry.key} entry={entry} now={now} />
                ))}
              </ul>
            </LazyMotion>
          </MotionConfig>
        )}
      </div>
    </div>
  )
}

/** Resolve the hub for a map event - null means "skip" (a submit has
 *  nothing to fly when it originates in a hub). */
function resolveHub(kind: MapFlightKind, iso: string): string | null {
  if (kind === "cancel" || kind === "returned" || kind === "delivered")
    return iso
  if (HQ_ISOS.includes(iso)) {
    if (kind === "submit") return null
    return nearestHubIso(iso, iso)
  }
  return nearestHubIso(iso)
}

export function DashboardProvinces() {
  const { total } = useProvinceCounts()
  const { flights, addEvent } = useMapFlights()
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)")
  const liveRef = React.useRef(0)
  React.useEffect(() => {
    liveRef.current = flights.length
  }, [flights.length])

  /** Mirror a feed order on the map - stage decides the animation kind,
   *  the order province decides the route. Hub provinces never submit
   *  (nothing to fly); sends to a hub leave from the nearest other hub. */
  const handleOrder = React.useCallback(
    (order: Order) => {
      if (reduceMotion) return
      const stage = order.stage
      const kind: MapFlightKind =
        stage === "cancelled"
          ? "cancel"
          : stage === "returned"
            ? "returned"
            : stage === "delivered"
              ? "delivered"
              : stage === "shipped"
                ? "send"
                : "submit"
      const iso = orderProvinceIso(order)
      const hub = resolveHub(kind, iso)
      if (hub === null) return
      addEvent(kind, iso, hub)
    },
    [addEvent, reduceMotion]
  )

  // Map filler - decoupled from the feed count: the feed streams strictly
  // one order at a time while the map always holds ~12 live events (8–15
  // band, hard cap 15 in the queue). Filler kinds are weighted random:
  // 70% submit, 30% others (send/cancel/returned/delivered).
  React.useEffect(() => {
    if (reduceMotion) return
    const id = window.setInterval(() => {
      if (liveRef.current >= 12) return
      const roll = Math.random()
      const kind: MapFlightKind =
        roll < 0.7
          ? "submit"
          : roll < 0.82
            ? "send"
            : roll < 0.9
              ? "cancel"
              : roll < 0.95
                ? "returned"
                : "delivered"
      const iso =
        IRAN_PROVINCE_SHAPES[
          Math.floor(Math.random() * IRAN_PROVINCE_SHAPES.length)
        ]?.id
      if (!iso) return
      const hub = resolveHub(kind, iso)
      if (hub === null) return
      addEvent(kind, iso, hub)
    }, 800)
    return () => window.clearInterval(id)
  }, [addEvent, reduceMotion])

  return (
    <section
      aria-label="سفارش‌های زنده"
      className="rounded-lg bg-card p-4 shadow-xs"
    >
      <style>{`@keyframes flight-grow { 0% { stroke-dashoffset: 1; } 60% { stroke-dashoffset: 0; } 80% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -1; } }
@keyframes dash-march { from { stroke-dashoffset: 10; } to { stroke-dashoffset: 0; } }
@keyframes flight-dot { 0% { offset-distance: 0%; opacity: 0; } 6% { opacity: 1; } 88% { opacity: 1; } 100% { offset-distance: 100%; opacity: 0; } }
@keyframes origin-pulse { 0% { transform: scale(0.3); opacity: 0.8; } 100% { transform: scale(2.8); opacity: 0; } }
@keyframes cancel-x { 0% { opacity: 0; transform: scale(0.4); } 15% { opacity: 1; transform: scale(1); } 75% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(1); } }`}</style>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <span className="relative flex size-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:animate-none" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
          </span>
          سفارش‌های زنده
        </h2>
        <span className="text-sm font-semibold tabular-nums">
          {toFaNumber(total)} سفارش فعال
        </span>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-5">
        {/* First in RTL flow: the map sits on the visual right. */}
        <ProvinceMap flights={flights} reduceMotion={reduceMotion} />
        <LiveOrdersSide onOrder={handleOrder} />
      </div>
    </section>
  )
}
