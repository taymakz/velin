import { Spacer } from "@workspace/ui/components/spacer"
import { cn } from "@workspace/ui/lib/utils"

/** Linear-style settings page: centered 640px column, 64px air under the
    header, page title padded 16px like the group titles below it. Pass
    `className` (e.g. `max-w-5xl`) for wide pages like tables. */
export function PageShell({
  title,
  children,
  className,
}: {
  title: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("mx-auto w-full max-w-2xl pb-8", className)}>
      <Spacer height={64} />
      <header className="mb-10 px-4">
        <h1 className="text-2xl font-medium tracking-tight">{title}</h1>
      </header>
      <div className="space-y-10">{children}</div>
    </div>
  )
}

/** Group header (15px title + muted description) above a section card. An
    `action` (e.g. an add button) sits at the inline end of the header row, so
    the card below stays purely the thing itself. */
export function SectionGroup({
  title,
  description,
  action,
  children,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section>
      <div className="mb-3 flex items-start gap-3 px-4">
        <div className="min-w-0 flex-1 space-y-0.5">
          <h3 className="text-sm leading-5.75 font-medium">{title}</h3>
          {description ? (
            <p className="text-sm leading-5.5 text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      {children}
    </section>
  )
}

export function SectionCard({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl bg-card shadow-xs",
        "*:relative [&>*:not(:last-child)]:after:absolute [&>*:not(:last-child)]:after:inset-x-4 [&>*:not(:last-child)]:after:bottom-0 [&>*:not(:last-child)]:after:h-px [&>*:not(:last-child)]:after:bg-border/33 [&>*:not(:last-child)]:after:content-['']",
        className
      )}
    >
      {children}
    </section>
  )
}

/** One settings row: label + muted description on the inline start, control
    on the inline end. */
export function SectionRow({
  label,
  badge,
  description,
  htmlFor,
  children,
  className,
}: {
  /** Row title - plain text normally, any node for skeleton mirrors. */
  label: React.ReactNode
  /** Status chip rendered inline at the start of the label row. */
  badge?: React.ReactNode
  description?: string
  htmlFor?: string
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6",
        className
      )}
    >
      <div className="space-y-0.5">
        <span className="flex items-center gap-2">
          <label htmlFor={htmlFor} className="block text-sm font-medium">
            {label}
          </label>
          {badge}
        </span>
        {description ? (
          <p className="text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {children}
    </div>
  )
}
