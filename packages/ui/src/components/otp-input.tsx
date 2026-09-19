"use client"

import * as React from "react"

import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  REGEXP_ONLY_DIGITS,
} from "./input-otp"

type OTPInputProps = {
  /** Number of digit slots. */
  length?: number
  value: string
  onValueChange: (value: string) => void
  disabled?: boolean
  /** Ref to the underlying hidden input (for programmatic focus). */
  inputRef?: React.Ref<HTMLInputElement>
  label?: string
  /** Presentational hints accepted for call-site compatibility. */
  variant?: string
  size?: string
  className?: string
  inputClassName?: string
}

/** High-level OTP input: renders `length` digit slots from one controlled
    value. Always LTR (digits), even on RTL pages. */
function OTPInput({
  length = 5,
  value,
  onValueChange,
  disabled,
  inputRef,
  label,
  className,
  inputClassName,
}: OTPInputProps) {
  return (
    <InputOTP
      maxLength={length}
      pattern={REGEXP_ONLY_DIGITS}
      value={value}
      onChange={onValueChange}
      disabled={disabled}
      aria-label={label}
      className={className}
      ref={inputRef}
    >
      <InputOTPGroup>
        {Array.from({ length }, (_, index) => (
          <InputOTPSlot key={index} index={index} className={inputClassName} />
        ))}
      </InputOTPGroup>
    </InputOTP>
  )
}

export { OTPInput }
