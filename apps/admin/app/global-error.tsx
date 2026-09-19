"use client"

import * as React from "react"

import { Button } from "@workspace/ui/components/button"

// Replaces the root layout, so the document shell is the boundary's job:
// lang/dir must be restated (see app/layout.tsx). No fonts or theme provider
// here - they live in the root layout, which is exactly what failed - and no
// metadata export: this file must stay minimal to have any chance of rendering.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  React.useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html lang="fa-IR" dir="rtl" suppressHydrationWarning>
      <body className="bg-background-1 text-foreground antialiased">
        <div className="flex min-h-svh flex-col items-center justify-center gap-3 px-4 text-center">
          <p className="text-sm font-medium">برنامه با خطا متوقف شد.</p>
          <p className="text-sm text-muted-foreground opacity-70">
            بازخوانی معمولاً مشکل را حل می‌کند.
          </p>
          <Button variant="outline" size="sm" onClick={reset}>
            تلاش دوباره
          </Button>
          {error.digest ? (
            <p
              dir="ltr"
              className="font-mono text-xs text-muted-foreground opacity-60"
            >
              {error.digest}
            </p>
          ) : null}
        </div>
      </body>
    </html>
  )
}
