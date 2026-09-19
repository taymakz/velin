import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@workspace/ui/lib/utils"

const inputVariants = cva(
  "w-full min-w-0 rounded-lg border transition-colors outline-none group-data-invalid/field:border-destructive! file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50",
  {
    variants: {
      variant: {
        default:
          "border-input-border bg-input hover:border-input-lighter focus-visible:border-primary",
        ghost: "border-transparent bg-transparent",
      },
      size: {
        sm: "h-7 px-2.5 py-1 text-xs",
        default: "h-8 px-2.5 py-1 text-sm",
        lg: "h-11 px-3 py-2 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Input({
  className,
  type,
  size,
  variant,
  ...props
}: Omit<React.ComponentProps<"input">, "size"> &
  VariantProps<typeof inputVariants>) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(inputVariants({ size, variant }), className)}
      {...props}
    />
  )
}

export { Input, inputVariants }
