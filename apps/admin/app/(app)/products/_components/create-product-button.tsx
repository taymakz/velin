"use client"

import { useRouter } from "next/navigation"
import { Plus } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

/** Header action: ghost "محصول جدید" button. The create form is not part of
    this template yet, so it just routes to the placeholder create page. */
export function CreateProductButton() {
  const router = useRouter()

  return (
    <Button
      size="sm"
      variant="ghost"
      leadingIcon={Plus}
      onClick={() => router.push("/products/create")}
    >
      محصول جدید
    </Button>
  )
}
