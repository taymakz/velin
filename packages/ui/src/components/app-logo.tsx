import { cn } from "../lib/utils"

type Variant = "icon" | "horizontal" | "vertical"
type Locale = "en" | "fa"

interface AppLogoProps {
  variant?: Variant
  locale?: Locale
  className?: string
  transparent?: boolean
}

/** The Velin mark: a rounded-corner tile holding the "V" glyph. The
    transparent variant keeps the page background; otherwise a dark tile
    guarantees contrast for the white glyph on any surface. */
function BadgeIcon({
  className,
  transparent = true,
}: {
  className?: string
  transparent?: boolean
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      {!transparent && <rect width="100" height="100" rx="32" fill="#09090a" />}

      {/* The V glyph is drawn on a 24-unit grid (ink bounds ~9.7×11.3,
          centered at 11.75,12). This transform maps the ink onto the full
          100×100 viewBox: scale 8.85 fills the height, the translate
          centers the remaining width. */}
      <g transform="translate(-54, -55.8) scale(8.85)">
        <path
          fill="currentColor"
          d="M8.936 6.649a1 1 0 0 0-1.872.702l3.75 10a1 1 0 0 0 1.872 0l3.75-10a1 1 0 0 0-1.872-.702l-2.814 7.503z"
        />
      </g>
    </svg>
  )
}

export default function AppLogo({
  variant = "icon",
  locale = "en",
  className,
  transparent = true,
}: AppLogoProps) {
  if (variant === "icon") {
    return (
      <BadgeIcon
        className={cn("size-10", className)}
        transparent={transparent}
      />
    )
  }

  if (variant === "horizontal") {
    if (locale === "fa") {
      return (
        <div className={cn("flex items-center gap-3", className)} dir="rtl">
          <BadgeIcon className="size-10" transparent={transparent} />
          <div className="min-w-0">
            <p className="truncate text-sm leading-tight font-bold">
              <span className="text-foreground">ولین</span>
            </p>
            <p className="mt-px truncate text-xss font-medium tracking-wider text-muted-foreground">
              پنل مدیریت
            </p>
          </div>
        </div>
      )
    }

    return (
      <div className={cn("flex items-center gap-3", className)} dir="ltr">
        <BadgeIcon className="size-10" transparent={transparent} />
        <div className="min-w-0">
          <p className="truncate text-sm leading-tight font-bold tracking-tight">
            <span className="text-foreground">Vel</span>
            <span className="text-primary">in</span>
          </p>
          <p className="mt-px truncate text-xss font-medium tracking-widest text-muted-foreground uppercase">
            Admin Dashboard
          </p>
        </div>
      </div>
    )
  }

  // vertical
  if (locale === "fa") {
    return (
      <div className={cn("flex flex-col items-center gap-2.5", className)}>
        <BadgeIcon className="size-14" transparent={transparent} />
        <div className="text-center" dir="rtl">
          <p className="text-lg leading-tight font-bold">
            <span className="text-foreground">ولین</span>
          </p>
          <p className="mt-0.5 text-xss font-medium text-muted-foreground">
            پنل مدیریت
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn("flex flex-col items-center gap-2.5", className)}
      dir="ltr"
    >
      <BadgeIcon className="size-14" transparent={transparent} />
      <div className="text-center">
        <p className="text-lg leading-tight font-bold tracking-tight">
          <span className="text-foreground">Vel</span>
          <span className="text-primary">in</span>
        </p>
        <p className="mt-0.5 text-xss font-medium tracking-widest text-muted-foreground uppercase">
          Admin Dashboard
        </p>
      </div>
    </div>
  )
}

export { AppLogo }
