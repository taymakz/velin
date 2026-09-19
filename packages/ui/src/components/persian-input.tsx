"use client"
/* eslint-disable react-doctor/only-export-components -- shadcn/registry pattern: helpers & managers exported alongside components by design */

import * as React from "react"

import { Input } from "@workspace/ui/components/input"
import { useControllableState } from "@workspace/ui/hooks/use-controllable-state"

/** Arabic-script lookalikes folded to their Persian forms. */
// The file-level disable above already covers this rule; the two duplicate
// `eslint-disable-next-line` comments that used to sit here were reported unused.
export function normalizePersianLetters(value: string): string {
  return value
    .replace(/ك/g, "ک")
    .replace(/ي/g, "ی")
    .replace(/[^ؠ-يپچژکگہی‌ ]/g, "")
}

/** Persian-only free-text: Arabic kaf/yeh are folded, everything that is
    not a Persian letter, ZWNJ or space is dropped as you type. */
export function isPersianTextComplete(value: string): boolean {
  return normalizePersianLetters(value).trim().length > 0
}

export interface PersianInputProps extends Omit<
  React.ComponentProps<typeof Input>,
  "value" | "defaultValue" | "onChange" | "type" | "inputMode"
> {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
}

function PersianInput({
  value,
  defaultValue = "",
  onValueChange,
  ...props
}: PersianInputProps) {
  const [text, setText] = useControllableState({
    prop: value,
    defaultProp: defaultValue,
    onChange: onValueChange,
    caller: "PersianInput",
  })

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    setText(normalizePersianLetters(event.target.value))
  }

  return (
    <Input
      {...props}
      dir="rtl"
      autoComplete="off"
      spellCheck={false}
      value={text}
      onChange={handleChange}
    />
  )
}

export { PersianInput }
