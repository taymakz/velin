"use client"

// Hand-rolled code block nodes (instead of Plate's `code-block-node`
// registry item, whose language combobox is built on cmdk-style Command +
// Radix Popover APIs that this Base-UI design system doesn't provide).
// Renders a LTR block with a language label and a copy button; syntax
// colors come from lowlight token classes (compact palette below).

import * as React from "react"

import { type TCodeBlockElement, type TCodeSyntaxLeaf, NodeApi } from "platejs"
import {
  type PlateElementProps,
  type PlateLeafProps,
  PlateElement,
  PlateLeaf,
} from "platejs/react"
import { Check, Copy } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

export function CodeBlockElement(props: PlateElementProps<TCodeBlockElement>) {
  const { element } = props
  const [copied, setCopied] = React.useState(false)

  React.useEffect(() => {
    if (!copied) return
    const id = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(id)
  }, [copied])

  const lang = element.lang?.trim()

  return (
    <PlateElement
      {...props}
      className={cn(
        "py-1 **:[.hljs-comment,.hljs-code,.hljs-formula]:text-[#6a737d] **:[.hljs-deletion]:text-[#b31d28] **:[.hljs-emphasis]:italic **:[.hljs-keyword,.hljs-doctag,.hljs-template-tag,.hljs-template-variable,.hljs-type]:text-[#d73a49] dark:**:[.hljs-keyword,.hljs-doctag,.hljs-template-tag,.hljs-template-variable,.hljs-type]:text-[#ee6960] **:[.hljs-name,.hljs-quote,.hljs-selector-tag,.hljs-selector-pseudo]:text-[#22863a] dark:**:[.hljs-name,.hljs-quote,.hljs-selector-tag,.hljs-selector-pseudo]:text-[#36a84f] **:[.hljs-number,.hljs-literal,.hljs-attr,.hljs-attribute,.hljs-variable,.hljs-operator]:text-[#005cc5] dark:**:[.hljs-number,.hljs-literal,.hljs-attr,.hljs-attribute,.hljs-variable,.hljs-operator]:text-[#6596cf] **:[.hljs-regexp,.hljs-string]:text-[#032f62] dark:**:[.hljs-regexp,.hljs-string]:text-[#3593ff] **:[.hljs-section]:text-[#005cc5] dark:**:[.hljs-section]:text-[#61a5f2] **:[.hljs-section,.hljs-strong]:font-bold **:[.hljs-title,.hljs-title.function]:text-[#6f42c1] dark:**:[.hljs-title,.hljs-title.function]:text-[#a77bfa]"
      )}
    >
      <div dir="ltr" className="relative rounded-md bg-muted/50">
        <pre className="overflow-x-auto p-4 font-mono text-sm leading-6 tab-2 print:break-inside-avoid">
          <code>{props.children}</code>
        </pre>

        <div
          className="absolute inset-e-1 top-1 z-10 flex items-center gap-0.5 select-none"
          contentEditable={false}
        >
          <span className="flex h-6 items-center px-2 font-mono text-xs text-muted-foreground">
            {lang && lang !== "plaintext" ? lang : "متن ساده"}
          </span>
          <Button
            size="icon"
            variant="ghost"
            className="size-6 text-muted-foreground"
            title="کپی کد"
            aria-label="کپی کد"
            onClick={() => {
              void navigator.clipboard.writeText(NodeApi.string(element))
              setCopied(true)
            }}
          >
            {copied ? (
              <Check className="size-3" />
            ) : (
              <Copy className="size-3" />
            )}
          </Button>
        </div>
      </div>
    </PlateElement>
  )
}

export function CodeLineElement(props: PlateElementProps) {
  return <PlateElement {...props} />
}

export function CodeSyntaxLeaf(props: PlateLeafProps<TCodeSyntaxLeaf>) {
  const tokenClassName = props.leaf.className as string

  return <PlateLeaf className={tokenClassName} {...props} />
}
