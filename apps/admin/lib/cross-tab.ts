/** Keys whose foreign writes should refetch page data on this tab. */
export function isDataStorageEventKey(key: string | null): boolean {
  // A full clear (null) invalidates everything; the session marker and the
  // auth channel's own key are not data.
  if (key === null) return true
  if (key === "velin_session") return false
  // The settings modules are migrated by plan 007 and two of them carry no
  // `velin` prefix (see `lib/delivery-settings.ts` / `lib/platform-settings.ts`).
  if (key === "platform-settings" || key === "delivery-settings") return true
  if (key === "interface-preferences") return true
  return key.startsWith("velin")
}
