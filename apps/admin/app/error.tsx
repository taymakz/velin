"use client"

import Link from "next/link"

import { Button } from "@workspace/ui/components/button"

// Errors outside the authenticated shell (e.g. /auth and future routes):
// same copy as the in-shell boundary, but centred in the viewport with a
// link home as the secondary action, mirroring app/not-found.tsx.
export default function RootError({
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
    <div className="flex min-h-svh flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-sm font-medium">مشکلی در نمایش این بخش پیش آمد.</p>
      <p className="text-sm text-muted-foreground opacity-70">
        می‌توانید دوباره تلاش کنید؛ اگر تکرار شد صفحه را بازخوانی کنید.
      </p>
      <Button variant="outline" size="sm" onClick={reset}>
        تلاش دوباره
      </Button>
      <Link
        href="/"
        className="text-sm underline underline-offset-4 hover:text-foreground"
      >
        بازگشت به پیشخوان
      </Link>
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
