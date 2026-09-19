/**
 * A token safe for `Content-Disposition` and for a filesystem: ASCII
 * letters, digits, dot, dash and underscore only.
 */
export function sanitizeDownloadName(
  value: string,
  fallback = "download"
): string {
  const cleaned = value.replace(/[^A-Za-z0-9._-]/g, "").slice(0, 60)
  return cleaned.length > 0 ? cleaned : fallback
}
