import { Suspense } from "react"
import type { Metadata } from "next"

import { AuthPageClient } from "./auth-page-client"

export const metadata: Metadata = {
  title: "ورود مدیران",
}

// useSearchParams inside the client machine requires a Suspense boundary
// under Cache Components prerendering. The fallback stays null - a skeleton
// would only flash in its place.
export default function AuthPage() {
  return (
    <Suspense fallback={null}>
      <AuthPageClient />
    </Suspense>
  )
}
