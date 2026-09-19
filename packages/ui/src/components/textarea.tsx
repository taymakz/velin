import type * as React from "react"

import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@workspace/ui/lib/utils"

const textareaVariants = cva(
  "flex field-sizing-content w-full resize-none rounded-lg border transition-colors outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50",
  {
    variants: {
      variant: {
        default:
          "border-input-border bg-input hover:border-input-lighter focus-visible:border-primary",
        ghost: "border-transparent bg-transparent",
      },
      size: {
        sm: "min-h-12 px-2.5 py-1.5 text-xs",
        default: "min-h-16 px-2.5 py-2 text-sm",
        lg: "min-h-24 px-3 py-2.5 text-base",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Textarea({
  className,
  size,
  variant,
  ...props
}: React.ComponentProps<"textarea"> & VariantProps<typeof textareaVariants>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(textareaVariants({ size, variant }), className)}
      {...props}
    />
  )
}

export { Textarea, textareaVariants }
