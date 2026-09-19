"use client"

import {
  OTPInput,
  OTPInputContext,
  REGEXP_ONLY_CHARS,
  REGEXP_ONLY_DIGITS,
  REGEXP_ONLY_DIGITS_AND_CHARS,
} from "input-otp"
import { MinusIcon } from "lucide-react"
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@workspace/ui/lib/utils"

/**
 * OTP values are always digits, so the slots must read left-to-right even
 * inside an RTL page. `dir` on OTPInput itself only reaches the (invisible)
 * native input, not the visible slots it renders as children - so it's set
 * on this wrapper instead, which the slots actually inherit direction from.
 */
function InputOTP({
  className,
  containerClassName,
  // Digits-only by default (mobile numeric keypad + digit pattern); callers
  // that allow letters pass their own inputMode/pattern/regexp explicitly.
  inputMode = "numeric",
  pattern = "[0-9]*",
  autoComplete = "one-time-code",
  spellCheck = false,
  ...props
}: React.ComponentProps<typeof OTPInput>) {
  return (
    <div data-slot="input-otp" dir="ltr" className="contents">
      <OTPInput
        containerClassName={cn(
          "flex items-center gap-2 has-data-disabled:opacity-50",
          containerClassName
        )}
        className={cn("disabled:cursor-not-allowed", className)}
        inputMode={inputMode}
        pattern={pattern}
        autoComplete={autoComplete}
        spellCheck={spellCheck}
        {...props}
      />
    </div>
  )
}

function InputOTPGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="input-otp-group"
      className={cn("flex items-center gap-2", className)}
      {...props}
    />
  )
}

const inputOTPSlotVariants = cva(
  "relative flex items-center justify-center rounded-sm border border-input-border bg-input font-mono tabular-nums outline-none first:rounded-l-lg last:rounded-r-lg hover:border-input-lighter aria-invalid:border-destructive data-active:z-10 data-active:border-primary",
  {
    variants: {
      size: {
        sm: "h-9 w-9 text-sm",
        default: "h-11 w-11 text-base",
        lg: "h-12 w-12 text-lg",
      },
    },
    defaultVariants: {
      size: "default",
    },
  }
)

function InputOTPSlot({
  index,
  className,
  size,
  ...props
}: React.ComponentProps<"div"> & { index: number } & VariantProps<
    typeof inputOTPSlotVariants
  >) {
  const inputOTPContext = React.useContext(OTPInputContext)
  const { char, hasFakeCaret, isActive } = inputOTPContext?.slots[index] ?? {}

  return (
    <div
      data-slot="input-otp-slot"
      data-active={isActive || undefined}
      className={cn(inputOTPSlotVariants({ size }), className)}
      {...props}
    >
      {char}
      {hasFakeCaret && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-4 w-px animate-pulse bg-foreground duration-1000 motion-reduce:animate-none" />
        </div>
      )}
    </div>
  )
}

function InputOTPSeparator({ ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="input-otp-separator" role="separator" {...props}>
      <MinusIcon className="size-4 text-muted-foreground" />
    </div>
  )
}

export {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
  REGEXP_ONLY_CHARS,
  REGEXP_ONLY_DIGITS,
  REGEXP_ONLY_DIGITS_AND_CHARS,
  inputOTPSlotVariants,
}
