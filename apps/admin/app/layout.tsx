import type { Metadata, Viewport } from "next"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { QueryProvider } from "@/components/query-provider"
import { DirectionProvider } from "@workspace/ui/components/direction"
import { SoundEffects } from "@workspace/ui/components/sound"
import { ToastProvider } from "@workspace/ui/components/toast"
import { NuqsAdapter } from "nuqs/adapters/next/app"
import { cn } from "@workspace/ui/lib/utils"

import { PreferencesSync } from "@/components/preferences-sync"
import { PwaRegister } from "@/components/pwa-register"
import { preferencesScript } from "@/lib/preferences"

// Local variable fonts (lib/fonts.ts): the UI is set in the FA cut
// (Estedad/Vazirmatn local fonts → --font-fa) with Geist as the Latin
// companion face and Geist Mono for tiny LTR snippets (phone numbers,
// shortcuts). All local files - no font CDN, nothing network-dependent.
import { fontVariables } from "@/lib/fonts"

// Runs before paint (blocking script at the top of <body>): applies the
// persisted sidebar state to <html> so collapse-dependent styles are correct
// on first paint without making the root layout dynamic.
// The shell boots through client-side session probes; every route is a
// blocking (dynamic) route under Cache Components.
export const instant = false

const sidebarStateScript = `try{if(/(?:^|; )sidebar-open=false(?:;|$)/.test(document.cookie)){document.documentElement.classList.add("sidebar-collapsed")}}catch(e){}`

export const metadata: Metadata = {
  applicationName: "Velin",
  title: {
    default: "پیشخوان",
    template: "%s",
  },
  description: "پنل مدیریت - سریع، زیبا و کاملاً راست‌چین.",
  // An admin panel must not be indexed - mirrored in app/robots.ts.
  robots: { index: false, follow: false },
}

// Browser-chrome colours match app/manifest.ts's theme_color/background_color
// (the two files duplicate the hex pair on purpose - keep them in sync).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f4f5" },
    { media: "(prefers-color-scheme: dark)", color: "#18181b" },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="fa-IR"
      dir="rtl"
      suppressHydrationWarning
      className={cn("antialiased", fontVariables, "font-sans")}
    >
      {/* Blocking, before any body markup parses: applies the persisted
          sidebar state to <html> exactly like next-themes does for themes,
          so collapse-dependent silhouettes are correct on first paint. */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: sidebarStateScript }} />
        <script dangerouslySetInnerHTML={{ __html: preferencesScript }} />
      </head>
      {/* suppressHydrationWarning: browser extensions (e.g. ColorZilla's
          cz-shortcut-listen) inject attributes onto <body> before React
          hydrates - that's not an app bug, so don't warn on it. */}
      <body suppressHydrationWarning>
        <PreferencesSync />
        <PwaRegister />
        <QueryProvider>
          <NuqsAdapter>
            <ThemeProvider>
              <SoundEffects>
                <DirectionProvider direction="rtl">
                  {children}
                </DirectionProvider>
                <ToastProvider position="top-center" />
              </SoundEffects>
            </ThemeProvider>
          </NuqsAdapter>
        </QueryProvider>
      </body>
    </html>
  )
}
