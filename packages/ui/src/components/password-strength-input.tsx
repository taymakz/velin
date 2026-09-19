"use client"

import * as React from "react"
import { EyeIcon, EyeOffIcon } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"

import { cn } from "@workspace/ui/lib/utils"

// ─── Types ───────────────────────────────────────────────────────────────────

export interface PasswordRule {
  /** Human-readable requirement shown in the checklist */
  label: string
  /** Returns true when the current value satisfies the rule */
  test: (value: string) => boolean
}

export interface PasswordStrengthInputProps {
  /** Controlled value. Leave undefined for uncontrolled usage */
  value?: string
  /** Initial value when uncontrolled. Default "" */
  defaultValue?: string
  /** Fires with the next value on every keystroke */
  onValueChange?: (value: string) => void
  /** Rules scored by the meter and listed in the checklist */
  rules?: PasswordRule[]
  /** Render the requirements checklist. Default true */
  showChecklist?: boolean
  /** Render the strength meter and label. Default true */
  showMeter?: boolean
  /** Placeholder of the input. Default "رمز عبور" */
  placeholder?: string
  /** Id of the input element */
  id?: string
  /** Name of the input element */
  name?: string
  /** Autocomplete hint of the input. Default "new-password" */
  autoComplete?: string
  /** Disables the input and the visibility toggle */
  disabled?: boolean
  /** Forwarded to the input element */
  onFocus?: React.FocusEventHandler<HTMLInputElement>
  /** Forwarded to the input element */
  onBlur?: React.FocusEventHandler<HTMLInputElement>
  /** Additional classes merged onto the wrapper */
  className?: string
}

// ─── Constants ───────────────────────────────────────────────────────────────

export const DEFAULT_RULES: PasswordRule[] = [
  { label: "حداقل ۸ کاراکتر", test: (value) => value.length >= 8 },
  { label: "یک حرف بزرگ انگلیسی", test: (value) => /[A-Z]/.test(value) },
  { label: "یک عدد", test: (value) => /[0-9]/.test(value) },
  { label: "یک نماد", test: (value) => /[^A-Za-z0-9]/.test(value) },
]

const SEGMENT_COUNT = 4
/** Delay between segments when several fill or empty in a single change */
const SEGMENT_STAGGER = 0.06
/** Check mark draw time once a rule flips to satisfied */
const CHECK_DRAW_DURATION = 0.2
/** In-place crossfade when already-filled segments change color */
const COLOR_CROSSFADE_DURATION = 0.25

const SEGMENT_SPRING = { type: "spring", stiffness: 500, damping: 32 } as const
const LABEL_SPRING = { type: "spring", stiffness: 400, damping: 30 } as const
const TOGGLE_SPRING = { type: "spring", stiffness: 500, damping: 30 } as const

// Indexed by score; score 0 shows no fill so its color never renders.
// Theme tokens via CSS variables so dark mode follows the app palette.
const SCORE_COLORS = [
  "", // unused (score 0)
  "var(--color-rose-500)",
  "var(--color-orange-500)",
  "var(--color-amber-400)",
  "var(--color-emerald-500)",
] as const

const STRENGTH_LABELS = [
  "خیلی ضعیف",
  "خیلی ضعیف",
  "متوسط",
  "خوب",
  "قوی",
] as const

const LABEL_CLASSES = [
  "text-muted-foreground",
  "text-rose-500",
  "text-orange-500",
  "text-amber-500 dark:text-amber-400",
  "text-emerald-500",
] as const

const labelVariants = {
  enter: (direction: number) => ({ y: direction * 8, opacity: 0 }),
  center: { y: 0, opacity: 1 },
  exit: (direction: number) => ({ y: direction * -8, opacity: 0 }),
}

// ─── Component ───────────────────────────────────────────────────────────────

