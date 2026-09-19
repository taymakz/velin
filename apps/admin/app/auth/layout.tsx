import { ThemeProvider as NextThemesProvider } from "next-themes"

import { FinishBootstrap } from "@/components/auth/finish-bootstrap"

/** Auth is always dark - no light mode, no toggle. The nested provider's
    forcedTheme wins over the stored preference while under /auth. */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <NextThemesProvider
      attribute="class"
      forcedTheme="dark"
      disableTransitionOnChange
    >
      <FinishBootstrap />
      {children}
    </NextThemesProvider>
  )
}
