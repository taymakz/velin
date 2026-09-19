"use client"

import { Button } from "@workspace/ui/components/button"

// Rendered inside AppShell: the sidebar and footer stay usable, so the copy
// offers a retry instead of a dead end.
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  // A real deployment should forward this (and `error.digest`) to its error
  // tracker - the template has no backend to send it to.
  console.error(error)

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-sm font-medium">مشکلی در نمایش این بخش پیش آمد.</p>
      <p className="text-sm text-muted-foreground opacity-70">
        می‌توانید دوباره تلاش کنید؛ اگر تکرار شد صفحه را بازخوانی کنید.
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
  )
}
