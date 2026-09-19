"use client"

import { ClockIcon } from "lucide-react"

import { Button, type ButtonIcon } from "@workspace/ui/components/button"
import {
  formatTimePickerValue,
  ResponsiveTimePicker,
  ResponsiveTimePickerContent,
  ResponsiveTimePickerTrigger,
  type TimePickerValue,
} from "@workspace/ui/components/time-picker"

const ScheduleClockIcon: ButtonIcon = ({ className, ...props }) => (
  <ClockIcon
    {...props}
    className={`${className ?? ""} size-3.5 shrink-0 opacity-60`}
  />
)

function parseTime(value: string): TimePickerValue {
  const [h, m] = value.split(":").map(Number)
  return {
    hour: Number.isFinite(h) ? Math.min(23, Math.max(0, h ?? 0)) : 0,
    minute: Number.isFinite(m) ? Math.min(59, Math.max(0, m ?? 0)) : 0,
  }
}

function toHHMM(value: TimePickerValue): string {
  return `${String(value.hour).padStart(2, "0")}:${String(value.minute).padStart(2, "0")}`
}

/** Wheel-based clock (popover on desktop, drawer on mobile) bound to the
    schedule's HH:MM string. */
export function ScheduleTimePicker({
  value,
  onChange,
  disabled,
  label,
}: {
  value: string
  onChange: (next: string) => void
  disabled?: boolean
  label: string
}) {
  const parsed = parseTime(value)

  return (
    <ResponsiveTimePicker>
      <ResponsiveTimePickerTrigger
        render={
          <Button
            leadingIcon={ScheduleClockIcon}
            variant="outline"
            disabled={disabled}
            aria-label={label}
            className="w-full font-mono tabular-nums"
          >
            {formatTimePickerValue(parsed)}
          </Button>
        }
      />
      <ResponsiveTimePickerContent
        value={parsed}
        onValueChange={(next) => onChange(toHHMM(next))}
        drawerTitle={label}
      />
    </ResponsiveTimePicker>
  )
}
