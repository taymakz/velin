import { formatDate } from "@workspace/ui/lib/persian-date"

export const shortDateFmt = {
  format(date: Date) {
    return formatDate(date, "d MMMM")
  },
}

export const weekdayDateFmt = {
  format(date: Date) {
    return formatDate(date, "EEEE d MMMM")
  },
}

export const hmsTimeFmt = new Intl.DateTimeFormat("fa-IR", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
})

// Persian digits + grouping (۰-۹)
export const intFmt = new Intl.NumberFormat("fa-IR").format
