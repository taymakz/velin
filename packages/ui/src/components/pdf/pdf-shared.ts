import type { ReactNode } from "react"

import type { Style } from "@workspace/ui/lib/pdf-primitives"

/** Base props shared by every pdfcn document component. */
export interface PDFComponentProps {
  children?: ReactNode
  style?: Style
}