export function PasswordStrengthInput({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  rules = DEFAULT_RULES,
  showChecklist = true,
  showMeter = true,
  placeholder = "رمز عبور",
  id,
  name,
  autoComplete = "new-password",
  disabled = false,
  onFocus,
  onBlur,
  className,
}: PasswordStrengthInputProps) {
  const shouldReduceMotion = useReducedMotion()
  const [internalValue, setInternalValue] = React.useState(defaultValue)
  const [visible, setVisible] = React.useState(false)

  const value = valueProp ?? internalValue
  const autoId = React.useId()
  const inputId = id ?? `${autoId}-password`
  const meterId = `${inputId}-strength`

  const satisfied = rules.map((rule) => rule.test(value))
  const satisfiedCount = satisfied.filter(Boolean).length
  const score =
    rules.length === 0
      ? 0
      : Math.ceil((satisfiedCount / rules.length) * SEGMENT_COUNT)

  const strengthLabel = STRENGTH_LABELS[score]
  const fillColor = SCORE_COLORS[score]

  // The previous committed score decides which segments actually changed,
  // and the direction drives the label slide and the segment stagger order
  const prevScoreRef = React.useRef(score)
  const prevScore = prevScoreRef.current
  const direction = score >= prevScore ? 1 : -1
  React.useEffect(() => {
    prevScoreRef.current = score
  }, [score])

  const handleChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value
      if (valueProp === undefined) setInternalValue(next)
      onValueChange?.(next)
    },
    [valueProp, onValueChange]
  )

  return (
    <div className={cn("flex w-full flex-col gap-3", className)}>
      {/* Input + visibility toggle. Passwords are opaque strings, not
          RTL-meaningful text, so the field always renders LTR. */}
      <div className="relative" dir="ltr">
        <input
          type={visible ? "text" : "password"}
          id={inputId}
          name={name}
          dir="ltr"
          value={value}
          onChange={handleChange}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-describedby={showMeter ? meterId : undefined}
          className={cn(
            "h-11 w-full min-w-0 rounded-lg border border-input-border bg-input px-3 py-2 pe-11 text-sm transition-colors outline-none placeholder:text-muted-foreground hover:border-input-lighter focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50"
          )}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          disabled={disabled}
          aria-label={visible ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"}
          aria-pressed={visible}
          className={cn(
            "absolute top-1/2 right-1.5 inline-flex size-8 -translate-y-1/2 touch-manipulation items-center justify-center rounded-md text-muted-foreground transition-colors select-none",
            "hover:bg-muted hover:text-foreground active:bg-muted/70",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
            "disabled:pointer-events-none disabled:opacity-50"
          )}
        >
          {/* Fixed button + popLayout keep the swap free of layout shift;
              the icon scales from its own center */}
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={visible ? "hide" : "show"}
              className="inline-flex"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={shouldReduceMotion ? { duration: 0 } : TOGGLE_SPRING}
            >
              {visible ? (
                <EyeOffIcon className="size-4" aria-hidden="true" />
              ) : (
                <EyeIcon className="size-4" aria-hidden="true" />
              )}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>

      {/* Strength meter + label */}
      {showMeter && (
        <div id={meterId} role="status" aria-live="polite">
          <span className="sr-only">قدرت رمز عبور: {strengthLabel}</span>
          <div className="flex items-center gap-3" aria-hidden="true">
            <div className="flex flex-1 flex-row-reverse gap-1.5">
              {Array.from({ length: SEGMENT_COUNT }).map((_, index) => {
                const filled = index < score
                const wasFilled = index < prevScore
                // Only segments whose fill state changed animate, staggered
                // outward from the previous score - 3→4 moves just the new
                // segment with zero delay (no replay of settled segments),
                // and a decrease empties only the removed ones
                const order =
                  filled === wasFilled
                    ? 0
                    : direction > 0
                      ? index - Math.min(prevScore, score)
                      : Math.max(prevScore, score) - 1 - index
                return (
                  <div
                    key={index}
                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                  >
                    <motion.div
                      className="h-full w-full origin-right rounded-full"
                      initial={false}
                      animate={{
                        scaleX: filled ? 1 : 0,
                        backgroundColor: fillColor,
                      }}
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : {
                              scaleX: {
                                ...SEGMENT_SPRING,
                                delay: order * SEGMENT_STAGGER,
                              },
                              // Color always crossfades in place, undelayed,
                              // so settled segments re-tint without moving
                              backgroundColor: {
                                duration: COLOR_CROSSFADE_DURATION,
                              },
                            }
                      }
                    />
                  </div>
                )
              })}
            </div>
            <span className="relative inline-grid h-4 shrink-0 items-center justify-items-start overflow-hidden">
              {/* Invisible spacers pin the column to the widest label so the
                  meter never shifts while the label crossfades */}
              {Array.from(new Set(STRENGTH_LABELS)).map((spacer) => (
                <span
                  key={spacer}
                  aria-hidden="true"
                  className="invisible col-start-1 row-start-1 text-xs font-medium"
                >
                  {spacer}
                </span>
              ))}
              <AnimatePresence
                mode="popLayout"
                initial={false}
                custom={direction}
              >
                <motion.span
                  key={strengthLabel}
                  className={cn(
                    "col-start-1 row-start-1 text-xs font-medium transition-colors",
                    LABEL_CLASSES[score]
                  )}
                  custom={direction}
                  variants={labelVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={
                    shouldReduceMotion ? { duration: 0 } : LABEL_SPRING
                  }
                >
                  {strengthLabel}
                </motion.span>
              </AnimatePresence>
            </span>
          </div>
        </div>
      )}

      {/* Requirements checklist */}
      {showChecklist && rules.length > 0 && (
        <ul aria-label="الزامات رمز عبور" className="flex flex-col gap-1.5">
          {rules.map((rule, index) => {
            const done = satisfied[index]
            return (
              <li
                key={rule.label}
                className={cn(
                  "flex items-center gap-2 text-sm transition-colors duration-200",
                  done ? "text-foreground" : "text-muted-foreground"
                )}
              >
                <svg
                  viewBox="0 0 16 16"
                  className="size-3.5 shrink-0"
                  aria-hidden="true"
                >
                  <circle
                    cx="8"
                    cy="8"
                    r="6.5"
                    strokeWidth="1.5"
                    className={cn(
                      "transition-colors duration-200",
                      done
                        ? "fill-emerald-500 stroke-emerald-500"
                        : "fill-transparent stroke-border"
                    )}
                  />
                  <motion.path
                    d="M4.5 8.5 7 11l4.5-5"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={false}
                    animate={{
                      pathLength: done ? 1 : 0,
                      opacity: done ? 1 : 0,
                    }}
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : {
                            pathLength: {
                              duration: CHECK_DRAW_DURATION,
                              ease: "easeOut",
                            },
                            opacity: { duration: 0.15 },
                          }
                    }
                  />
                </svg>
                <span>{rule.label}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
