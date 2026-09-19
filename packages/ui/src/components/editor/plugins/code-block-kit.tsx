"use client"

// Mirrors Plate's `code-block-kit` wiring (fenced ``` input rule, toggle
// shortcut, lowlight highlighting) against the hand-rolled node components
// in `@workspace/ui/components/code-block-node`.

import { CodeBlockRules } from "@platejs/code-block"
import {
  CodeBlockPlugin,
  CodeLinePlugin,
  CodeSyntaxPlugin,
} from "@platejs/code-block/react"
import { common, createLowlight } from "lowlight"

import {
  CodeBlockElement,
  CodeLineElement,
  CodeSyntaxLeaf,
} from "@workspace/ui/components/code-block-node"

const lowlight = createLowlight(common)

export const CodeBlockKit = [
  CodeBlockPlugin.configure({
    inputRules: [CodeBlockRules.markdown({ on: "match" })],
    node: { component: CodeBlockElement },
    options: { lowlight },
    shortcuts: { toggle: { keys: "mod+alt+8" } },
  }),
  CodeLinePlugin.withComponent(CodeLineElement),
  CodeSyntaxPlugin.withComponent(CodeSyntaxLeaf),
]
