"use client"

import { useState } from "react"
import { Plus } from "reicon-react"

import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { toastManager } from "@workspace/ui/components/toast"
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogDescription,
  ResponsiveDialogDesktopOnly,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogPanel,
  ResponsiveDialogPopup,
  ResponsiveDialogTitle,
} from "@workspace/ui/components/responsive-dialog"

import {
  CARRIER_LABELS,
  DELIVERY_CARRIERS,
  createDeliveryMethod,
  type DeliveryCarrier,
} from "@/lib/delivery-settings"

import { CarrierOption } from "./carrier-option"
import { useDeliverySettings } from "./use-delivery-settings"

/** Header action: opens a responsive dialog to add a delivery method. Only
    the carrier is picked here - new methods start nationwide, coverage is
    refined on the method card (which rejects overlaps). */
export function AddDeliveryMethodButton() {
  const [settings, save] = useDeliverySettings()
  const [open, setOpen] = useState(false)
  const [carrier, setCarrier] = useState<DeliveryCarrier>("velinpost")

  const reset = () => {
    setCarrier("velinpost")
  }

  const handleSubmit = () => {
    save({ methods: [...settings.methods, createDeliveryMethod(carrier)] })
    toastManager.add({
      title: `«${CARRIER_LABELS[carrier]}» اضافه شد`,
      type: "success",
    })
    setOpen(false)
    reset()
  }

  return (
    <>
      <Button
        leadingIcon={Plus}
        size="sm"
        variant="ghost"
        onClick={() => setOpen(true)}
      >
        حمل و نقل جدید
      </Button>

      <ResponsiveDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) reset()
        }}
      >
        <ResponsiveDialogPopup dir="rtl" className="max-w-md">
          <ResponsiveDialogHeader className="text-right">
            <ResponsiveDialogTitle>حمل و نقل جدید</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              شرکت حمل روش جدید را انتخاب کنید. روش جدید سراسری شروع می‌شود؛
              محدوده پوشش، قیمت و نحوه پرداخت بعداً در کارت روش قابل ویرایش است.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <ResponsiveDialogPanel className="space-y-4">
            <Field>
              <FieldLabel>شرکت حمل</FieldLabel>
              <Select
                value={carrier}
                onValueChange={(value) => setCarrier(value as DeliveryCarrier)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>
                    <CarrierOption carrier={carrier} />
                  </SelectValue>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger>
                  {DELIVERY_CARRIERS.map((option) => (
                    <SelectItem key={option} value={option}>
                      <CarrierOption carrier={option} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </ResponsiveDialogPanel>

          <ResponsiveDialogFooter>
            <ResponsiveDialogDesktopOnly>
              <ResponsiveDialogClose
                render={<Button variant="ghost" type="button" />}
              >
                انصراف
              </ResponsiveDialogClose>
            </ResponsiveDialogDesktopOnly>
            <Button type="button" onClick={handleSubmit}>
              افزودن
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogPopup>
      </ResponsiveDialog>
    </>
  )
}
