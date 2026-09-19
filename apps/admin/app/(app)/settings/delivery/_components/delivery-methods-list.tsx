"use client"

import { toastManager } from "@workspace/ui/components/toast"

import { CARRIER_LABELS, type DeliveryMethod } from "@/lib/delivery-settings"
import { CURRENCY_LABELS } from "@/lib/platform-settings"
import { usePlatformSettings } from "../../general/_components/use-platform-settings"

import { DeliveryMethodCard } from "./delivery-method-card"
import { useDeliverySettings } from "./use-delivery-settings"

export function DeliveryMethodsList() {
  const [settings, save] = useDeliverySettings()
  const [platform] = usePlatformSettings()
  const unit = CURRENCY_LABELS[platform.currency]

  const handlePatch = (id: string, patch: Partial<DeliveryMethod>) => {
    save({
      methods: settings.methods.map((method) =>
        method.id === id ? { ...method, ...patch } : method
      ),
    })
  }

  const handleRemove = (id: string) => {
    const method = settings.methods.find((candidate) => candidate.id === id)
    save({
      methods: settings.methods.filter((candidate) => candidate.id !== id),
    })
    toastManager.add({
      title: method
        ? `«${CARRIER_LABELS[method.carrier]}» حذف شد`
        : "روش ارسال حذف شد",
      type: "success",
    })
  }

  return (
    <div className="space-y-4">
      {settings.methods.map((method) => (
        <DeliveryMethodCard
          key={method.id}
          method={method}
          methods={settings.methods}
          unit={unit}
          toman={platform.currency === "IRT"}
          onPatch={(patch) => handlePatch(method.id, patch)}
          onRemove={() => handleRemove(method.id)}
        />
      ))}
      {settings.methods.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          هیچ روش ارسالی تعریف نشده است. با دکمه «حمل و نقل جدید» بالای صفحه
          اولین روش را اضافه کنید.
        </p>
      ) : null}
    </div>
  )
}
