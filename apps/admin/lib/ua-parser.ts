import { UAParser } from "ua-parser-js"

/**
 * Parses a raw User-Agent string into a human-readable title.
 *
 * Examples:
 *   "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.0.0 Safari/537.36"
 *   → "Chrome 152 · Windows 10"
 *
 *   "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.0.0 Mobile Safari/537.36"
 *   → "Chrome 152 · Android 15 (Pixel 9)"
 */
export function parseUserAgent(ua: string | null | undefined): string {
  if (!ua) return "دستگاه ناشناس"

  const { browser, os, device } = UAParser(ua)

  const browserLabel = [browser.name, browser.version?.split(".")[0]]
    .filter(Boolean)
    .join(" ")
    // The OS label already tells desktop vs mobile (Android/iOS).
    .replace(/^Mobile /, "")

  const osLabel = [os.name, os.version].filter(Boolean).join(" ")
  // "Macintosh" is the generic desktop Mac model - no information beyond
  // the OS label, so only surface concrete device models (phones/tablets).
  const deviceLabel =
    device.model && device.model !== "Macintosh" ? device.model : undefined

  const parts = [browserLabel, osLabel, deviceLabel].filter(Boolean)
  if (parts.length > 0) return parts.join(" · ")

  return ua.length > 60 ? `${ua.slice(0, 57)}...` : ua
}
