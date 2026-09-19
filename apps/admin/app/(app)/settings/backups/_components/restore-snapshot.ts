import { saveDeliverySettings } from "@/lib/delivery-settings"
import { savePlatformSettings } from "@/lib/platform-settings"
import type { BackupSnapshot } from "@/lib/backup-settings"

/** Applies a validated snapshot to the live stores (platform + delivery).
    Delivery entries are lightly filtered; reads sanitize the rest. */
export function applySnapshot(snapshot: BackupSnapshot) {
  savePlatformSettings({ ...snapshot.platform })
  const methods = Array.isArray(snapshot.delivery.methods)
    ? snapshot.delivery.methods.filter(
        (m) => m && typeof m.id === "string" && typeof m.carrier === "string"
      )
    : []
  saveDeliverySettings({
    methods: methods as BackupSnapshot["delivery"]["methods"],
  })
}
