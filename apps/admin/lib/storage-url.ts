/**
 * The API builds object URLs from its STORAGE_PUBLIC_URL, which may be stale
 * in a long-running dev process (e.g. pointing at a path nothing serves).
 * Every avatar render normalizes through here instead: any URL whose path
 * contains an `/avatars/` segment is rewritten to the admin's same-origin
 * `/storage` mount (next.config rewrites it into the MinIO bucket).
 */
export function toStorageUrl(url?: string | null): string | undefined {
  if (!url) return undefined
  try {
    const parsed = new URL(url, "http://localhost")
    const avatarsIndex = parsed.pathname.lastIndexOf("/avatars/")
    if (avatarsIndex === -1) return url
    return `/storage${parsed.pathname.slice(avatarsIndex)}`
  } catch {
    return url
  }
}
