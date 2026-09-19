import { CheckCircle2Icon } from "lucide-react"

import { toFa } from "@workspace/ui/lib/format"
import { Tip } from "@workspace/ui/components/tooltip"
import { cn } from "@workspace/ui/lib/utils"

import {
  SEVERITY_LABELS,
  SEVERITY_TONE,
  STATE_DOT,
  STATE_LABELS,
  type Incident,
  type ServiceComponent,
} from "./status-data"

/** Latin tokens (paths, regions, versions) inside Persian sentences render
    disconnected when shaped as RTL - isolate them LTR, mono, left-aligned. */
const LATIN_TOKEN =
  /(\/[A-Za-z0-9_.\-/]+|[A-Za-z0-9-]+\.[a-z]{2,}(?:\/[^\s]*)?|\b[a-z]{2,4}\d{1,3}\b)/g

export function LatinText({ text }: { text: string }) {
  const parts = text.split(LATIN_TOKEN)
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span
            key={`${part}-${i}`}
            dir="ltr"
            className="inline-block text-left font-mono text-[0.9em]"
          >
            {part}
          </span>
        ) : (
          <span key={`${part}-${i}`}>{part}</span>
        )
      )}
    </>
  )
}

// Module-level formatter: constructing Intl formatters is the expensive part.
const faDay = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  day: "numeric",
  month: "long",
})

/** The 60 days behind each uptime bar chart, oldest → newest. */
function last60Days(): Date[] {
  const today = new Date()
  return Array.from({ length: 60 }, (_, i) => {
    const d = new Date(today)
    d.setDate(today.getDate() - (59 - i))
    return d
  })
}

export function OverallStatus({
  components,
  ongoingIncidents,
}: {
  components: ServiceComponent[]
  ongoingIncidents: number
}) {
  const operational = components.filter(
    (c) => c.status === "operational"
  ).length
  const degraded = components.length - operational

  const stats = [
    {
      dot: "bg-emerald-500",
      value: operational,
      label: "سرویس پایدار",
    },
    {
      dot: "bg-amber-500",
      value: degraded,
      label: "اختلال جزئی",
    },
    {
      dot: "bg-sky-500",
      value: ongoingIncidents,
      label: "رویداد فعال",
    },
  ]

  return (
    <div className="flex items-center gap-8 px-4 py-1">
      {stats.map((stat) => (
        <div key={stat.label} className="flex items-center gap-2.5">
          <span className={cn("size-2 shrink-0 rounded-full", stat.dot)} />
          <span className="text-2xl font-medium tabular-nums">
            {toFa(stat.value)}
          </span>
          <span className="text-sm text-muted-foreground">{stat.label}</span>
        </div>
      ))}
    </div>
  )
}

function UptimeBar({ date, bad }: { date: Date; bad: boolean }) {
  return (
    <Tip
      label={
        <>
          {faDay.format(date)} · {bad ? "اختلال جزئی" : "پایدار"}
        </>
      }
    >
      <span
        className={cn(
          "h-7 w-0.75 cursor-default rounded-sm",
          bad ? "bg-amber-500" : "bg-emerald-500/80"
        )}
      />
    </Tip>
  )
}

export function UptimeBars({ degraded }: { degraded: boolean }) {
  const days = last60Days()
  return (
    <div className="hidden gap-0.5 sm:flex" dir="ltr">
      {days.map((date, i) => (
        <UptimeBar
          key={date.toISOString()}
          date={date}
          bad={degraded && i > 56}
        />
      ))}
    </div>
  )
}

export function ComponentRow({ component }: { component: ServiceComponent }) {
  const degraded = component.status !== "operational"
  return (
    <li className="flex items-center gap-4 py-3">
      <span
        className={cn(
          "size-2 shrink-0 rounded-full",
          degraded ? "bg-amber-500" : "bg-emerald-500"
        )}
      />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm">{component.name}</div>
        <div className="text-xss text-muted-foreground">
          {degraded ? "اختلال جزئی" : "پایدار"}
        </div>
      </div>
      <span className="flex shrink-0 items-center gap-3">
        <UptimeBars degraded={degraded} />
        <span
          dir="ltr"
          className="w-20 text-left font-mono text-xss text-muted-foreground tabular-nums"
        >
          {toFa(component.uptime)}
        </span>
      </span>
    </li>
  )
}

export function UptimeList({ components }: { components: ServiceComponent[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card px-5">
      <ul className="divide-y divide-border/40">
        {components.map((c) => (
          <ComponentRow key={c.name} component={c} />
        ))}
      </ul>
    </div>
  )
}

export function IncidentCard({ incident }: { incident: Incident }) {
  const resolved = incident.state === "resolved"
  return (
    <article className="rounded-xl border border-border/60 bg-card p-5">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-xss ring-1",
            SEVERITY_TONE[incident.severity]
          )}
        >
          {resolved ? "رفع‌شده" : SEVERITY_LABELS[incident.severity]}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-medium">
            <LatinText text={incident.title} />
          </h3>
          <div className="mt-1 text-xss text-muted-foreground">
            متأثر: {incident.affected.join("، ")} · {incident.duration}
          </div>
        </div>
        {resolved ? (
          <CheckCircle2Icon className="size-5 shrink-0 text-emerald-500" />
        ) : null}
      </div>

      <ol className="relative mt-5">
        <span
          aria-hidden
          className="absolute top-1 right-1.25 bottom-1 w-px bg-border/50"
        />
        {incident.updates.map((u, i) => (
          <li
            key={`${u.at}-${u.text}`}
            className="relative grid grid-cols-[24px_1fr] gap-3 py-2"
          >
            <span className="ring-background-1 z-10 mt-1.5 grid size-3 place-items-center rounded-full ring-2">
              <span className={cn("size-2 rounded-full", STATE_DOT[u.state])} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xss">
                <span className="font-medium">{STATE_LABELS[u.state]}</span>
                <span className="text-muted-foreground tabular-nums">
                  {u.at}
                </span>
              </div>
              <div className="mt-1 text-sm leading-6 text-foreground/85">
                <LatinText text={u.text} />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </article>
  )
}
