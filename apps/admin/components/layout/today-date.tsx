"use client"

import { useDate } from "@workspace/ui/hooks/use-date"
import {
  JALALI_MONTHS,
  PERSIAN_WEEKDAYS,
  toPersianDigits,
} from "@workspace/ui/lib/persian-date"

/** Today's Shamsi date, e.g. «1405 شهریور 3, سه‌شنبه». */
export function TodayDate({ className }: { className?: string }) {
  const today = useDate({ interval: 0 })
  if (!today) return null

  return (
    <span className={className}>
      {toPersianDigits(String(today.year))} {JALALI_MONTHS[today.month - 1]}{" "}
      {toPersianDigits(String(today.day))}, {PERSIAN_WEEKDAYS[today.weekday]}
    </span>
  )
}
